// Run: node core/test.js
'use strict';
const assert = require('assert');
const G = require('./gdpr-core.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); } catch (e) { console.error('  ✗ ' + name + '\n    ' + e.message); process.exitCode = 1; }
}
const ids = (r) => r.findings.map((f) => f.id);
const rules = (f) => f.map((x) => x.ruleId);

console.log('Page analysis');

const BAD_HTML = `<!doctype html><html lang="de"><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC123"></script>
<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}gtag('config','G-ABC123');</script>
<script>!function(f,b,e,v,n,t,s){}(window,document,'script');fbq('init','123');</script>
<script src="https://static.hotjar.com/c/hotjar-1.js"></script>
<script src="https://mc.yandex.ru/metrika/tag.js"></script>
</head><body>
<iframe src="https://www.youtube.com/embed/abc"></iframe>
<iframe src="https://www.google.com/maps/embed?pb=1"></iframe>
<form action="/subscribe" method="post">
  <input type="email" name="email">
  <label><input type="checkbox" name="newsletter" checked> Ich möchte den Newsletter</label>
  <button>Send</button>
</form>
</body></html>`;

const GOOD_HTML = `<!doctype html><html lang="de"><head><link rel="stylesheet" href="/fonts.css"></head><body>
<div id="gdpr-consent-banner" class="cookie-banner"><p>Wir verwenden Cookies.</p><button>Alle ablehnen</button><button>Alle akzeptieren</button></div>
<script type="text/plain" data-consent="analytics" src="/matomo.js"></script>
<form action="/contact" method="post"><input type="email" name="email"><p>Hinweise in der <a href="/datenschutz">Datenschutzerklärung</a>.</p><label><input type="checkbox" name="consent"> Ich stimme zu</label></form>
<footer><a href="/datenschutz">Datenschutz</a> <a href="/impressum">Impressum</a></footer>
</body></html>`;

test('bad page: detects core problems', () => {
  const data = G.extractFromHtml(BAD_HTML, 'https://shop.example.de/');
  const r = G.analyzePage(data);
  const i = ids(r);
  ['tracking-without-consent', 'google-fonts', 'youtube-embed', 'google-maps', 'prechecked-consent', 'no-privacy-policy', 'no-impressum', 'session-replay', 'high-risk-transfer', 'us-transfer', 'form-no-notice'].forEach((id) => assert(i.includes(id), 'missing ' + id + ' in ' + i.join(',')));
  assert(r.score < 20, 'score should be low: ' + r.score);
  assert.strictEqual(r.grade, 'F');
  const names = r.trackers.map((t) => t.id);
  ['google-analytics', 'meta-pixel', 'hotjar', 'yandex-metrica', 'google-fonts'].forEach((t) => assert(names.includes(t), 'tracker ' + t));
});

test('good page: high score, banner with reject recognised', () => {
  const r = G.analyzePage(G.extractFromHtml(GOOD_HTML, 'https://firma.example.de/'));
  assert.deepStrictEqual(ids(r).filter((x) => !['us-transfer'].includes(x)), [], 'unexpected: ' + ids(r));
  assert(r.score >= 90 && r.grade === 'A', r.score + r.grade);
  assert(r.cmp.detected && r.cmp.banner.hasReject);
});

test('banner without reject flagged', () => {
  const html = '<html><body><div class="cookie-notice"><p>This site uses cookies to improve your experience.</p><button>Accept</button><a>Settings</a></div><a href="/privacy">Privacy</a></body></html>';
  const r = G.analyzePage(G.extractFromHtml(html, 'https://a.example.com/'));
  assert(ids(r).includes('banner-no-reject'), ids(r).join());
});

