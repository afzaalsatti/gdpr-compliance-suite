// Node-only helper: fetch a public web page safely (SSRF-protected) and run the GDPR page analysis.
'use strict';
const http = require('http');
const https = require('https');
const dns = require('dns');
const net = require('net');
const G = require('./gdpr-core.js');

const MAX_BYTES = 3 * 1024 * 1024;
const TIMEOUT_MS = 15000;          // socket idle timeout
const DEADLINE_MS = 20000;         // hard limit for one response, however slowly it drips in
const ALLOWED_PORTS = new Set(['', '80', '443', '8080', '8443']);
const { Worker } = require('worker_threads');
const path = require('path');
const UA = 'Mozilla/5.0 (compatible; GDPR-Compliance-Suite/1.2; +' + (process.env.SCANNER_INFO_URL || 'https://github.com/') + ')';

// Every address range that is not ordinary public unicast (RFC 6890 special-purpose registries)
const BLOCKED = new net.BlockList();
[['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]
  .forEach(([a, p]) => BLOCKED.addSubnet(a, p, 'ipv4'));
[['::', 128], ['::1', 128], ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['100::', 64], ['2001::', 23], ['2001:db8::', 32], ['2002::', 16],
  ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8]]
  .forEach(([a, p]) => BLOCKED.addSubnet(a, p, 'ipv6'));

function isPrivateIp(ip) {
  ip = String(ip || '').replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  const fam = net.isIP(ip);
  if (!fam) return true; // not an IP: refuse rather than guess
  const v = ip.toLowerCase();
  // IPv4-mapped / -compatible IPv6: judge the embedded IPv4 address
  const mapped = /^(?:::ffff:|::)(\d+\.\d+\.\d+\.\d+)$/.exec(v);
  if (mapped) return isPrivateIp(mapped[1]);
  if (fam === 6 && /^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(v)) return true;
  return BLOCKED.check(ip, fam === 4 ? 'ipv4' : 'ipv6');
}

// DNS lookup that refuses private addresses (checked at connect time → no DNS-rebinding window)
function safeLookup(allowPrivate) {
  return (hostname, options, cb) => {
    dns.lookup(hostname, Object.assign({}, options, { all: true }), (err, addrs) => {
      if (err) return cb(err);
      const list = Array.isArray(addrs) ? addrs : [{ address: addrs, family: options.family || 4 }];
      if (!allowPrivate && list.some((a) => isPrivateIp(a.address))) return cb(new Error('Refusing to fetch private/internal address'));
      if (options.all) return cb(null, list);
      cb(null, list[0].address, list[0].family);
    });
  };
}

function get(url, allowPrivate) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return reject(new Error('Only http(s) URLs are allowed'));
    if (!allowPrivate && !ALLOWED_PORTS.has(u.port)) return reject(new Error('Port not allowed: ' + u.port));
    u.username = ''; u.password = ''; // never forward credentials embedded in the address
    const literal = u.hostname.replace(/^\[|\]$/g, '');
    // IP literals bypass DNS lookup, so check them directly
    if (!allowPrivate && net.isIP(literal) && isPrivateIp(literal)) return reject(new Error('Refusing to fetch private/internal address'));
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.get(u, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8' }, lookup: safeLookup(allowPrivate), timeout: TIMEOUT_MS }, (res) => {
      const chunks = []; let size = 0;
      res.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { req.destroy(new Error('Response too large')); } else chunks.push(c); });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: decodeBody(Buffer.concat(chunks), res.headers['content-type']) }));
      res.on('error', reject);
    });
    const deadline = setTimeout(() => req.destroy(new Error('Timeout')), DEADLINE_MS);
    req.on('timeout', () => req.destroy(new Error('Timeout')));
    req.on('error', (e) => { clearTimeout(deadline); reject(e); });
    req.on('close', () => clearTimeout(deadline));
  });
}

/*
 * Run extraction and analysis of untrusted HTML in a worker thread with a time and memory limit,
 * so a hostile page can neither block the server nor exhaust its memory.
 */
const ANALYSIS_MS = 8000;
const WORKER_SRC = `
const { parentPort, workerData } = require('worker_threads');
const G = require(workerData.core);
parentPort.on('message', ({ html, url, opts, extra }) => {
  try {
    const data = G.extractFromHtml(html, url);
    Object.assign(data, extra);
    parentPort.postMessage({ ok: true, report: G.analyzePage(data, opts), links: data.links.map((l) => l.href).filter(Boolean).slice(0, 400) });
  } catch (e) { parentPort.postMessage({ ok: false, error: String(e && e.message || e) }); }
});`;
function analyzeIsolated(html, url, opts, extra) {
  return new Promise((resolve, reject) => {
    const w = new Worker(WORKER_SRC, { eval: true, workerData: { core: path.join(__dirname, 'gdpr-core.js') }, resourceLimits: { maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 32 } });
    const timer = setTimeout(() => { w.terminate(); reject(new Error('Analysis timeout')); }, ANALYSIS_MS);
    w.once('message', (m) => { clearTimeout(timer); w.terminate(); m.ok ? resolve(m) : reject(new Error(m.error)); });
    w.once('error', (e) => { clearTimeout(timer); w.terminate(); reject(e); });
    w.postMessage({ html, url, opts, extra });
  });
}

