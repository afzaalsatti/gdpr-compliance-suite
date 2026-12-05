// Zero-dependency web server: serves the web app and the URL-scan API.
// Usage: node web/server.js            (PORT=8080 by default)
//
// Privacy: no access log, no cookies, no analytics. Scanned addresses and page contents are never
// written anywhere. Visitor IP addresses are kept only in memory, as a short-lived rate-limit
// counter (hashed, at most 10 minutes), and IPv6 addresses are reduced to their /64 network first.
//
// Security: strict Content-Security-Policy, SSRF-protected fetching (core/fetch-page.js), analysis of
// untrusted HTML in a time- and memory-limited worker, per-IP and global limits, path-traversal-safe
// static file serving, and API requests from other websites are refused.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const net = require('net');
const { scanUrl, crawlSite, errorCode } = require('../core/fetch-page.js');

const PORT = +process.env.PORT || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const TRUST_PROXY = process.env.TRUST_PROXY === '1'; // set only when a reverse proxy you control sets X-Forwarded-For
const HTTPS_ONLY = process.env.HTTPS_ONLY === '1' || TRUST_PROXY; // send HSTS and upgrade-insecure-requests
const ALLOW_PRIVATE = process.env.ALLOW_PRIVATE === '1'; // local testing only: lets the scanner fetch internal addresses
const PUBLIC = fs.realpathSync(path.join(__dirname, 'public'));
const CRAWL_MAX = Math.max(1, Math.min(500, +process.env.CRAWL_MAX_PAGES || 25));
const MAX_CONCURRENT_SCANS = Math.max(1, +process.env.MAX_CONCURRENT_SCANS || 8);
const MAX_CONCURRENT_CRAWLS = Math.max(1, +process.env.MAX_CONCURRENT_CRAWLS || 2);
const SALT = crypto.randomBytes(16); // rate-limit keys are salted hashes, new on every start

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // style attributes for the grade stamp and the banner preview; no script can run from them
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "manifest-src 'self'",
  "worker-src 'none'"
].concat(HTTPS_ONLY ? ['upgrade-insecure-requests'] : []).join('; ');

const SECURITY_HEADERS = Object.assign({
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), browsing-topics=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'Origin-Agent-Cluster': '?1'
}, HTTPS_ONLY ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {});

/* ------------------------------ limits ------------------------------ */

// Sliding-window counters keyed by a salted hash of the client network. Bounded in size.
function limiter(windowMs, max, cap) {
  const m = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, arr] of m) if (!arr.some((t) => now - t < windowMs)) m.delete(k); }, Math.min(windowMs, 60000)).unref();
  return (key) => {
    const now = Date.now();
    if (!m.has(key) && m.size >= cap) return true; // under a flood of new addresses, refuse rather than grow
    const arr = (m.get(key) || []).filter((t) => now - t < windowMs);
    arr.push(now); m.set(key, arr);
    return arr.length > max;
  };
}
const scanLimited = limiter(60000, 20, 50000);
const crawlLimited = limiter(600000, 5, 20000);
let activeScans = 0; let activeCrawls = 0;
const crawlRunning = new Set();

function clientKey(req) {
  let ip = req.socket.remoteAddress || '';
  if (TRUST_PROXY) {
    // the right-most address is the one our own proxy appended; earlier entries are client-controlled
    const parts = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (parts.length && net.isIP(parts[parts.length - 1])) ip = parts[parts.length - 1];
  }
  ip = ip.replace(/^::ffff:/, '');
  if (net.isIPv6(ip)) ip = ip.split(':').slice(0, 4).join(':') + '::/64'; // one key per /64 network
  return crypto.createHmac('sha256', SALT).update(ip).digest('base64url').slice(0, 22);
}

/* ------------------------------ responses ------------------------------ */

