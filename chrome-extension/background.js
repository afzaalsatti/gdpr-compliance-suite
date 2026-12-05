/* Service worker: records network requests per tab and keeps a tracker badge up to date. */
importScripts('lib/gdpr-core.js');
const G = self.GDPRCore;

const MAX_PER_TAB = 2000;
const tabs = new Map(); // tabId -> { url, start, requests: [] , trackers: Set }
let persistTimer = null;
let restored = false;

async function restore() {
  if (restored) return;
  restored = true;
  try {
    const all = await chrome.storage.session.get(null);
    for (const [k, v] of Object.entries(all)) {
      if (!k.startsWith('tab:')) continue;
      tabs.set(+k.slice(4), { url: v.url, start: v.start, requests: v.requests || [], trackers: new Set(v.trackers || []) });
    }
  } catch (e) { /* storage.session unavailable */ }
}
// session storage: only extension pages may read it, never content scripts in web pages
try { chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }); } catch (e) { /* older Chrome: already the default */ }
const ready = restore();

function persist() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    const obj = {};
    for (const [id, t] of tabs) obj['tab:' + id] = { url: t.url, start: t.start, requests: t.requests, trackers: [...t.trackers] };
    chrome.storage.session.set(obj).catch(() => {});
  }, 400);
}

function resetTab(tabId, url, ts) {
  const start = ts || Date.now();
  const prev = tabs.get(tabId);
  // events can arrive out of order: keep sub-requests that belong to the new navigation
  const keep = prev ? prev.requests.filter((r) => r.ts >= start) : [];
  const t = { url, start, requests: keep.map((r) => Object.assign(r, { time: Math.round(r.ts - start) })), trackers: new Set() };
  tabs.set(tabId, t);
  keep.forEach((r) => noteTracker(tabId, t, r.url));
  setBadge(tabId, t.trackers.size);
}

function noteTracker(tabId, t, url) {
  const tr = G.lookupTracker(url);
  if (!tr || tr.lowRisk || !['analytics', 'marketing', 'session-replay', 'ab-testing', 'social', 'tag-manager'].includes(tr.category)) return;
  let pageHost = ''; try { pageHost = new URL(t.url).hostname; } catch (e) { /* ignore */ }
  if (G.registrableDomain(new URL(url).hostname) !== G.registrableDomain(pageHost) && !t.trackers.has(tr.id)) {
    t.trackers.add(tr.id);
    setBadge(tabId, t.trackers.size);
  }
}

function setBadge(tabId, n) {
  chrome.action.setBadgeText({ tabId, text: n ? String(n) : '' }).catch(() => {});
  chrome.action.setBadgeBackgroundColor({ tabId, color: n >= 3 ? '#b3261e' : n ? '#86560a' : '#2d6a3e' }).catch(() => {});
}

chrome.webRequest.onBeforeRequest.addListener(
  (d) => {
    if (d.tabId < 0) return;
    ready.then(() => {
      if (d.type === 'main_frame') { resetTab(d.tabId, d.url, d.timeStamp); persist(); return; }
      let t = tabs.get(d.tabId);
      if (!t) { t = { url: d.initiator || '', start: d.timeStamp, requests: [], trackers: new Set() }; tabs.set(d.tabId, t); }
      if (t.requests.length >= MAX_PER_TAB) return;
      t.requests.push({ url: d.url.split('#')[0].slice(0, 300), type: d.type, ts: d.timeStamp, time: Math.round(d.timeStamp - t.start), initiator: d.initiator || '' });
      noteTracker(d.tabId, t, d.url);
      persist();
    });
  },
  { urls: ['<all_urls>'] }
);

chrome.tabs.onRemoved.addListener((tabId) => {
  tabs.delete(tabId);
  chrome.storage.session.remove('tab:' + tabId).catch(() => {});
});

// Only our own extension pages (the popup, also when opened in a tab) may ask for the request log. Content scripts run inside
// web pages and are never trusted; external extensions and websites cannot reach this listener.
const OWN_PAGE = chrome.runtime.getURL('');
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || !String(sender.url || '').startsWith(OWN_PAGE) || !msg || !Number.isInteger(msg.tabId) || msg.tabId < 0) {
    sendResponse({ error: 'not allowed' });
    return false;
  }
  ready.then(() => {
    if (msg.type === 'getRequests') {
      const t = tabs.get(msg.tabId);
      sendResponse(t ? { url: t.url, start: t.start, requests: t.requests, trackers: [...t.trackers] } : { requests: [] });
    } else if (msg.type === 'clearRequests') {
      resetTab(msg.tabId, typeof msg.url === 'string' ? msg.url.slice(0, 2000) : '');
      persist();
      sendResponse({ ok: true });
    } else sendResponse({ error: 'unknown message' });
  });
  return true; // async
});