test('fresh scan: trackers before consent with CMP', () => {
  const html = '<html><body><div id="CybotCookiebotDialog">Cookies</div><a href="/privacy">Privacy</a></body></html>';
  const data = G.extractFromHtml(html, 'https://a.example.com/');
  data.requests = [{ url: 'https://www.google-analytics.com/g/collect?v=2' }];
  data.cookies = [{ name: '_ga', domain: '.example.com', secure: true, httpOnly: false, expirationDate: Date.now() / 1000 + 400 * 86400 }];
  const r = G.analyzePage(data, { consentContext: 'fresh' });
  ['tracking-before-consent', 'non-essential-cookies', 'cookie-lifetime'].forEach((id) => assert(ids(r).includes(id), id));
  assert(r.cmp.names.includes('Cookiebot'));
});

test('http + password', () => {
  const r = G.analyzePage(G.extractFromHtml('<form><input type=password name=pw></form>', 'http://login.example.com/'));
  assert(ids(r).includes('no-https') && ids(r).includes('password-over-http'));
});

test('server headers + Set-Cookie', () => {
  const data = G.extractFromHtml('<a href="/privacy">p</a><script src="https://cdn.jsdelivr.net/x.js"></script>', 'https://a.example.com/');
  data.responseHeaders = { Server: 'nginx/1.18.0' };
  data.setCookieHeaders = ['_fbp=fb.1.123; Path=/; Max-Age=7776000', 'PHPSESSID=abc; HttpOnly; Secure'];
  const r = G.analyzePage(data);
  ['server-sets-tracking-cookie', 'no-hsts', 'no-referrer-policy', 'server-version', 'public-cdn'].forEach((id) => assert(ids(r).includes(id), id + ' in ' + ids(r)));
});

test('outdated ODR link', () => {
  const r = G.analyzePage(G.extractFromHtml('<a href="/privacy">Privacy</a><a href="https://ec.europa.eu/consumers/odr">OS-Plattform</a>', 'https://a.example.com/'));
  assert(ids(r).includes('outdated-odr-link'));
});

test('cookie classification', () => {
  assert.strictEqual(G.classifyCookie('_ga_ABC').category, 'analytics');
  assert.strictEqual(G.classifyCookie('_fbp').vendor, 'Meta');
  assert.strictEqual(G.classifyCookie('JSESSIONID').category, 'necessary');
  assert.strictEqual(G.classifyCookie('random123').category, 'unknown');
});

test('registrable domain + tracker lookup', () => {
  assert.strictEqual(G.registrableDomain('www.shop.example.co.uk'), 'example.co.uk');
  assert.strictEqual(G.lookupTracker('https://www.youtube-nocookie.com/embed/x').id, 'youtube-nocookie');
  assert.strictEqual(G.lookupTracker('https://www.facebook.com/tr?id=1').id, 'meta-pixel');
  assert.strictEqual(G.lookupTracker('https://example.com/a.js'), null);
});

test('markdown report renders', () => {
  const md = G.pageReportMarkdown(G.analyzePage(G.extractFromHtml(BAD_HTML, 'https://x.de/')));
  assert(md.includes('# GDPR Compliance Report') && md.includes('Google Fonts'));
});

