// End-to-end tests for the web app: user flows, accessibility (axe-core) and SEO basics.
// Run: npm run e2e   (builds the site first; set CHROME_PATH to use a local Chrome)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PORT = 8790;
const BASE = 'http://127.0.0.1:' + PORT;
const FIXTURE_PORT = 8791;

let server; let fixture; let browser;
const CHROME = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);

before(async () => {
  server = spawn(process.execPath, ['web/server.js'], { env: { ...process.env, PORT: String(PORT), ALLOW_PRIVATE: '1' }, stdio: 'ignore' });
  // A small site with known problems, served locally so the URL scan is deterministic.
  fixture = createServer((req, res) => {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end('<!doctype html><html lang="en"><head><title>Shop</title><script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>' +
      '<link href="https://fonts.googleapis.com/css2?family=Roboto" rel="stylesheet"></head><body><a href="/datenschutz">Datenschutz</a> <a href="/kontakt">Kontakt</a><form><input type="email" name="email"></form></body></html>');
  }).listen(FIXTURE_PORT);
  browser = await chromium.launch(CHROME ? { executablePath: CHROME, args: ['--no-sandbox'] } : { args: ['--no-sandbox'] });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(BASE + '/')).ok) return; } catch (e) { /* not up yet */ } await wait(100); }
  throw new Error('web server did not start');
});
after(async () => { await browser?.close(); server?.kill(); fixture?.close(); });

async function page(path = '/', opts = {}) {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...opts });
  const errors = [];
  pg.on('pageerror', (e) => errors.push(String(e)));
  await pg.goto(BASE + path);
  await pg.waitForLoadState('networkidle');
  pg.errors = errors;
  return pg;
}

// The site's CSP blocks injected inline scripts (that is the point), so axe is evaluated through the
// DevTools protocol instead of a <script> tag.
async function axe(pg) {
  await pg.evaluate(AXE);
  const res = await pg.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
  return res.violations.map((v) => v.id + ' (' + v.nodes.length + ')');
}

test('sample report renders with score explanation and export menu', async () => {
  const pg = await page('/');
  await pg.click('.replay .rp-actions .link');
  await pg.waitForSelector('#scanResult .finding');
  assert.ok(await pg.locator('.scoreinfo summary').isVisible(), 'score explanation shown');
  const exportBtn = pg.locator('#scanResult [aria-haspopup=menu]');
  await exportBtn.focus(); await pg.keyboard.press('ArrowDown');
  assert.equal(await exportBtn.getAttribute('aria-expanded'), 'true');
  assert.equal(await pg.evaluate(() => document.activeElement.getAttribute('role')), 'menuitem');
  await pg.keyboard.press('Escape');
  assert.equal(await exportBtn.getAttribute('aria-expanded'), 'false');
  assert.equal(await pg.evaluate(() => document.activeElement.getAttribute('aria-haspopup')), 'menu', 'focus returns to button');
  assert.deepEqual(pg.errors, []);
  await pg.close();
});

test('URL scan finds known problems on a live page', async () => {
  const pg = await page('/');
  await pg.fill('#urlInput', '127.0.0.1:' + FIXTURE_PORT);
  await pg.click('#urlBtn');
  await pg.waitForSelector('#scanResult .finding', { timeout: 15000 });
  const text = await pg.innerText('#scanResult');
  assert.match(text, /Google Fonts/i);
  assert.match(text, /Tracking without any consent/i, 'GA4 via gtag.js counts as tracking');
  await pg.close();
});

test('unreachable address shows a plain-language error with a paste fallback', async () => {
  const pg = await page('/');
  await pg.fill('#urlInput', 'does-not-exist.invalid');
  await pg.click('#urlBtn');
  await pg.waitForSelector('#scanStatus.error', { timeout: 15000 });
  const msg = await pg.innerText('#scanStatus');
  assert.doesNotMatch(msg, /ENOTFOUND|getaddrinfo/);
  assert.match(msg, /does not exist|not answering/);
  await pg.click('#scanStatus button');
  assert.ok(await pg.locator('#htmlInput').isVisible(), 'paste mode opened');
  await pg.close();
});