// German sites still ship ISO-8859-1 / windows-1252; decode with the declared charset
function decodeBody(buf, contentType) {
  let cs = (/charset=([\w-]+)/i.exec(contentType || '') || [])[1];
  if (!cs) cs = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(buf.subarray(0, 4096).toString('latin1')) || [])[1];
  try { return new TextDecoder((cs || 'utf-8').toLowerCase()).decode(buf); } catch (e) { return buf.toString('utf8'); }
}

/** Fetch a URL (following up to 5 redirects) and analyse it. */
async function scanUrl(input, opts) {
  opts = opts || {};
  let url = G.normalizeUrl(input);
  if (!url) throw new Error('Enter a valid http(s) address, e.g. example.com');
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only http(s) URLs are allowed');
  const setCookies = []; let res; const chain = [];
  for (let i = 0; ; i++) {
    if (i > 5) throw new Error('Too many redirects (more than 5)');
    res = await get(url, opts.allowPrivate);
    chain.push({ url: url.slice(0, 300), status: res.status });
    const sc = res.headers['set-cookie'];
    if (sc) setCookies.push(...(Array.isArray(sc) ? sc : [sc]));
    if (res.status >= 300 && res.status < 400 && res.headers.location) {
      let next; try { next = new URL(res.headers.location, url); } catch (e) { throw new Error('Enter a valid http(s) address (bad redirect)'); }
      if (!/^https?:$/.test(next.protocol)) throw new Error('Only http(s) URLs are allowed');
      url = next.href; continue; // the next get() re-checks protocol, port and address
    }
    break;
  }
  if (!/html/i.test(res.headers['content-type'] || 'text/html')) throw new Error('Not an HTML page (' + String(res.headers['content-type']).slice(0, 60) + ')');
  const out = await analyzeIsolated(res.body, url, { consentContext: 'fresh', region: opts.region === 'DE' ? 'DE' : 'EU', lang: opts.lang === 'de' ? 'de' : 'en' }, { responseHeaders: res.headers, setCookieHeaders: setCookies.slice(0, 100) });
  const report = out.report;
  report.httpStatus = res.status;
  if (opts.keepLinks) report.links = out.links;
  report.redirects = chain;
  report.note = opts.lang === 'de'
    ? (res.status >= 400 ? 'Der Server antwortete mit HTTP ' + res.status + ', vermutlich eine Fehlerseite. ' : '') + 'Serverseitige Prüfung des ausgelieferten HTML: Später per JavaScript geladene Skripte sind nicht sichtbar. Für eine vollständige Prüfung die Chrome-Erweiterung nutzen.'
    : (res.status >= 400 ? 'The server answered HTTP ' + res.status + ', so this may be an error page. ' : '') + 'Server-side scan of the initial HTML only: scripts injected later by JavaScript are not visible. Use the Chrome extension for a full runtime check.';
  return report;
}

const SKIP_EXT = /\.(pdf|jpe?g|png|gif|webp|svg|ico|zip|gz|rar|7z|mp[34]|mov|avi|webm|woff2?|ttf|css|js|json|xml|txt|docx?|xlsx?|pptx?|csv|exe|dmg)$/i;
const PRIORITY = /datenschutz|privacy|impressum|imprint|legal|kontakt|contact|cookie|agb|terms|checkout|kasse|cart|warenkorb|login|anmelden|register|newsletter|shop/i;

/** Pick same-site page links worth checking: legal and form pages first, then the rest in page order. */
function pickLinks(links, base, seen) {
  const b = new URL(base);
  const bare = (h) => h.replace(/^www\./, '');
  const out = [];
  for (const l of links) {
    let u; try { u = new URL(l.href || l, base); } catch (e) { continue; }
    if (!/^https?:$/.test(u.protocol) || bare(u.hostname) !== bare(b.hostname) || SKIP_EXT.test(u.pathname)) continue;
    u.hash = ''; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'].forEach((k) => u.searchParams.delete(k));
    const key = u.href.replace(/\/$/, '');
    if (seen.has(key)) continue;
    seen.add(key); out.push(u.href);
  }
  return out.sort((x, y) => (PRIORITY.test(y) ? 1 : 0) - (PRIORITY.test(x) ? 1 : 0));
}

/** Read up to `limit` page URLs from /sitemap.xml (one level of sitemap index). */
async function sitemapUrls(origin, allowPrivate, limit) {
  const locs = async (u) => { try { const r = await get(u, allowPrivate); if (r.status !== 200) return []; return [...r.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, '&')); } catch (e) { return []; } };
  let urls = await locs(origin + '/sitemap.xml');
  const nested = urls.filter((u) => /\.xml(\?|$)/i.test(u));
  if (nested.length) { urls = urls.filter((u) => !/\.xml(\?|$)/i.test(u)); for (const n of nested.slice(0, 3)) { urls = urls.concat(await locs(n)); if (urls.length >= limit) break; } }
  return urls.slice(0, limit);
}

