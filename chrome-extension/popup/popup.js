'use strict';
const G = GDPRCore;
const UI_LANG = (() => { try { return (chrome.i18n.getUILanguage() || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'; } catch (e) { return 'en'; } })();
const M = (key, fallback) => { try { return chrome.i18n.getMessage(key) || fallback; } catch (e) { return fallback; } };
function localize() {
  document.documentElement.lang = UI_LANG;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = M(el.dataset.i18n, el.textContent); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = M(el.dataset.i18nTitle, el.title); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', M(el.dataset.i18nAria, el.getAttribute('aria-label'))); });
}
const $ = (id) => document.getElementById(id);
let lastReport = null;

// Safe DOM builder (page data is untrusted: never use innerHTML with it)
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else el.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
}

function showStatus(msg, isError) { const s = $('status'); s.textContent = msg; s.className = 'status' + (isError ? ' error' : ''); s.hidden = !msg; }

async function getTab() {
  // popup.html?tabId=123 lets the report be opened in a full tab (and enables automated tests)
  const forced = new URLSearchParams(location.search).get('tabId');
  if (forced) return chrome.tabs.get(+forced);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isScannable(url) { return /^https?:/i.test(url || '') && !/^https:\/\/chrome\.google\.com\/webstore|^https:\/\/chromewebstore\.google\.com/.test(url); }

async function collect(tab) {
  const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['lib/gdpr-core.js', 'content/collect.js'] });
  if (!res || !res.result) throw new Error('Could not read the page.');
  if (res.result.error) throw new Error(res.result.error);
  return res.result;
}

async function cookiesFor(tabUrl, hosts) {
  const seen = new Map();
  const add = (list) => list.forEach((c) => seen.set(c.name + '|' + c.domain + '|' + c.path, c));
  add(await chrome.cookies.getAll({ url: tabUrl }));
  const domains = [...new Set(hosts.map((hh) => G.registrableDomain(hh)))].slice(0, 60);
  for (const d of domains) { try { add(await chrome.cookies.getAll({ domain: d })); } catch (e) { /* ignore */ } }
  return [...seen.values()];
}

async function runScan(opts) {
  opts = opts || {};
  const tab = await getTab();

  if (!tab) { showStatus(M('noTab', 'No tab to scan.'), true); return; }
  if (!isScannable(tab.url)) { showStatus(M('onlyWeb', 'Only websites (http or https) can be checked.'), true); return; }
  if (tab.status === 'loading') showStatus(M('stillLoading', 'Page still loading…')); else showStatus(M('checking', 'Checking…'));
  const data = await collect(tab);
  const bg = await chrome.runtime.sendMessage({ type: 'getRequests', tabId: tab.id });
  const reqs = (bg && bg.requests) || [];
  // merge webRequest log with Performance API entries
  const urls = new Set(data.requests.map((r) => r.url));
  reqs.forEach((r) => { if (!urls.has(r.url)) data.requests.push(r); });
  const pageHost = new URL(tab.url).hostname;
  const thirdHosts = [...new Set(data.requests.map((r) => { try { return new URL(r.url).hostname; } catch (e) { return null; } }).filter((x) => x && G.registrableDomain(x) !== G.registrableDomain(pageHost)))];

  if (opts.freshCookies) {
    // only cookies observed being set during the fresh load, limited to involved domains
    const involved = new Set([G.registrableDomain(pageHost), ...thirdHosts.map((x) => G.registrableDomain(x))]);
    data.cookies = opts.freshCookies.filter((c) => involved.has(G.registrableDomain(c.domain.replace(/^\./, ''))));
  } else {
    data.cookies = await cookiesFor(tab.url, thirdHosts);
  }
  const region = $('region').value;
  const report = G.analyzePage(data, { consentContext: opts.fresh ? 'fresh' : 'unknown', region, lang: UI_LANG });
  lastReport = report;
  render(report);
  showStatus('');
}

async function freshScan() {
  const tab = await getTab();
  if (!isScannable(tab.url)) { showStatus('This page cannot be scanned.', true); return; }
  const origin = new URL(tab.url).origin;
  showStatus(M('clearing', 'Clearing site data and reloading…'));
  await chrome.browsingData.remove({ origins: [origin] }, { cookies: true, localStorage: true, indexedDB: true, cacheStorage: true, serviceWorkers: true });
  await chrome.runtime.sendMessage({ type: 'clearRequests', tabId: tab.id, url: tab.url });
  const added = new Map();
  const onChanged = (info) => { if (!info.removed) added.set(info.cookie.name + '|' + info.cookie.domain, info.cookie); else added.delete(info.cookie.name + '|' + info.cookie.domain); };
  chrome.cookies.onChanged.addListener(onChanged);
  await new Promise((resolve) => {
    const done = (id, info) => { if (id === tab.id && info.status === 'complete') { chrome.tabs.onUpdated.removeListener(done); resolve(); } };
    chrome.tabs.onUpdated.addListener(done);
    chrome.tabs.reload(tab.id, { bypassCache: true });
    setTimeout(resolve, 20000);
  });
  showStatus(M('waitLate', 'Page loaded, waiting for late scripts (4 s)…'));
  await new Promise((r) => setTimeout(r, 4000));
  chrome.cookies.onChanged.removeListener(onChanged);
  await runScan({ fresh: true, freshCookies: [...added.values()] });
}

/* ------------------------------ rendering ------------------------------ */

function stampSvg(grade, score) {
  grade = /^[A-F]$/.test(grade) ? grade : '?';
  const d = new Date(); const ring = ('GDPR CHECK · ' + d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear() + ' · SCORE ' + score + '/100 · ');
  const ink = { A: 'var(--ok)', B: 'var(--ok)', C: 'var(--med)' }[grade] || 'var(--high)';
  return `<svg viewBox="0 0 200 200" style="color:${ink}" role="img" aria-label="Grade ${grade}, score ${score} of 100"><defs>
    <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.45" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
    <path id="ring" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"/></defs>
    <g filter="url(#rough)" fill="currentColor" stroke="currentColor"><circle cx="100" cy="100" r="94" fill="none" stroke-width="5"/><circle cx="100" cy="100" r="60" fill="none" stroke-width="2.5"/>
    <text font-family="Archivo" font-weight="800" font-size="13.2" letter-spacing="1.4" stroke="none"><textPath href="#ring" textLength="458">${ring}</textPath></text>
    <text x="100" y="124" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="72" stroke="none">${grade}</text></g></svg>`;
}

function render(r) {
  $('summary').hidden = false; $('tabs').hidden = false; $('exportBtn').disabled = false;
  const score = Math.max(0, Math.min(100, Math.round(+r.score) || 0));
  const sc = $('score'); sc.innerHTML = stampSvg(r.grade, Math.max(0, Math.min(100, Math.round(+score) || 0))); // grade is A–F only, score a number sc.classList.remove('pressed'); void sc.offsetWidth; sc.classList.add('pressed');
  $('url').textContent = r.title || r.url; $('url').title = r.url;
  const counts = $('counts'); counts.replaceChildren();
  const total = r.findings.length;
  const bar = h('div', { class: 'counts', 'aria-hidden': 'true' }, total ? G.SEVERITIES.filter((s) => r.summary[s]).map((s) => h('span', { class: 'bg-' + s, style: 'width:' + (r.summary[s] / total * 100) + '%' })) : h('span', { class: 'bg-ok', style: 'width:100%' }));
  const legend = h('div', { class: 'legend' }, total ? G.SEVERITIES.filter((s) => r.summary[s]).map((s) => h('span', {}, h('i', { class: 'dot bg-' + s }), h('b', { text: r.summary[s] }), ' ' + M('sev_' + s, s).toLowerCase())) : h('span', { text: M('noProblems', 'No problems found') }));
  counts.replaceWith(h('div', { id: 'counts' }, bar, legend));
  $('mode').textContent = r.consentContext === 'fresh' ? M('modeFresh', 'Fresh visit, before any consent.') : M('modeSession', 'Your current session, so earlier consent may apply.');

  $('c-issues').textContent = r.findings.length;
  $('c-trackers').textContent = r.trackers.length;
  $('c-cookies').textContent = r.cookies.length;
  $('c-network').textContent = r.thirdParties.length;
  $('c-passed').textContent = r.passed.length;

  // Issues
  const pi = $('p-issues'); pi.replaceChildren();
  if (!r.findings.length) pi.append(h('div', { class: 'empty', text: M('noProblems', 'No problems found by the automated checks.') }));
  r.findings.forEach((f) => {
    pi.append(h('details', { class: 'finding ' + f.severity },
      h('summary', {}, h('span', { class: 'sev ' + f.severity, text: M('sev_' + f.severity, f.severity) }), h('b', { text: f.title })),
      h('div', { class: 'body' },
        h('p', { text: f.description }),
        h('p', { class: 'fix' }, h('b', { text: M('howToFix', 'How to fix: ') }), f.recommendation),
        f.references.length ? h('p', { class: 'refs', text: f.references.join(' · ') }) : null,
        f.evidence.length ? h('div', { class: 'evidence' }, f.evidence.map((e) => h('div', { text: e }))) : null)));
  });

  // Trackers / services
  const pt = $('p-trackers'); pt.replaceChildren();
  if (!r.trackers.length) pt.append(h('div', { class: 'empty', text: M('noServices', 'No known third-party services detected.') }));
  else pt.append(h('table', {}, h('tr', {}, [M('thService', 'Service'), M('thCategory', 'Category'), M('thVendor', 'Vendor'), M('thTransfer', 'Transfer')].map((x) => h('th', { text: x }))),
    r.trackers.map((t) => h('tr', {}, h('td', { text: t.name, title: t.evidence.join('\n') }), h('td', {}, h('span', { class: 'tag', text: t.category })), h('td', { text: t.vendor + ' (' + t.country + ')' }), h('td', {}, transferTag(t.transfer))))));

  // Cookies
  const pc = $('p-cookies'); pc.replaceChildren();
  if (!r.cookies.length) pc.append(h('div', { class: 'empty', text: M('noCookies', 'No cookies found.') }));
  else pc.append(h('table', {}, h('tr', {}, [M('thName', 'Name'), M('thDomain', 'Domain'), M('thCategory', 'Category'), M('thExpires', 'Expires')].map((x) => h('th', { text: x }))),
    r.cookies.slice().sort((a, b) => catRank(a.category) - catRank(b.category)).map((c) => h('tr', {},
      h('td', {}, h('code', { text: c.name })), h('td', { text: c.domain + (c.thirdParty ? ' (3rd)' : '') }),
      h('td', {}, h('span', { class: 'tag ' + (['analytics', 'marketing', 'session-replay', 'social'].includes(c.category) ? 'bad' : c.category === 'necessary' ? 'good' : 'warn'), text: c.category })),
      h('td', { text: c.lifetimeDays == null ? M('session', 'session') : c.lifetimeDays + ' ' + M('days', 'd') })))));

  // Network
  const pn = $('p-network'); pn.replaceChildren();
  if (!r.thirdParties.length) pn.append(h('div', { class: 'empty', text: M('noRequests', 'No third-party requests.') }));
  else pn.append(h('table', {}, h('tr', {}, [M('thHost', 'Host'), M('thService', 'Service'), M('thReq', 'Req.'), M('thTransfer', 'Transfer')].map((x) => h('th', { text: x }))),
    r.thirdParties.map((t) => h('tr', {}, h('td', {}, h('code', { text: t.host })), h('td', { text: t.tracker || '–' }), h('td', { text: t.count }), h('td', {}, transferTag(t.transfer))))));

  // Passed
  const pp = $('p-passed'); pp.replaceChildren();
  pp.append(r.passed.length ? h('ul', { class: 'passed' }, r.passed.map((p) => h('li', { text: p }))) : h('div', { class: 'empty', text: M('noPassed', 'No passed checks yet.') }));
}

function catRank(c) { return ['marketing', 'session-replay', 'analytics', 'social', 'unknown', 'functional', 'necessary'].indexOf(c); }
function transferTag(t) {
  const map = { eea: ['EU/EEA', 'good'], adequate: ['adequate', 'good'], conditional: ['US (DPF?)', 'warn'], 'third-country': ['3rd country', 'bad'], unknown: ['unknown', ''] };
  const [label, cls] = map[t] || map.unknown;
  return h('span', { class: 'tag ' + cls, text: label });
}

/* ------------------------------ export ------------------------------ */

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function fileBase() {
  let host = 'site'; try { host = new URL(lastReport.url).hostname; } catch (e) { /* ignore */ }
  return 'gdpr-report-' + host + '-' + lastReport.scannedAt.slice(0, 10);
}

/* ------------------------------ wiring ------------------------------ */

document.addEventListener('DOMContentLoaded', async () => {
  localize();
  if (new URLSearchParams(location.search).get('tabId')) { document.body.classList.add('full'); $('openTab').hidden = true; }
  $('openTab').addEventListener('click', async () => {
    const tab = await getTab();
    if (tab && isScannable(tab.url)) chrome.tabs.create({ url: chrome.runtime.getURL('popup/popup.html?tabId=' + tab.id) });
  });
  try { const { region } = await chrome.storage.local.get('region'); if (region) $('region').value = region; } catch (e) { /* ignore */ }
  $('region').addEventListener('change', () => { chrome.storage.local.set({ region: $('region').value }); if (lastReport) runScan().catch(fail); });

  $('scan').addEventListener('click', () => runScan().catch(fail));
  let armed = false;
  $('fresh').addEventListener('click', () => {
    if (!armed) {
      armed = true; $('fresh').textContent = M('freshConfirm', 'Confirm (logs you out)'); $('fresh').classList.add('confirm');
      setTimeout(() => { armed = false; $('fresh').textContent = M('freshScan', 'Fresh scan'); $('fresh').classList.remove('confirm'); }, 4000);
      return;
    }
    armed = false; $('fresh').textContent = M('freshScan', 'Fresh scan'); $('fresh').classList.remove('confirm');
    freshScan().catch(fail);
  });

  const selectTab = (b) => {
    document.querySelectorAll('.tabs button').forEach((x) => { const on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
    document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== 'p-' + b.dataset.tab; });
  };
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) selectTab(b); });
  $('tabs').addEventListener('keydown', (e) => {
    const items = [...document.querySelectorAll('.tabs button')]; const i = items.indexOf(document.activeElement); if (i < 0) return;
    let n = -1;
    if (e.key === 'ArrowRight') n = (i + 1) % items.length; else if (e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = items.length - 1; else return;
    e.preventDefault(); selectTab(items[n]); items[n].focus();
  });

  const setMenu = (open) => {
    $('exportMenu').hidden = !open; $('exportBtn').setAttribute('aria-expanded', String(open));
    if (open) $('exportMenu').querySelector('button').focus();
  };
  $('exportBtn').addEventListener('click', () => setMenu($('exportMenu').hidden));
  $('exportMenu').addEventListener('keydown', (e) => {
    const items = [...$('exportMenu').querySelectorAll('button')]; const i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); setMenu(false); $('exportBtn').focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  document.addEventListener('click', (e) => { if (!$('exportMenu').hidden && !e.target.closest('.menu')) setMenu(false); });
  $('exportMenu').addEventListener('click', async (e) => {
    const t = e.target.dataset.export; if (!t || !lastReport) return;
    $('exportMenu').hidden = true; $('exportBtn').setAttribute('aria-expanded', 'false'); $('exportBtn').focus();
    if (t === 'md') download(fileBase() + '.md', G.pageReportMarkdown(lastReport), 'text/markdown');
    else if (t === 'json') download(fileBase() + '.json', JSON.stringify(lastReport, null, 2), 'application/json');
    else if (t === 'copy') { await navigator.clipboard.writeText(G.pageReportMarkdown(lastReport)); showStatus(M('copied', 'Markdown copied to clipboard.')); }
  });

  // auto-scan on open
  const tab = await getTab();
  if (isScannable(tab && tab.url)) runScan().catch(fail);
});

function fail(e) {
  console.error(e);
  const m = String(e && e.message || e);
  let msg = M('scanFailed', 'Scan failed: ') + m;
  if (/Cannot access|cannot be scripted|extensions gallery|chrome:\/\//i.test(m)) msg = M('errBlocked', 'Chrome does not let extensions read this page.');
  else if (/No tab with id|Invalid tab/i.test(m)) msg = M('errClosed', 'That tab was closed.');
  else if (/Frame with ID 0 was removed|navigat/i.test(m)) msg = M('errChanged', 'The page changed while scanning.');
  else if (/file:/.test(m)) msg = M('errFile', 'Enable file URL access for this extension.');
  showStatus(msg, true);
}