test('invalid URL input is rejected before any request', async () => {
  const pg = await page('/');
  await pg.fill('#urlInput', 'https://exa mple.com');
  await pg.click('#urlBtn');
  assert.equal(await pg.getAttribute('#urlInput', 'aria-invalid'), 'true');
  await pg.close();
});

test('privacy policy template has no "undefined" and renders a preview', async () => {
  const pg = await page('/#generate');
  await pg.click('#genTabs [data-gen=policy]');
  await pg.waitForSelector('#genPreview:not([hidden]) h1');
  assert.doesNotMatch(await pg.innerText('#genPreview'), /undefined/);
  await pg.click('#genMode [data-mode=html]');
  await pg.waitForFunction(() => document.getElementById('genOut').value.startsWith('<h1>'));
  assert.match(await pg.inputValue('#genOut'), /<h2>/);
  assert.doesNotMatch(await pg.inputValue('#genOut'), /<script/i);
  await pg.close();
});

test('checklist can hide answered questions', async () => {
  const pg = await page('/#assess');
  const first = pg.locator('.q').first();
  const before = await pg.locator('.q').count();
  await first.locator('[data-v=yes]').click();
  await pg.check('#assessOpen');
  assert.equal(await pg.locator('.q').count(), before - 1);
  await pg.evaluate(() => localStorage.clear());
  await pg.close();
});

test('German page uses German UI and German rules by default', async () => {
  const pg = await page('/de/');
  assert.equal(await pg.getAttribute('html', 'lang'), 'de');
  assert.equal(await pg.isChecked('#deRules'), true);
  await pg.close();
});

for (const scheme of ['light', 'dark']) {
  test('no WCAG 2.2 AA violations (' + scheme + ')', async () => {
    for (const path of ['/', '/de/', '/gdpr-checklist/', '/cookie-banner-generator/']) {
      const pg = await page(path, { colorScheme: scheme, reducedMotion: 'reduce' }); // audit the settled page, not mid-animation
      if (path === '/') { await pg.click('.replay .rp-actions .link'); await pg.waitForSelector('#scanResult .finding'); }
      assert.deepEqual(await axe(pg), [], scheme + ' ' + path);
      await pg.close();
    }
  });
}