const ERRORS = {
  NOT_FOUND: 'That address does not exist.', UNREACHABLE: 'The server is not answering.', TIMEOUT: 'The site took too long to answer.',
  TLS: 'The site\'s HTTPS certificate is not valid.', TOO_LARGE: 'The page is too large.', NOT_HTML: 'This address is not a web page.',
  PRIVATE: 'Internal and local addresses cannot be checked.', REDIRECTS: 'Too many redirects.', INVALID: 'Not a valid website address.',
  PORT: 'Only the usual web ports can be checked.', TOO_COMPLEX: 'The page is too complex to analyse.', RATE_LIMIT: 'Too many checks. Wait a minute.',
  BUSY: 'The service is busy. Try again in a moment.', FORBIDDEN: 'Requests from other websites are not accepted.', UNKNOWN: 'The check failed.'
};

function send(res, status, body, type, extra) {
  res.writeHead(status, Object.assign({ 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SECURITY_HEADERS, extra || {}));
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
const fail = (res, status, code, extra) => send(res, status, { error: ERRORS[code] || ERRORS.UNKNOWN, code }, null, extra);

// small in-memory cache of static files (raw and gzip), so repeated requests cost no disk or CPU
const cache = new Map(); const CACHE_MAX = 400;
function loadFile(file, cb) {
  const hit = cache.get(file); if (hit) return cb(null, hit);
  fs.readFile(file, (e, buf) => {
    if (e) return cb(e);
    const entry = { buf, gz: /\.(html|js|css|json|xml|txt|svg|webmanifest)$/.test(file) && buf.length > 512 ? zlib.gzipSync(buf, { level: 9 }) : null, etag: '"' + crypto.createHash('sha1').update(buf).digest('base64url').slice(0, 16) + '"' };
    if (cache.size < CACHE_MAX) cache.set(file, entry);
    cb(null, entry);
  });
}
function serveFile(req, res, file, status) {
  loadFile(file, (e, f) => {
    if (e) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
    const ext = path.extname(file);
    const headers = Object.assign({ 'Content-Type': TYPES[ext] || 'application/octet-stream', Vary: 'Accept-Encoding', ETag: f.etag,
      'Cache-Control': ext === '.html' ? 'no-cache' : /fonts\/|\.png$|\.woff2$/.test(file) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' }, SECURITY_HEADERS);
    if (status === 200 && req.headers['if-none-match'] === f.etag) { res.writeHead(304, headers); return res.end(); }
    let body = f.buf;
    if (f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { body = f.gz; headers['Content-Encoding'] = 'gzip'; }
    headers['Content-Length'] = body.length;
    res.writeHead(status, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

// Map a URL path to a file inside PUBLIC. Refuses traversal, NUL bytes, dotfiles (except .well-known) and symlinks out of PUBLIC.
function resolvePublic(rel, cb) {
  if (rel.includes('\0') || rel.includes('\\')) return cb(null);
  const segs = rel.split('/').filter(Boolean);
  if (segs.some((s) => s === '..' || (s.startsWith('.') && s !== '.well-known'))) return cb(null);
  const file = path.join(PUBLIC, ...segs);
  if (file !== PUBLIC && !file.startsWith(PUBLIC + path.sep)) return cb(null);
  fs.realpath(file, (e, real) => {
    if (e) return cb(null, null, true);
    if (real !== PUBLIC && !real.startsWith(PUBLIC + path.sep)) return cb(null);
    fs.stat(real, (e2, st) => cb(null, e2 ? null : { real, dir: st.isDirectory(), file: st.isFile() }));
  });
}

/* ------------------------------ API ------------------------------ */

function crossSite(req) {
  // Browsers say where a request comes from. Refuse API calls made by other websites' pages
  // (they could otherwise use visitors' browsers to run scans through this server).
  const site = req.headers['sec-fetch-site'];
  return site && !['same-origin', 'none'].includes(site);
}
function readTarget(u) {
  const t = u.searchParams.get('url');
  return t && t.length <= 2048 ? t : null;
}
const opts = (u) => ({ region: u.searchParams.get('region') === 'DE' ? 'DE' : 'EU', lang: u.searchParams.get('lang') === 'de' ? 'de' : 'en', allowPrivate: ALLOW_PRIVATE });

async function api(req, res, u) {
  if (u.pathname === '/api/health') return send(res, 200, { ok: true, crawlMaxPages: CRAWL_MAX });
  if (crossSite(req)) return fail(res, 403, 'FORBIDDEN');
  const key = clientKey(req);

  if (u.pathname === '/api/scan') {
    if (scanLimited(key)) return fail(res, 429, 'RATE_LIMIT', { 'Retry-After': '60' });
    const target = readTarget(u); if (!target) return fail(res, 400, 'INVALID');
    if (activeScans >= MAX_CONCURRENT_SCANS) return fail(res, 503, 'BUSY', { 'Retry-After': '5' });
    activeScans++;
    try { return send(res, 200, await scanUrl(target, opts(u))); }
    catch (e) { return fail(res, 502, errorCode(e)); }
    finally { activeScans--; }
  }

  if (u.pathname === '/api/crawl') {
    if (crawlRunning.has(key) || crawlLimited(key)) return fail(res, 429, 'RATE_LIMIT', { 'Retry-After': '120' });
    const target = readTarget(u); if (!target) return fail(res, 400, 'INVALID');
    if (activeCrawls >= MAX_CONCURRENT_CRAWLS) return fail(res, 503, 'BUSY', { 'Retry-After': '15' });
    const max = Math.max(1, Math.min(CRAWL_MAX, Math.floor(+u.searchParams.get('max')) || CRAWL_MAX));
    activeCrawls++; crawlRunning.add(key);
    try { return send(res, 200, await crawlSite(target, Object.assign(opts(u), { max }))); }
    catch (e) { return fail(res, 502, errorCode(e)); }
    finally { activeCrawls--; crawlRunning.delete(key); }
  }
  return fail(res, 404, 'UNKNOWN');
}

/* ------------------------------ server ------------------------------ */

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, Object.assign({ Allow: 'GET, HEAD' }, SECURITY_HEADERS)); return res.end(); }
    if (req.url.length > 4096) return send(res, 414, 'URI too long', 'text/plain; charset=utf-8');
    let u;
    try { u = new URL(req.url, 'http://localhost'); } catch (e) { return send(res, 400, 'Bad request', 'text/plain; charset=utf-8'); }
    if (u.pathname.startsWith('/api/')) return await api(req, res, u);

    let rel;
    try { rel = decodeURIComponent(u.pathname); } catch (e) { return send(res, 400, 'Bad request', 'text/plain; charset=utf-8'); }
    resolvePublic(rel, (_, hit, missing) => {
      if (!hit) return serveFile(req, res, path.join(PUBLIC, '404.html'), 404);
      if (hit.dir) {
        if (!rel.endsWith('/')) { res.writeHead(301, Object.assign({ Location: encodeURI(rel + '/').replace(/^\/+/, '/') + u.search }, SECURITY_HEADERS)); return res.end(); }
        return serveFile(req, res, path.join(hit.real, 'index.html'), 200);
      }
      if (!hit.file || missing) return serveFile(req, res, path.join(PUBLIC, '404.html'), 404);
      serveFile(req, res, hit.real, 200);
    });
  } catch (e) {
    if (!res.headersSent) fail(res, 500, 'UNKNOWN'); else res.destroy();
  }
});

server.requestTimeout = 60000;   // whole request, including a slow whole-site check
server.headersTimeout = 10000;   // slow-loris protection
server.keepAliveTimeout = 5000;
server.maxHeadersCount = 60;
server.maxRequestsPerSocket = 200;

if (require.main === module) {
  server.listen(PORT, HOST, () => console.log('GDPR Compliance Suite web → http://localhost:' + PORT + (ALLOW_PRIVATE ? '  (ALLOW_PRIVATE=1: local testing mode, internal hosts can be fetched)' : '')));
}
module.exports = server;