test('German finding texts cover every page rule', () => {
  const src = require('fs').readFileSync(__dirname + '/gdpr-core.js', 'utf8');
  const ids = [...new Set([...src.matchAll(/add\(\{ id: '([a-z-]+)'/g)].map((m) => m[1]))];
  const r = G.analyzePage(G.extractFromHtml(BAD_HTML, 'https://shop.example.de/'), { lang: 'de' });
  const en = G.analyzePage(G.extractFromHtml(BAD_HTML, 'https://shop.example.de/'));
  en.findings.forEach((f, i) => assert.notStrictEqual(r.findings[i].title, f.title, 'untranslated: ' + f.title));
  assert(ids.length >= 34, 'found ' + ids.length + ' ids');
  const missing = ids.filter((id) => !src.includes("'" + id + "': ["));
  assert.deepStrictEqual(missing, []);
  assert(r.findings.find((f) => f.id === 'google-fonts').title.includes('Google-Servern'));
});

console.log('Code analysis');

const JS = `
import ReactGA from 'react-ga4';
const link = "https://fonts.googleapis.com/css2?family=Inter";
const video = '<iframe src="https://www.youtube.com/embed/xyz"></iframe>';
console.log('user login', user.email, password);
logger.info("Registered " + customer.phoneNumber);
const hash = crypto.createHash('md5').update(password).digest('hex');
const agent = new https.Agent({ rejectUnauthorized: false });
fetch("http://api.partner.com/users");
document.cookie = "pref=1";
res.cookie('sid', token);
localStorage.setItem('userEmail', email);
const [marketingConsent, setMarketingConsent] = useState(true);
<input type="checkbox" name="newsletter" defaultChecked /> Newsletter
const ip = req.ip;
Sentry.init({ dsn, sendDefaultPii: true });
const sepa = "DE44 5001 0517 5407 3249 31";
const email2 = 'max.mustermann@gmx.de';
// const ignored = "https://fonts.googleapis.com/css";
fetch("https://fonts.googleapis.com/x"); // gdpr-ignore
gtag('consent', 'default', { analytics_storage: 'granted' });
`;

test('JS rules fire', () => {
  const f = G.analyzeCode(JS, 'app.jsx');
  const r = rules(f);
  ['tracking-sdk', 'google-fonts', 'youtube-nocookie', 'pii-in-logs', 'weak-password-hash', 'tls-disabled', 'plain-http', 'client-cookie', 'cookie-flags', 'pii-in-storage', 'default-opt-in', 'prechecked-consent', 'ip-address', 'error-tracking-pii', 'hardcoded-iban', 'hardcoded-email', 'consent-mode-default-granted']
    .forEach((id) => assert(r.includes(id), 'missing ' + id + ' -> ' + r.join(',')));
  assert.strictEqual(r.filter((x) => x === 'google-fonts').length, 1, 'comment/ignore lines must be skipped');
  const pii = f.filter((x) => x.ruleId === 'pii-in-logs');
  assert(pii.some((x) => x.severity === 'high'), 'password in log should be high');
});

test('quick fixes are correct', () => {
  const f = G.analyzeCode(JS, 'app.jsx');
  const lines = JS.split('\n');
  const apply = (fix) => { const l = lines[fix.line]; return l.slice(0, fix.start) + fix.replacement + l.slice(fix.end); };
  const yt = f.find((x) => x.ruleId === 'youtube-nocookie');
  assert(apply(yt.fix).includes('https://www.youtube-nocookie.com/embed/xyz'), apply(yt.fix));
  const pc = f.find((x) => x.ruleId === 'prechecked-consent');
  assert(!/defaultChecked/.test(apply(pc.fix)), apply(pc.fix));
  const http = f.find((x) => x.ruleId === 'plain-http');
  assert(apply(http.fix).includes('"https://api.partner.com/users"'));
});

test('Java / Python / SQL', () => {
  const java = `@Entity class Patient {\n  private String email;\n  private String diagnosis;\n  private String religion;\n  log.info("patient email {}", email);\n  MessageDigest.getInstance("MD5"); // password digest\n  String ip = request.getRemoteAddr();\n}`;
  const r = rules(G.analyzeCode(java, 'Patient.java'));
  ['special-category-data', 'pii-in-logs', 'weak-password-hash', 'ip-address'].forEach((id) => assert(r.includes(id), id + ' ' + r));
  const py = `import requests\nrequests.get(url, verify=False)\nlogging.info("pw %s", password)\nhealth_status = models.CharField()`;
  const rp = rules(G.analyzeCode(py, 'x.py'));
  ['tls-disabled', 'pii-in-logs', 'special-category-data'].forEach((id) => assert(rp.includes(id), id + ' ' + rp));
  const sql = 'CREATE TABLE users (\n  email VARCHAR(255),\n  ethnicity VARCHAR(50),\n  passport_number VARCHAR(20)\n);';
  const rs = rules(G.analyzeCode(sql, 'schema.sql'));
  assert(rs.includes('special-category-data') && rs.includes('national-id-data'), rs);
});

test('no false positives on clean code', () => {
  const clean = `import { useState } from 'react';\nconst [open, setOpen] = useState(false);\nconst url = "https://api.example.com/v1";\nfunction validateEmail(v) { return /@/.test(v); }\nconsole.log('loaded');\nconst img = 'logo@2x.png';\nconst [consent, setConsent] = useState(false);`;
  const f = G.analyzeCode(clean, 'a.js');
  assert.deepStrictEqual(rules(f), [], rules(f).join());
});

test('XML namespaces are not plain-http findings', () => {
  const f = G.analyzeCode('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">', 'sitemap.xml');
  assert.deepStrictEqual(f.filter((x) => x.ruleId === 'plain-http'), []);
});

test('minSeverity filter', () => {
  const f = G.analyzeCode(JS, 'a.js', { minSeverity: 'high' });
  assert(f.every((x) => ['critical', 'high'].includes(x.severity)));
});

test('data inventory + RoPA', () => {
  const inv = G.collectDataInventory('class U { String firstName; String email; String iban; String religion; LocalDate dateOfBirth; String validateEmail; }', 'U.java');
  const fields = inv.map((e) => e.field);
  ['firstName', 'email', 'iban', 'religion', 'dateOfBirth'].forEach((x) => assert(fields.includes(x), x));
  assert(!fields.includes('validateEmail'));
  const md = G.ropaMarkdown(inv, { controller: 'ACME GmbH' });
  assert(md.includes('Special categories') && md.includes('ACME GmbH'));
});

test('IBAN validation', () => {
  assert(G.ibanValid('DE44 5001 0517 5407 3249 31'));
  assert(!G.ibanValid('DE00 0000 0000 0000 0000 00'));
});

test('edge: invalid minSeverity shows all, empty input safe', () => {
  assert(G.analyzeCode('const p = md5(password);', 'a.js', { minSeverity: 'bogus' }).length > 0);
  assert.deepStrictEqual(G.analyzeCode('', 'a.js'), []);
  assert.deepStrictEqual(G.analyzeCode(null, 'a.js'), []);
  const r = G.analyzePage({ url: 'example.com', scripts: null });
  assert.strictEqual(r.url, 'https://example.com/');
  assert(G.analyzePage(undefined).score >= 0);
});

test('edge: youtube fix on m.youtube.com and bare host', () => {
  ['<iframe src="https://m.youtube.com/embed/a">', '<iframe src="https://youtube.com/embed/a">', '<iframe src="//www.youtube.com/embed/a">'].forEach((line) => {
    const f = G.analyzeCode(line, 'a.html').find((x) => x.ruleId === 'youtube-nocookie');
    const out = line.slice(0, f.fix.start) + f.fix.replacement + line.slice(f.fix.end);
    assert(/\/\/www\.youtube-nocookie\.com\/embed\/a/.test(out), out);
  });
});

test('edge: glob matching', () => {
  const m = (g, p) => G.globToRegExp(g).test(p);
  assert(m('**/fixtures/**', 'a/fixtures/x.js') && m('core/test.js', 'core/test.js') && !m('core/test.js', 'x/core/test.js.bak'));
  assert(m('*.min.js', 'web/app.min.js') && m('dist/', 'dist/a/b.js') && !m('*.min.js', 'app.js'));
});

test('edge: CRLF, tabs, long minified line', () => {
  const f = G.analyzeCode('a\r\n\tconst p = md5(password);\r\n' + 'x'.repeat(5000) + 'md5(password)', 'a.js');
  assert.strictEqual(f.filter((x) => x.ruleId === 'weak-password-hash').length, 1);
  assert.strictEqual(f[0].line, 1);
});

test('normalizeUrl handles ports, spaces and junk', () => {
  assert.strictEqual(G.normalizeUrl('localhost:3000'), 'http://localhost:3000/');
  assert.strictEqual(G.normalizeUrl('shop.de:8080/x'), 'https://shop.de:8080/x');
  assert.strictEqual(G.normalizeUrl('  Example.COM '), 'https://example.com/');
  assert.strictEqual(G.normalizeUrl('https://exa mple.com'), '');
  assert.strictEqual(G.normalizeUrl('ftp://x.de'), '');
  assert.strictEqual(G.normalizeUrl('http://'), '');
  assert.strictEqual(G.normalizeUrl('nodot'), '');
  assert.strictEqual(G.normalizeUrl('bäckerei.de'), 'https://xn--bckerei-5wa.de/');
  assert.strictEqual(G.normalizeUrl('http://127.0.0.1:8099/'), 'http://127.0.0.1:8099/');
});

test('templates never print undefined for empty fields', () => {
  const outs = [G.privacyPolicyMarkdown({ company: undefined, address: '', email: '  ' }), G.impressumMarkdown({ company: undefined, address: undefined }), G.dsarTemplate({ name: undefined, controller: '' }), G.cookieBanner({ policyUrl: undefined }).snippet];
  outs.forEach((o) => assert(!/undefined/.test(o), o.slice(0, 200)));
  assert(outs[0].includes('[Company name]'));
});

console.log('Generators');

test('cookie banner snippet is valid JS and blocks scripts', () => {
  const b = G.cookieBanner({ lang: 'de', categories: ['analytics', 'marketing'] });
  new Function(b.js); // syntax check
  assert(b.html.includes('Alle ablehnen') && b.html.includes('Alle akzeptieren'));
  assert(b.snippet.includes('<style>'));
});

test('banner passes its own page scan (no reject issue)', () => {
  const b = G.cookieBanner({});
  const r = G.analyzePage(G.extractFromHtml('<html><body>' + b.html.replace(' hidden>', '>') + '<a href="/privacy">Privacy</a></body></html>', 'https://a.example.com/'));
  assert(!ids(r).includes('banner-no-reject'), ids(r).join());
  assert(r.cmp.detected);
});

test('templates', () => {
  assert(G.privacyPolicyMarkdown({ company: 'ACME', services: ['newsletter', 'analytics'], trackers: [{ name: 'GA', vendor: 'Google', country: 'US', category: 'analytics' }] }).includes('Data Privacy Framework'));
  assert(G.impressumMarkdown({ company: 'ACME GmbH' }).includes('§ 5 DDG'));
  assert(G.dsarTemplate({ type: 'erasure' }).includes('Art. 17'));
  assert(G.dsarTemplate({ type: 'access', side: 'controller' }).includes('one month'));
});

test('gtag.js loader is classified by its ID (GA4 vs Ads vs plain GTM)', () => {
  const page = (src) => G.analyzePage(G.extractFromHtml('<html><head><script src="' + src + '"></script></head><body></body></html>', 'https://shop.de/'), {});
  const ga = page('https://www.googletagmanager.com/gtag/js?id=G-ABC123');
  assert(ga.trackers.some((x) => x.id === 'google-analytics'), 'GA4 detected');
  assert(ga.findings.some((f) => f.id === 'tracking-without-consent'), 'GA4 without consent is critical');
  assert(page('https://www.googletagmanager.com/gtag/js?id=AW-999').trackers.some((x) => x.id === 'google-ads'), 'Ads detected');
  assert(page('https://www.googletagmanager.com/gtm.js?id=GTM-ABCD').trackers.some((x) => x.id === 'google-tag-manager'), 'GTM stays GTM');
});

test('Consent Mode v2: missing, v1 only, granted default, v2 ok', () => {
  const run = (inline) => G.analyzePage(G.extractFromHtml('<html><head><script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>' + (inline ? '<script>' + inline + '</script>' : '') + '</head><body></body></html>', 'https://shop.de/'), {});
  const ids = (r) => r.findings.map((f) => f.id);
  assert(ids(run('')).includes('consent-mode-missing'), 'missing');
  assert(ids(run("gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied'})")).includes('consent-mode-v1'), 'v1');
  assert(ids(run("gtag('consent','default',{ad_storage:'granted',analytics_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'})")).includes('consent-mode-granted'), 'granted');
  const ok = run("gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})");
  assert(!ids(ok).some((i) => i.startsWith('consent-mode')) && ok.passed.includes('Google Consent Mode v2 default found'), 'v2 passes');
});

test('cookie policy lists real and typical cookies without duplicates', () => {
  const r = G.analyzePage({ url: 'https://shop.de/', cookies: [{ name: '_hjSession_9', domain: 'shop.de' }], scripts: [{ src: 'https://static.hotjar.com/c/hotjar-1.js' }, { src: 'https://connect.facebook.net/en_US/fbevents.js' }] }, {});
  const md = G.cookieDeclarationMarkdown(r, { lang: 'de' });
  assert(md.includes('# Cookie-Richtlinie') && md.includes('`_fbp`') && md.includes('`_hjSession_9`'), 'content');
  assert(!md.includes('`_hjSession_<ID>`'), 'typical twin of a real cookie is skipped');
  assert(!/undefined/.test(md) && !/undefined/.test(G.cookieDeclarationMarkdown(null)), 'no undefined');
});

test('records of processing and processing agreement cover the required points', () => {
  const r = G.analyzePage(G.extractFromHtml('<html><head><script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script></head><body><form><input name=email></form></body></html>', 'https://shop.de/'), {});
  const ropa = G.websiteRopaMarkdown(r, { lang: 'en' });
  assert(ropa.includes('Website statistics') && ropa.includes('Google (USA)') && ropa.includes('Contact form'), 'ropa entries');
  const dpa = G.dpaMarkdown({ lang: 'de', subprocessors: 'Hetzner | Hosting | DE' });
  ['lit. a', 'lit. b', 'lit. c', 'lit. e', 'lit. f', 'lit. g', 'lit. h', 'Hetzner | Hosting | DE'].forEach((x) => assert(dpa.includes(x), 'dpa has ' + x));
});

test('site merge counts pages per problem and diff finds new problems', () => {
  const mk = (url, src) => G.analyzePage(G.extractFromHtml('<html><head>' + src + '</head><body></body></html>', url), {});
  const a = mk('https://s.de/', '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=A">');
  const b = mk('https://s.de/kontakt', '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=A"><script src="https://static.hotjar.com/c/hotjar-1.js"></script>');
  const site = G.mergeReports([a, b]);
  assert.equal(site.pages.length, 2);
  assert.equal(site.findings.find((f) => f.id === 'google-fonts').pages.length, 2);
  const d = G.diffReports(G.mergeReports([a]), site);
  assert(d.added.some((f) => f.id === 'session-replay') && !d.fixed.length, 'diff');
});

test('monitoring workflow is valid-looking YAML with block mappings around expressions', () => {
  const y = G.monitorWorkflow({ url: 'https://shop.de', schedule: 'daily' });
  assert(y.includes("cron: '17 6 * * *'") && y.includes('--fail-on-new') && !/\{[^}\n]*\$\{\{/.test(y));
});

test('cookie banner includes Consent Mode v2 default unless switched off', () => {
  assert(G.cookieBanner({}).snippet.includes("gtag('consent', 'default'"));
  assert(!G.cookieBanner({ consentMode: false }).snippet.includes("'consent', 'default'"));
});

console.log('\n' + passed + ' tests passed' + (process.exitCode ? ' — SOME FAILED' : ''));