test('SEO basics on every built page', async () => {
  const sitemap = await (await fetch(BASE + '/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  assert.ok(urls.length >= 18, 'sitemap lists pages');
  for (const path of urls) {
    const html = await (await fetch(BASE + path)).text();
    assert.match(html, /<title>[^<]{10,70}<\/title>/, path + ' title');
    assert.match(html, /<meta name="description" content="[^"]{50,170}"/, path + ' description');
    assert.match(html, /<link rel="canonical"/, path + ' canonical');
    assert.match(html, /hreflang="x-default"/, path + ' hreflang');
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, path + ' single h1');
  }
});

test('phone menu opens, names the current tool, closes with Escape', async () => {
  const pg = await page('/#generate', { viewport: { width: 390, height: 844 } });
  assert.equal(await pg.isVisible('#nav'), false, 'nav collapsed on phones');
  assert.equal(await pg.innerText('#menuCurrent'), 'Templates');
  await pg.click('#menuBtn');
  assert.equal(await pg.getAttribute('#menuBtn', 'aria-expanded'), 'true');
  assert.ok(await pg.isVisible('#nav a[href="#fines"]'));
  assert.deepEqual(await axe(pg), [], 'menu open');
  await pg.keyboard.press('Escape');
  assert.equal(await pg.getAttribute('#menuBtn', 'aria-expanded'), 'false');
  assert.equal(await pg.evaluate(() => document.activeElement.id), 'menuBtn');
  await pg.click('#menuBtn'); await pg.click('#nav a[href="#fines"]');
  await pg.waitForFunction(() => document.getElementById('menuCurrent').textContent === 'Fines', null, { timeout: 3000 });
  assert.equal(await pg.isVisible('#nav'), false, 'closes after choosing');
  const overflow = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.equal(overflow, false, 'no horizontal scroll');
  await pg.close();
});

test('home replay plays to the final state and leads to the scan box', async () => {
  const pg = await page('/');
  await pg.waitForSelector('.replay.done', { timeout: 5000 });
  assert.equal(await pg.locator('.rp-req.in').count(), 5);
  assert.match(await pg.innerText('.rp-count'), /5\s*requests/);
  await pg.click('.rp-actions .btn.primary');
  assert.equal(await pg.evaluate(() => document.activeElement.id), 'urlInput');
  await pg.close();
  const rm = await page('/de/', { reducedMotion: 'reduce' });
  assert.ok(await rm.locator('.replay.done').count(), 'reduced motion shows the end state at once');
  assert.match(await rm.innerText('h1'), /Google/);
  await rm.close();
});

test('whole-site check merges pages and feeds the document generators', async () => {
  const pg = await page('/');
  await pg.fill('#urlInput', '127.0.0.1:' + FIXTURE_PORT);
  assert.ok(await pg.isVisible('#siteMode'), 'whole-site option shown when the server is available');
  await pg.check('#siteMode');
  await pg.click('#urlBtn');
  await pg.waitForSelector('#scanResult .finding', { timeout: 40000 });
  assert.match(await pg.innerText('#scanResult h2'), /Whole site/);
  await pg.click('#scanResult [role=tab]:has-text("Pages")');
  assert.equal(await pg.locator('#scanResult table a').count(), 3);
  await pg.click('#scanResult button:has-text("Create documents")');
  await pg.click('[role=menuitem]:has-text("Cookie policy")');
  await pg.waitForFunction(() => /_ga/.test(document.getElementById('genPreview').textContent));
  assert.ok(await pg.locator('#genPreview table').count() >= 1, 'cookie table rendered');
  await pg.click('#tab-monitor');
  await pg.waitForFunction(() => /cron/.test(document.getElementById('genOut').value));
  assert.match(await pg.inputValue('#genOut'), /127\.0\.0\.1/);
  assert.deepEqual(pg.errors, []);
  await pg.close();
});

test('German processing agreement page renders all Art. 28(3) points', async () => {
  const pg = await page('/de/av-vertrag-vorlage/');
  await pg.waitForSelector('#genPreview:not([hidden]) h2');
  const text = await pg.innerText('#genPreview');
  for (const x of ['lit. a', 'lit. h', 'Anlage 3']) assert.ok(text.includes(x), x);
  assert.deepEqual(await axe(pg), []);
  await pg.close();
});

test('user input in document previews stays text (no HTML injection)', async () => {
  const pg = await page('/#generate');
  let fired = false; pg.on('dialog', async (d) => { fired = true; await d.dismiss(); });
  await pg.click('#tab-dpa');
  await pg.fill('#aController', '<img src=x onerror=alert(1)>[x](javascript:alert(1))');
  await pg.waitForFunction(() => /onerror/.test(document.getElementById('genPreview').textContent));
  assert.equal(await pg.locator('#genPreview img').count(), 0);
  assert.equal(await pg.locator('#genPreview a[href^="javascript"]').count(), 0);
  assert.equal(fired, false);
  await pg.close();
});

test('privacy page lets visitors delete everything the site stored and switch off history', async () => {
  const pg = await page('/');
  await pg.evaluate(() => { localStorage.setItem('gdprcheck:history', '{"x.de":[{"s":1,"g":"F","d":"2026-12-01T00:00:00Z"}]}'); localStorage.setItem('gdprcheck:theme', '"dark"'); localStorage.setItem('other-site-key', '1'); });
  await pg.goto(BASE + '/privacy/');
  await pg.click('#clearData');
  const left = await pg.evaluate(() => Object.keys(localStorage));
  assert.deepEqual(left.filter((k) => k.startsWith('gdprcheck:')), []);
  assert.ok(left.includes('other-site-key'), 'only our own entries are removed');
  await pg.uncheck('#keepHistory');
  assert.equal(await pg.evaluate(() => localStorage.getItem('gdprcheck:keepHistory')), 'false');
  assert.deepEqual(await axe(pg), []);
  assert.deepEqual(pg.errors, []);
  await pg.evaluate(() => localStorage.clear());
  await pg.close();
});