/** Disallow rules for our crawler from robots.txt (groups for "*" and "GDPR-Compliance-Suite"). */
async function robotsRules(origin, allowPrivate) {
  try {
    const r = await get(origin + '/robots.txt', allowPrivate);
    if (r.status !== 200) return [];
    const rules = []; let applies = false; let inGroup = false;
    r.body.slice(0, 200000).split(/\r?\n/).forEach((line) => {
      const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*(?:#.*)?$/i.exec(line); if (!m) return;
      const k = m[1].toLowerCase();
      if (k === 'user-agent') { if (!inGroup) applies = false; inGroup = true; if (m[2] === '*' || /gdpr-compliance-suite/i.test(m[2])) applies = true; }
      else { inGroup = false; if (applies && k === 'disallow' && m[2]) rules.push(m[2]); }
    });
    return rules.slice(0, 500);
  } catch (e) { return []; }
}
const robotsAllowed = (rules, href) => { const p = new URL(href); const pathq = p.pathname + p.search; return !rules.some((r) => pathq.startsWith(r.replace(/\*.*$/, ''))); };

/**
 * Check several pages of one site: the start page, then legal and form pages, then other links
 * (from the page and its sitemap). Bounded by page count, parallelism and a time budget.
 */
async function crawlSite(input, opts) {
  opts = Object.assign({ max: 25, concurrency: 4, budgetMs: 25000, region: 'EU', lang: 'en' }, opts || {});
  const started = Date.now();
  const first = await scanUrl(input, Object.assign({}, opts, { keepLinks: true }));
  const seen = new Set([first.url.replace(/\/$/, '')]);
  const origin = new URL(first.url).origin;
  const rules = await robotsRules(origin, opts.allowPrivate);
  let queue = pickLinks(first.links || [], first.url, seen);
  if (queue.length < opts.max) queue = queue.concat(pickLinks(await sitemapUrls(origin, opts.allowPrivate, 300), first.url, seen));
  const skipped = queue.filter((u) => !robotsAllowed(rules, u)).length;
  queue = queue.filter((u) => robotsAllowed(rules, u));
  delete first.links;
  const reports = [first]; const failed = [];
  if (opts.onPage) opts.onPage(first, 1);
  async function worker() {
    while (queue.length && reports.length + failed.length < opts.max && Date.now() - started < opts.budgetMs) {
      const url = queue.shift();
      try {
        const r = await scanUrl(url, Object.assign({}, opts, { keepLinks: reports.length < 6 }));
        if (r.links && queue.length < opts.max * 2) queue = queue.concat(pickLinks(r.links, r.url, seen).filter((u) => robotsAllowed(rules, u)));
        delete r.links;
        if (r.httpStatus < 400) { reports.push(r); if (opts.onPage) opts.onPage(r, reports.length); } else failed.push({ url, status: r.httpStatus });
      } catch (e) { failed.push({ url, error: errorCode(e) }); }
    }
  }
  await Promise.all(Array.from({ length: opts.concurrency }, worker));
  const de = opts.lang === 'de';
  const stoppedEarly = queue.length > 0 && reports.length + failed.length < opts.max;
  const note = de
    ? reports.length + ' Seiten geprüft' + (failed.length ? ', ' + failed.length + ' nicht erreichbar' : '') + (stoppedEarly ? ' (Zeitlimit erreicht)' : '') + '. Serverseitige Prüfung: Später per JavaScript geladene Skripte sieht nur die Chrome-Erweiterung.'
    : reports.length + ' pages checked' + (failed.length ? ', ' + failed.length + ' could not be loaded' : '') + (stoppedEarly ? ' (time limit reached)' : '') + '. Server-side check: only the Chrome extension sees scripts loaded later by JavaScript.';
  const site = G.mergeReports(reports, { startUrl: first.url, note });
  site.failed = failed;
  site.robotsSkipped = skipped;
  return site;
}

/** Map low-level errors to stable codes the UI can explain in plain language. */
function errorCode(e) {
  const m = String((e && (e.code || e.message)) || e);
  if (/ENOTFOUND|EAI_AGAIN/.test(m)) return 'NOT_FOUND';
  if (/ECONNREFUSED|ECONNRESET|EHOSTUNREACH|ENETUNREACH/.test(m)) return 'UNREACHABLE';
  if (/Timeout|ETIMEDOUT/i.test(m)) return 'TIMEOUT';
  if (/CERT|SSL|TLS|self.signed|UNABLE_TO_VERIFY/i.test(m)) return 'TLS';
  if (/too large/i.test(m)) return 'TOO_LARGE';
  if (/Not an HTML page/.test(m)) return 'NOT_HTML';
  if (/private\/internal/.test(m)) return 'PRIVATE';
  if (/redirects/.test(m)) return 'REDIRECTS';
  if (/Port not allowed/.test(m)) return 'PORT';
  if (/Analysis timeout|ERR_WORKER_OUT_OF_MEMORY/.test(m)) return 'TOO_COMPLEX';
  if (/valid http/.test(m)) return 'INVALID';
  return 'UNKNOWN';
}

module.exports = { scanUrl, crawlSite, pickLinks, isPrivateIp, errorCode };
