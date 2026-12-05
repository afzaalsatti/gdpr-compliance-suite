'use strict';
{
const G = GDPRCore;
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('gdprcheck:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('gdprcheck:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const LANG = document.documentElement.lang === 'de' ? 'de' : 'en';
const DE = {"Copied": "Kopiert", "Select and copy manually": "Bitte manuell markieren und kopieren", "Export ": "Exportieren: ", "EU/EEA": "EU/EWR", "Adequate country": "Angemessenes Land", "USA, needs DPF": "USA, DPF nötig", "Unsafe country": "Unsicheres Drittland", "Unknown": "Unbekannt", "How to fix: ": "So beheben: ", "No findings": "Keine Befunde", "The automated checks found no problems. Still review your privacy policy and processors by hand.": "Die automatischen Prüfungen haben keine Probleme gefunden. Datenschutzerklärung und Auftragsverarbeiter bitte trotzdem von Hand prüfen.", "No serious problems. ": "Keine schweren Probleme. ", "Only notes to review.": "Nur Hinweise zum Prüfen.", " worth fixing.": " sollten behoben werden.", " to fix first": " zuerst beheben", ", plus ": ", dazu ", ". Open each one below for the fix.": ". Öffnen Sie jeden Punkt unten für die Lösung.", "Sample result for a demo shop. Scan your own site above.": "Beispielergebnis für einen Demo-Shop. Prüfen Sie oben Ihre eigene Website.", "Hide sample": "Beispiel ausblenden", "Copy report": "Bericht kopieren", "Write privacy policy": "Datenschutzerklärung erstellen", "Problems": "Probleme", "Services": "Dienste", "Cookies": "Cookies", "Other servers": "Fremde Server", "Passed": "Bestanden", "No problems found by the automated checks.": "Die automatischen Prüfungen haben keine Probleme gefunden.", "Service": "Dienst", "Type": "Art", "Company": "Anbieter", "Data goes to": "Daten gehen nach", "Name": "Name", "Domain": "Domain", "Lifetime": "Laufzeit", "Server": "Server", "No known third-party services found.": "Keine bekannten Drittanbieter gefunden.", "No cookies seen. Server scans only see cookies from the first response; the Chrome extension sees all of them.": "Keine Cookies gesehen. Server-Scans sehen nur Cookies der ersten Antwort; die Chrome-Erweiterung sieht alle.", "Session": "Sitzung", " days": " Tage", "The page loads nothing from other servers.": "Die Seite lädt nichts von fremden Servern.", "No checks passed yet.": "Noch keine Prüfung bestanden.", "Reads the page as first delivered. Scripts added later by JavaScript need the Chrome extension.": "Liest die Seite so, wie sie zuerst ausgeliefert wird. Später per JavaScript geladene Skripte erkennt die Chrome-Erweiterung.", "Address scanning needs the bundled server (npm start). Here, paste the page source instead, or use the Chrome extension.": "Die Adressprüfung braucht den mitgelieferten Server (npm start). Fügen Sie hier stattdessen den Quelltext ein oder nutzen Sie die Chrome-Erweiterung.", "Scan an address instead": "Stattdessen Adresse prüfen", "Paste page source instead": "Stattdessen Quelltext einfügen", "Enter a website address, for example example.com.": "Geben Sie eine Website-Adresse ein, zum Beispiel example.com.", "Scanning…": "Prüfe…", "Scan website": "Website prüfen", "Paste the page source first.": "Fügen Sie zuerst den Quelltext ein.", "That does not look like HTML. Copy the page source (Ctrl+U), not the visible text.": "Das sieht nicht nach HTML aus. Kopieren Sie den Quelltext (Strg+U), nicht den sichtbaren Text.", "Checked the pasted source. Scripts that load later and real cookies need the Chrome extension.": "Quelltext geprüft. Später geladene Skripte und echte Cookies erkennt die Chrome-Erweiterung.", "Sample result for the example on the left. Replace it with your own code.": "Beispielergebnis für den Code links. Ersetzen Sie ihn durch Ihren eigenen.", "No findings at this level. Lower the \"Show\" filter to see hints.": "Keine Befunde auf dieser Stufe. Senken Sie den Filter „Anzeigen“, um Hinweise zu sehen.", "Paste some code, or add files or a folder.": "Fügen Sie Code ein oder wählen Sie Dateien oder einen Ordner.", "No files selected.": "Keine Dateien ausgewählt.", "Not started, ": "Noch nicht begonnen, ", " questions": " Fragen", " % in place, ": " % umgesetzt, ", " answered": " beantwortet", "Yes": "Ja", "Partly": "Teilweise", "No": "Nein", "N/A": "Entfällt", "Click again to clear all": "Zum Löschen erneut klicken", "Clear answers": "Antworten löschen", "Start the clock when you learn about the breach.": "Starten Sie die Uhr, sobald Sie von der Datenpanne erfahren.", "That time is in the future. Enter when you actually learned about the breach.": "Dieser Zeitpunkt liegt in der Zukunft. Geben Sie ein, wann Sie tatsächlich davon erfahren haben.", "The deadline passed on ": "Die Frist endete am ", ". Notify now and explain the delay (Art. 33(1)).": ". Melden Sie jetzt und begründen Sie die Verzögerung (Art. 33 Abs. 1).", "Notify by ": "Melden bis ", "Click again to reset": "Zum Zurücksetzen erneut klicken", "Reset": "Zurücksetzen", "Fix these first": "Zuerst beheben", "Start with the most serious problems. Each button opens the right tool.": "Beginnen Sie mit den schwersten Problemen. Jeder Button öffnet das passende Werkzeug.", "Create a compliant cookie banner": "Zulässigen Cookie-Banner erstellen", "Write the privacy policy from this scan": "Datenschutzerklärung aus dieser Prüfung erstellen", "Create an Impressum": "Impressum erstellen", "Find the cause in your code": "Ursache im Code finden", "Check again": "Erneut prüfen", "Scripts that load later and real cookies only show up in the browser. The Chrome extension checks them too, including what fires before consent.": "Nachgeladene Skripte und echte Cookies zeigen sich nur im Browser. Die Chrome-Erweiterung prüft auch sie, inklusive allem, was vor der Einwilligung feuert.", "Add to Chrome": "Zu Chrome hinzufügen", "See the Chrome extension": "Zur Chrome-Erweiterung", "Open the site in a new tab": "Website in neuem Tab öffnen", "Open the website you want to check.": "Öffnen Sie die Website, die Sie prüfen möchten.", "Press Ctrl+U (Mac: Cmd+Option+U) to show the source, then Ctrl+A and Ctrl+C to copy it.": "Drücken Sie Strg+U (Mac: Cmd+Alt+U) für den Quelltext, dann Strg+A und Strg+C zum Kopieren.", "Paste it below and press Check page source.": "Fügen Sie ihn unten ein und klicken Sie auf „Quelltext prüfen“.", "Three quick steps, about 30 seconds:": "Drei kurze Schritte, etwa 30 Sekunden:", "On this site, address checks work by pasting the page source. Enter an address for step-by-step help.": "Auf dieser Seite funktioniert die Prüfung per eingefügtem Quelltext. Geben Sie eine Adresse ein, um Schritt-für-Schritt-Hilfe zu erhalten.", "Could not scan ": "Prüfung nicht möglich: ", " Check the address, or paste the page source instead.": " Prüfen Sie die Adresse oder fügen Sie stattdessen den Quelltext ein.", "Loading ": "Lade ", "Copied to clipboard": "In die Zwischenablage kopiert", "Downloaded ": "Heruntergeladen: ", "Copy failed. Select the text and copy it manually.": "Kopieren fehlgeschlagen. Bitte Text markieren und manuell kopieren.", "All": "Alle", "Expand all": "Alle aufklappen", "Collapse all": "Alle zuklappen", "Print or save as PDF": "Drucken oder als PDF", "Colour theme: system": "Farbschema: System", "Colour theme: light": "Farbschema: Hell", "Colour theme: dark": "Farbschema: Dunkel", "Filter by severity": "Nach Schwere filtern", "Scanning ": "Prüfe ", "Recent checks": "Letzte Prüfungen", "Clear history": "Verlauf löschen", "History cleared": "Verlauf gelöscht", "See an example report": "Beispielbericht ansehen", "Stored only in this browser.": "Nur in diesem Browser gespeichert.", "Export": "Exportieren", "Copy report as text": "Bericht als Text kopieren", "Download Markdown": "Markdown herunterladen", "Download JSON": "JSON herunterladen", "How is the score calculated?": "Wie wird die Note berechnet?", "The score starts at 100. Each critical problem costs 25 points, high 12, medium 6, low 2; notes cost nothing. Grades: A from 90, B from 75, C from 60, D from 40, F below. Any critical problem limits the grade to D or F.": "Die Punktzahl startet bei 100. Jedes kritische Problem kostet 25 Punkte, hoch 12, mittel 6, niedrig 2; Hinweise nichts. Noten: A ab 90, B ab 75, C ab 60, D ab 40, darunter F. Ein kritisches Problem begrenzt die Note auf D oder F.", "Show only open questions": "Nur offene Fragen zeigen", "Preview": "Vorschau", "Text": "Text", "HTML": "HTML", "Copied with formatting": "Mit Formatierung kopiert", "Output format": "Ausgabeformat", "err.NOT_FOUND": "Diese Adresse gibt es nicht. Prüfen Sie die Schreibweise.", "err.UNREACHABLE": "Der Server antwortet nicht. Ist die Website online?", "err.TIMEOUT": "Die Website hat zu lange gebraucht (über 15 Sekunden). Versuchen Sie es später erneut.", "err.TLS": "Das HTTPS-Zertifikat der Website ist ungültig. Das ist selbst ein Sicherheitsproblem.", "err.TOO_LARGE": "Die Seite ist größer als 3 MB. Fügen Sie stattdessen den Quelltext ein.", "err.NOT_HTML": "Unter dieser Adresse liegt keine Webseite, sondern eine Datei.", "err.PRIVATE": "Interne und lokale Adressen können online nicht geprüft werden.", "err.REDIRECTS": "Die Adresse leitet zu oft weiter. Geben Sie die endgültige Adresse ein.", "err.INVALID": "Das ist keine gültige Website-Adresse.", "err.RATE_LIMIT": "Zu viele Prüfungen in kurzer Zeit. Bitte eine Minute warten.", "err.UNKNOWN": "Die Prüfung ist fehlgeschlagen.", "err.OFFLINE": "Keine Verbindung zum Prüfdienst. Sind Sie online?", "Paste the page source instead": "Stattdessen Quelltext einfügen", "Replay: what loads before consent": "Wiedergabe: was vor der Einwilligung lädt", "We use cookies to improve your experience.": "Wir verwenden Cookies, um Ihr Erlebnis zu verbessern.", "Accept": "Akzeptieren", "Settings": "Einstellungen", "not clicked": "nicht geklickt", "requests": "Anfragen", "companies": "Firmen", "clicks on Accept": "Klicks auf Akzeptieren", "Check what yours does": "Ihre Website prüfen", "Replay": "Nochmal abspielen", "Open an example report": "Beispielbericht öffnen", "Fonts": "Schriften", "Tag manager": "Tag-Manager", "Ad tracking": "Werbe-Tracking", "Video embed": "Video-Einbindung", "In this replay: 5 requests to Google, Meta and Hotjar before anyone clicked Accept. Grade F.": "In dieser Wiedergabe: 5 Anfragen an Google, Meta und Hotjar, bevor jemand auf Akzeptieren geklickt hat. Note F.", "US": "USA", "Our demo shop, replayed. Everything here loads while the cookie banner is still unanswered.": "Unser Demo-Shop in der Wiedergabe. Alles hier lädt, während der Cookie-Banner noch unbeantwortet ist.", "EU": "EU", "Records clicks and scrolling": "Zeichnet Klicks und Scrollen auf", "Add your name for client reports…": "Eigenen Namen für Kundenberichte eintragen …", "Prepared by": "Erstellt von", "Prepared for": "Erstellt für", "Shown on printed reports and in exports. No branding of ours is added. Stored only in this browser.": "Erscheint auf gedruckten Berichten und in Exporten. Wir fügen kein eigenes Branding hinzu. Nur in diesem Browser gespeichert.", "Privacy policy": "Datenschutzerklärung", "Cookie policy": "Cookie-Richtlinie", "Records of processing (Art. 30)": "Verarbeitungsverzeichnis (Art. 30)", "Processing agreement (Art. 28)": "AV-Vertrag (Art. 28)", "Weekly monitoring": "Wöchentliche Überwachung", "Create documents": "Dokumente erstellen", "Pages": "Seiten", "Page": "Seite", "Grade": "Note", "Checking pages…": "Prüfe Seiten …", "Checking up to {n} pages of {url}. This takes up to half a minute.": "Prüfe bis zu {n} Seiten von {url}. Das dauert bis zu einer halben Minute.", "Built from your last check of ": "Erstellt aus Ihrer letzten Prüfung von ", "No check yet: showing the demo shop. Check your website first.": "Noch keine Prüfung: Hier steht der Demo-Shop. Prüfen Sie zuerst Ihre Website.", "Fill in from the last check": "Aus der letzten Prüfung übernehmen"};
const EN = {
  'err.NOT_FOUND': 'That address does not exist. Check the spelling.', 'err.UNREACHABLE': 'The server is not answering. Is the site online?',
  'err.TIMEOUT': 'The site took too long to answer (over 15 seconds). Try again later.', 'err.TLS': 'The site\'s HTTPS certificate is not valid. That is a security problem in itself.',
  'err.TOO_LARGE': 'The page is larger than 3 MB. Paste the page source instead.', 'err.NOT_HTML': 'This address points to a file, not a web page.',
  'err.PRIVATE': 'Internal and local addresses cannot be checked online.', 'err.REDIRECTS': 'The address redirects too many times. Enter the final address.',
  'err.INVALID': 'That is not a valid website address.', 'err.RATE_LIMIT': 'Too many checks in a short time. Wait a minute.',
  'err.UNKNOWN': 'The check failed.', 'err.OFFLINE': 'Cannot reach the scan service. Are you online?'
};
const tr = (x) => (LANG === 'de' && DE[x]) || EN[x] || x;
const ROOT = document.documentElement.dataset.root || '';
const DEFAULT_VIEW = document.documentElement.dataset.view || 'scan';
const framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
let lastRealReport = null;
let region = store.get('region', document.documentElement.lang === 'de' ? 'DE' : 'EU');

/* ------------------------------ helpers ------------------------------ */
// Untrusted data (scanned pages, uploaded code) only ever goes through textContent.
const SAFE_URL = /^(?:https?:\/\/|mailto:|#|\.{0,2}\/(?!\/)|[\w-]+(?:[/?#.]|$))/i;
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if ((k === 'href' || k === 'src' || k === 'action') && !SAFE_URL.test(String(v).trim())) continue; // data from scanned sites: no javascript:, data: etc.
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
}
function setStatus(id, msg, err) { const s = $(id); s.textContent = msg || ''; s.className = 'status' + (err ? ' error' : ''); }
async function copyText(text, btn) {
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch (e) {
    const t = h('textarea'); t.value = text; document.body.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } t.remove();
  }
  toast(ok ? tr('Copied to clipboard') : tr('Copy failed. Select the text and copy it manually.'));
  void btn;
  return ok;
}
function exportText(name, content, type) {
  if (framed) {
    $('exportName').textContent = name; $('exportTitle').textContent = tr('Export ') + name; $('exportText').value = content;
    lastFocus = document.activeElement;
    $('exportDialog').showModal(); return;
  }
  toast(tr('Downloaded ') + name);
  const url = URL.createObjectURL(new Blob([content], { type: type || 'text/plain' }));
  const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
$('exportCopy').addEventListener('click', (e) => copyText($('exportText').value, e.target));
let lastFocus = null;
$('exportDialog').addEventListener('close', () => { if (lastFocus && lastFocus.isConnected) lastFocus.focus(); });

/* ---------------------------- a11y helpers ---------------------------- */
function toast(msg) {
  const box = $('toasts'); if (!box) return;
  const t = h('div', { class: 'toast', text: msg }); box.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250); }, 2600);
}
function announce(msg) {
  const a = $('announce'); if (!a) return;
  a.textContent = ''; setTimeout(() => { a.textContent = msg; }, 60);
}
// roving tabindex + arrow keys for every tablist and radiogroup (WAI-ARIA APG)
const ROLE_SEL = ':scope > [role=tab], :scope > [role=radio]';
function syncRoving(group) {
  const items = [...group.querySelectorAll(ROLE_SEL)]; if (!items.length) return;
  const sel = items.find((i) => i.getAttribute('aria-selected') === 'true' || i.getAttribute('aria-checked') === 'true') || items[0];
  items.forEach((i) => { i.tabIndex = i === sel ? 0 : -1; });
}
document.addEventListener('keydown', (e) => {
  const it = e.target.closest && e.target.closest('[role=tab], [role=radio]'); if (!it) return;
  const items = [...it.parentElement.querySelectorAll(ROLE_SEL)];
  const i = items.indexOf(it); let n = -1;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % items.length;
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + items.length) % items.length;
  else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = items.length - 1; else return;
  e.preventDefault(); items[n].click(); const target = document.getElementById(items[n].id) || items[n]; (target.isConnected ? target : items[n]).focus();
});
new MutationObserver((muts) => {
  const groups = new Set();
  muts.forEach((m) => {
    const g = m.target.closest && m.target.closest('[role=tablist], [role=radiogroup]'); if (g) groups.add(g);
    if (m.type === 'childList') m.addedNodes.forEach((n) => { if (n.querySelectorAll) { if (n.matches('[role=tablist], [role=radiogroup]')) groups.add(n); n.querySelectorAll('[role=tablist], [role=radiogroup]').forEach((x) => groups.add(x)); } });
  });
  groups.forEach(syncRoving);
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'aria-checked'] });
document.querySelectorAll('[role=tablist], [role=radiogroup]').forEach(syncRoving);

/* theme: system → light → dark */
const THEMES = ['system', 'light', 'dark'];
function applyTheme(t) {
  if (t === 'system') { if (document.documentElement.dataset.themeUser) delete document.documentElement.dataset.theme; }
  else document.documentElement.dataset.theme = t;
  document.documentElement.dataset.themeUser = t;
  const b = $('themeBtn'); if (b) { const l = tr('Colour theme: ' + t); b.setAttribute('aria-label', l); b.title = l; b.dataset.label = l; }
}
if ($('themeBtn')) {
  const saved = store.get('theme', 'system'); if (saved !== 'system') applyTheme(saved); else { const b = $('themeBtn'); b.setAttribute('aria-label', tr('Colour theme: system')); b.dataset.label = tr('Colour theme: system'); }
  $('themeBtn').addEventListener('click', () => { const cur = store.get('theme', 'system'); const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length]; store.set('theme', next); applyTheme(next); toast(tr('Colour theme: ' + next)); });
}
/* header shadow on scroll */
const bandTop = document.querySelector('.band-top');
/* phone menu: a disclosure that names the current tool */
if ($('menuBtn') && bandTop) {
  const btn = $('menuBtn');
  const setOpen = (open, focusBtn) => { bandTop.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); if (!open && focusBtn) btn.focus(); };
  btn.addEventListener('click', () => { const open = !bandTop.classList.contains('open'); setOpen(open); if (open) { const a = document.querySelector('#nav a.on') || document.querySelector('#nav a'); if (a) a.focus(); } });
  document.querySelectorAll('#nav a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bandTop.classList.contains('open')) setOpen(false, true); });
  document.addEventListener('click', (e) => { if (bandTop.classList.contains('open') && !bandTop.contains(e.target)) setOpen(false); });
  matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}
addEventListener('scroll', () => { if (bandTop) bandTop.classList.toggle('scrolled', scrollY > 4); }, { passive: true });
/* keyboard shortcuts: "/" focuses the scan box, Ctrl/Cmd+Enter submits text areas */
document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && $('scanbox')) {
    e.preventDefault();
    if ($('v-scan').hidden) { history.pushState(null, '', location.pathname); route(); }
    $('scanbox').scrollIntoView({ block: 'center' }); focusScan();
  }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    if (e.target.id === 'htmlInput') { e.preventDefault(); $('htmlForm').requestSubmit(); }
    if (e.target.id === 'codeInput') { e.preventDefault(); $('codeScan').click(); }
  }
});
/* print: open findings so the PDF shows the fixes */
let openedForPrint = [];
addEventListener('beforeprint', () => { openedForPrint = [...document.querySelectorAll('#scanResult details:not([open])')]; openedForPrint.forEach((d) => { d.open = true; }); });
addEventListener('afterprint', () => { openedForPrint.forEach((d) => { d.open = false; }); openedForPrint = []; });
const eur = (n) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const PLURAL_DE = { 'serious problem': ['schweres Problem', 'schwere Probleme'], 'smaller one': ['kleineres', 'kleinere'], 'smaller issue': ['kleineres Problem', 'kleinere Probleme'], file: ['Datei', 'Dateien'] };
const plural = (n, one, many) => { const d = LANG === 'de' && PLURAL_DE[one]; return n + ' ' + (d ? d[n === 1 ? 0 : 1] : (n === 1 ? one : many)); };
const today = () => new Date().toLocaleDateString(LANG === 'de' ? 'de-DE' : 'en-GB', LANG === 'de' ? undefined : { day: 'numeric', month: 'short', year: 'numeric' });

/* ------------------------------ router ------------------------------ */
const VIEWS = ['scan', 'code', 'assess', 'generate', 'breach', 'fines'];
function route() {
  const hv = (location.hash || '').slice(1);
  const isView = VIEWS.includes(hv);
  const v = isView ? hv : (VIEWS.includes(DEFAULT_VIEW) ? DEFAULT_VIEW : 'scan');
  document.querySelectorAll('.view').forEach((s) => { s.hidden = s.id !== 'v-' + v; });
  document.querySelectorAll('#nav a').forEach((a) => { const on = a.getAttribute('href') === '#' + v; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const active = document.querySelector('#nav a.on'); if (active && $('menuCurrent')) $('menuCurrent').textContent = active.textContent;
  if (isView) window.scrollTo(0, 0);
  else if (hv) { const el = document.getElementById(hv); if (el) { el.scrollIntoView(); if (hv === 'scanbox') focusScan(); } }
}
function focusScan() {
  const input = $('htmlForm') && !$('htmlForm').hidden ? $('htmlInput') : $('urlInput');
  if (input) input.focus({ preventScroll: true });
}
const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="#scanbox"]');
  if (!a || !$('scanbox')) return;
  e.preventDefault();
  if (!$('v-scan').hidden || DEFAULT_VIEW === 'scan') { if (location.hash && VIEWS.includes(location.hash.slice(1))) history.pushState(null, '', location.pathname); route(); }
  $('scanbox').scrollIntoView({ behavior: smooth(), block: 'center' }); focusScan();
});
window.addEventListener('hashchange', route);

/* ------------------------------ stamp ------------------------------ */
let stampN = 0;
function stamp(grade, score, label) {
  grade = /^[A-F]$/.test(grade) ? grade : '?'; score = Math.max(0, Math.min(100, Math.round(+score) || 0));
  const id = 'st' + (++stampN);
  const ink = { A: 'var(--ok)', B: 'var(--ok)', C: 'var(--med)', D: 'var(--high)', F: 'var(--high)' }[grade] || 'var(--info)';
  const ring = ('GDPR CHECK · ' + label + ' · SCORE ' + score + '/100 · ').toUpperCase();
  const wrap = h('div', { class: 'stamp', style: 'color:' + ink, role: 'img', 'aria-label': 'Grade ' + grade + ', score ' + score + ' of 100' });
  wrap.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <filter id="${id}f"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="${stampN}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.45" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
      <path id="${id}p" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"/>
    </defs>
    <g filter="url(#${id}f)" fill="currentColor" stroke="currentColor">
      <circle cx="100" cy="100" r="94" fill="none" stroke-width="5"/>
      <circle cx="100" cy="100" r="60" fill="none" stroke-width="2.5"/>
      <text font-family="Archivo, sans-serif" font-weight="800" font-size="13.2" letter-spacing="1.4" stroke="none"><textPath href="#${id}p" textLength="458">${ring.replace(/[<&>]/g, '')}</textPath></text>
      <text x="100" y="124" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="72" stroke="none">${grade}</text>
    </g></svg>`;
  return wrap;
}

/* ---------------------------- report view ---------------------------- */
function transferTag(t) {
  const map = { eea: [tr('EU/EEA'), 'good'], adequate: [tr('Adequate country'), 'good'], conditional: [tr('USA, needs DPF'), 'warn'], 'third-country': [tr('Unsafe country'), 'bad'], unknown: [tr('Unknown'), ''] };
  const [label, cls] = map[t] || map.unknown;
  return h('span', { class: 'tag ' + cls, text: label });
}
function table(headers, rows) {
  return h('div', { class: 'scroll' }, h('table', { class: 'stack' },
    h('thead', {}, h('tr', {}, headers.map((x) => h('th', { scope: 'col', text: x })))),
    h('tbody', {}, rows.map((cells) => h('tr', {}, cells.map((c, i) => h('td', { 'data-l': headers[i] }, c)))))));
}
function findingEl(f, sub, r) {
  return h('details', { class: 'finding', 'data-sev': f.severity },
    h('summary', {}, h('span', { class: 'sev ' + f.severity, text: LANG === 'de' ? { critical: 'Kritisch', high: 'Hoch', medium: 'Mittel', low: 'Niedrig', info: 'Hinweis' }[f.severity] : f.severity[0].toUpperCase() + f.severity.slice(1) }), h('span', { class: 'ttl' }, f.title || f.message, sub ? h('small', { text: sub }) : null)),
    h('div', { class: 'fbody' },
      f.description && f.description !== f.title ? h('p', { text: f.description }) : null,
      h('p', { class: 'fix' }, h('b', { text: tr('How to fix: ') }), f.recommendation),
      f.references && f.references.length ? h('p', { class: 'refs', text: f.references.join('; ') }) : null,
      f.evidence && f.evidence.length ? h('div', { class: 'evidence' }, f.evidence.map((e) => h('div', { text: e }))) : null,
      r ? h('div', { class: 'row tight fixrow' }, fixButton(f, r)) : null));
}
function severityStrip(summary, total) {
  const sevs = G.SEVERITIES.filter((s) => summary[s]);
  return [
    h('div', { class: 'strip', 'aria-hidden': 'true' }, total ? sevs.map((s) => h('span', { class: 'bg-' + s, style: 'width:' + (summary[s] / total * 100) + '%' })) : h('span', { class: 'bg-ok', style: 'width:100%' })),
    h('div', { class: 'legend' }, total ? sevs.map((s) => h('span', {}, h('i', { class: 'dot bg-' + s }), h('b', { text: summary[s] }), ' ' + (LANG === 'de' ? { critical: 'kritisch', high: 'hoch', medium: 'mittel', low: 'niedrig', info: 'Hinweis' }[s] : s))) : h('span', { text: tr('No findings') }))
  ];
}
function headlineFor(r) {
  const serious = r.summary.critical + r.summary.high;
  const rest = r.summary.medium + r.summary.low;
  if (!r.findings.length) return tr('The automated checks found no problems. Still review your privacy policy and processors by hand.');
  if (!serious) return tr('No serious problems. ') + (rest ? plural(rest, 'smaller issue', 'smaller issues') + tr(' worth fixing.') : tr('Only notes to review.'));
  return plural(serious, 'serious problem', 'serious problems') + tr(' to fix first') + (rest ? tr(', plus ') + plural(rest, 'smaller one', 'smaller ones') : '') + tr('. Open each one below for the fix.');
}
let tabSet = 0;
function tabs(defs) {
  defs = defs.filter(Boolean);
  const set = ++tabSet;
  const nav = h('div', { class: 'subnav', role: 'tablist', 'aria-label': tr('Problems') });
  const panels = h('div');
  defs.forEach((d, i) => {
    const btn = h('button', { type: 'button', role: 'tab', id: 'rt' + set + '-' + i, 'aria-controls': 'rp' + set + '-' + i, 'aria-selected': i === 0 ? 'true' : 'false' }, d.label, h('span', { class: 'n', text: d.count }));
    const panel = h('div', { role: 'tabpanel', id: 'rp' + set + '-' + i, 'aria-labelledby': 'rt' + set + '-' + i, tabindex: '0', hidden: i !== 0 || null }, d.body);
    btn.addEventListener('click', () => {
      nav.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
      [...panels.children].forEach((p) => { p.hidden = p !== panel; });
    });
    nav.append(btn); panels.append(panel);
  });
  return [nav, panels];
}

/* fix actions: each finding id leads to the tool that fixes it */
let policyReport = null;
function goGen(name) { location.hash = '#generate'; selectGen(name); }
const FIXES = [
  { ids: ['tracking-without-consent', 'tracking-before-consent', 'tracking-verify-consent', 'non-essential-cookies', 'banner-no-reject', 'storage-tracking', 'youtube-embed', 'vimeo-embed', 'google-maps', 'social-embeds', 'recaptcha', 'session-replay', 'server-sets-tracking-cookie'], label: 'Create a compliant cookie banner', go: () => goGen('banner') },
  { ids: ['no-privacy-policy', 'us-transfer', 'high-risk-transfer', 'form-no-notice'], label: 'Write the privacy policy from this scan', go: (r) => { policyReport = r; $('pUseScan').checked = true; goGen('policy'); } },
  { ids: ['no-impressum', 'outdated-odr-link'], label: 'Create an Impressum', go: () => goGen('impressum') },
  { ids: ['google-fonts', 'remote-fonts', 'prechecked-consent', 'public-cdn', 'mixed-content', 'form-insecure-action', 'password-over-http'], label: 'Find the cause in your code', go: () => { location.hash = '#code'; } }
];
const fixFor = (id) => FIXES.find((x) => x.ids.includes(id));
function fixButton(f, r, cls) {
  const fx = f.id && fixFor(f.id);
  return fx ? h('button', { type: 'button', class: 'btn small ' + (cls || ''), text: tr(fx.label), onclick: () => fx.go(r) }) : null;
}
const SEV_LABEL = (s) => (LANG === 'de' ? { critical: 'Kritisch', high: 'Hoch', medium: 'Mittel', low: 'Niedrig', info: 'Hinweis' }[s] : s[0].toUpperCase() + s.slice(1));
function findingsList(items, makeEl) {
  const list = h('div', { class: 'flist' }, items.map(makeEl));
  const counts = {}; items.forEach((f) => { counts[f.severity] = (counts[f.severity] || 0) + 1; });
  const sevs = G.SEVERITIES.filter((s) => counts[s]);
  const chips = [h('button', { type: 'button', class: 'chip', 'aria-pressed': 'true', 'data-f': 'all' }, tr('All'), h('span', { class: 'n', text: items.length }))]
    .concat(sevs.map((s) => h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', 'data-f': s }, h('i', { class: 'dot bg-' + s }), SEV_LABEL(s), h('span', { class: 'n', text: counts[s] }))));
  const filters = h('div', { class: 'filters', role: 'group', 'aria-label': tr('Filter by severity') }, chips);
  filters.addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    chips.forEach((x) => x.setAttribute('aria-pressed', x === c ? 'true' : 'false'));
    let shown = 0;
    list.querySelectorAll('.finding').forEach((d) => { const ok = c.dataset.f === 'all' || d.dataset.sev === c.dataset.f; d.hidden = !ok; if (ok) shown++; });
    announce(shown + (LANG === 'de' ? ' Befunde angezeigt' : ' findings shown'));
  });
  let expanded = false;
  const toggle = h('button', { type: 'button', class: 'btn quiet small', text: tr('Expand all'), 'aria-expanded': 'false' });
  toggle.addEventListener('click', () => {
    expanded = !expanded; list.querySelectorAll('.finding:not([hidden])').forEach((d) => { d.open = expanded; });
    toggle.textContent = tr(expanded ? 'Collapse all' : 'Expand all'); toggle.setAttribute('aria-expanded', String(expanded));
  });
  return [items.length > 3 ? h('div', { class: 'toolbar' }, filters, toggle) : null, list];
}
function print_() { try { window.print(); } catch (e) { /* blocked in some viewers */ } }
/* accessible menu button (WAI-ARIA menu pattern) */
let menuN = 0;
function exportMenu(items, label, cls) {
  items = items.filter(Boolean);
  const id = 'xm' + (++menuN);
  const btn = h('button', { type: 'button', class: cls || 'btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': id }, label || tr('Export'), h('span', { 'aria-hidden': 'true', text: ' ▾' }));
  const menu = h('div', { class: 'menu-list', role: 'menu', id, hidden: true }, items.map(([label, fn]) => h('button', { type: 'button', role: 'menuitem', tabindex: '-1', text: label, onclick: (e) => { close(true); fn(e); } })));
  const wrap = h('div', { class: 'menu' }, btn, menu);
  const entries = () => [...menu.querySelectorAll('[role=menuitem]')];
  function open() { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); entries()[0].focus(); document.addEventListener('click', outside, true); }
  function close(focusBtn) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', outside, true); if (focusBtn) btn.focus(); }
  function outside(e) { if (!wrap.contains(e.target)) close(false); }
  btn.addEventListener('click', () => (menu.hidden ? open() : close(false)));
  btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); open(); } });
  menu.addEventListener('keydown', (e) => {
    const list = entries(); const i = list.indexOf(document.activeElement);
    if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); close(e.key === 'Escape'); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); } else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
  });
  return wrap;
}

function actionPlan(r) {
  const top = r.findings.filter((f) => ['critical', 'high', 'medium'].includes(f.severity)).slice(0, 3);
  if (!top.length) return null;
  return h('section', { class: 'plan', 'aria-label': tr('Fix these first') },
    h('h3', { text: tr('Fix these first') }),
    h('p', { text: tr('Start with the most serious problems. Each button opens the right tool.') }),
    h('ol', {}, top.map((f, i) => h('li', {}, h('span', { class: 'ptitle', text: f.title }), h('div', { class: 'row tight' }, fixButton(f, r, i === 0 ? 'primary' : ''))))));
}
// storage limitation: keep at most 20 sites and nothing older than 90 days
function pruneHistory(all) {
  const cut = Date.now() - 90 * 86400000;
  for (const k of Object.keys(all || {})) { all[k] = (all[k] || []).filter((e) => Date.parse(e.d) > cut); if (!all[k].length) delete all[k]; }
  return all || {};
}
function historyLine(host, r) {
  const all = pruneHistory(store.get('history', {}));
  const prev = (all[host] || [])[0];
  if (store.get('keepHistory', true) === false) return null; // the visitor switched history off
  all[host] = [{ s: r.score, g: r.grade, d: new Date().toISOString(), u: r.url }].concat(all[host] || []).slice(0, 5);
  const keys = Object.keys(all); while (keys.length > 20) delete all[keys.shift()];
  store.set('history', all);
  if (!prev) return null;
  const when = new Date(prev.d).toLocaleDateString(LANG === 'de' ? 'de-DE' : undefined, { day: 'numeric', month: 'short' });
  const diff = r.score - prev.s;
  const txt = LANG === 'de' ? 'Letzte Prüfung am ' + when + ': ' + prev.s + ' (' + prev.g + '). ' : 'Last check on ' + when + ': ' + prev.s + ' (' + prev.g + '). ';
  const delta = diff === 0 ? (LANG === 'de' ? 'Unverändert.' : 'No change.') : (diff > 0 ? '+' : '') + diff + (LANG === 'de' ? ' Punkte.' : ' points.');
  return h('p', { class: 'history' }, txt, h('b', { class: diff < 0 ? 'down' : '', text: delta }));
}
function extensionPrompt() {
  const chrome = document.documentElement.dataset.chrome;
  const tools = document.documentElement.dataset.tools;
  return h('div', { class: 'ext-prompt' },
    h('p', { text: tr('Scripts that load later and real cookies only show up in the browser. The Chrome extension checks them too, including what fires before consent.') }),
    chrome ? h('a', { class: 'btn', href: chrome, rel: 'noopener', text: tr('Add to Chrome') }) : h('a', { class: 'btn', href: tools || '#tools', text: tr('See the Chrome extension') }));
}
let lastInput = null;
function rerun() {
  if (!lastInput) return;
  if (lastInput.type === 'url' || lastInput.type === 'site') { setMode(false); $('urlInput').value = lastInput.value; if ($('siteMode')) $('siteMode').checked = lastInput.type === 'site'; $('urlForm').requestSubmit(); }
  else { setMode(true); $('htmlInput').value = lastInput.value; $('htmlUrl').value = lastInput.url || ''; $('htmlForm').requestSubmit(); }
}

function renderPageReport(r, opts) {
  opts = opts || {};
  if (!opts.sample) lastRealReport = r;
  const out = $('scanResult'); out.replaceChildren();
  const total = r.findings.length;
  let host = r.url; try { host = new URL(r.url).hostname; } catch (e) { /* keep */ }
  const st = stamp(r.grade, r.score, opts.sample ? (LANG === 'de' ? 'BEISPIEL' : 'SAMPLE') : today());
  const hist = opts.sample ? null : historyLine(host, r);
  if (!opts.sample) st.classList.add('pressed');
  const base = 'gdpr-report-' + host.replace(/[^\w.-]/g, '') + (r.site ? '-site' : '');
  const md = () => brandedMarkdown(r);
  out.append(h('div', { class: 'report' },
    opts.sample ? h('div', { class: 'sample-note' }, tr('Sample result for a demo shop. Scan your own site above.'), h('button', { type: 'button', class: 'link', text: tr('Hide sample'), onclick: () => { out.replaceChildren(); $('scanbox').scrollIntoView({ behavior: smooth(), block: 'center' }); } })) : null,
    h('div', { class: 'verdict' }, st,
      h('div', {},
        h('h2', { text: r.title || host }),
        h('div', { class: 'url', text: r.url }),
        h('p', { class: 'headline', text: headlineFor(r) }),
        severityStrip(r.summary, total),
        hist,
        h('details', { class: 'scoreinfo' }, h('summary', { text: tr('How is the score calculated?') }), h('p', { text: tr('The score starts at 100. Each critical problem costs 25 points, high 12, medium 6, low 2; notes cost nothing. Grades: A from 90, B from 75, C from 60, D from 40, F below. Any critical problem limits the grade to D or F.') })),
        r.note ? h('p', { class: 'note', text: r.note }) : null,
        h('div', { class: 'row tight actions' },
          exportMenu([
            [tr('Copy report as text'), (e) => copyText(md(), e.target)],
            [tr('Download Markdown'), () => exportText(base + '.md', md(), 'text/markdown')],
            [tr('Download JSON'), () => exportText(base + '.json', JSON.stringify(r, null, 2), 'application/json')],
            framed ? null : [tr('Print or save as PDF'), () => print_()],
            [tr('Add your name for client reports…'), () => toggleBrand()]
          ]),
          !opts.sample ? exportMenu([
            [tr('Privacy policy'), () => { policyReport = r; $('pUseScan').checked = true; goGen('policy'); }],
            [tr('Cookie policy'), () => { docReport = r; goGen('cookies'); }],
            [tr('Records of processing (Art. 30)'), () => { docReport = r; goGen('ropa'); }],
            [tr('Processing agreement (Art. 28)'), () => { docReport = r; fillSubprocessors(r); goGen('dpa'); }],
            [tr('Weekly monitoring'), () => { if ($('mUrl')) $('mUrl').value = r.url; goGen('monitor'); }]
          ], tr('Create documents'), 'btn quiet') : null,
          !opts.sample && lastInput ? h('button', { class: 'btn quiet', type: 'button', text: tr('Check again'), onclick: rerun }) : null,
          null),
        brandForm())),
    actionPlan(r),
    tabs([
      { label: tr('Problems'), count: total, body: total ? findingsList(r.findings, (f) => findingEl(f, null, r)) : h('p', { class: 'empty', text: tr('No problems found by the automated checks.') }) },
      r.pages ? { label: tr('Pages'), count: r.pages.length, body: table([tr('Page'), tr('Grade'), tr('Problems')], r.pages.slice().sort((a, b) => a.score - b.score).map((pg) => { let path = pg.url; try { path = new URL(pg.url).pathname; } catch (e) { /* keep */ } return [h('a', { href: pg.url, rel: 'noopener', target: '_blank', text: path }), h('b', { class: 'gr g-' + ({ A: 'ok', B: 'ok', C: 'medium' }[pg.grade] || 'high'), text: pg.grade + ' · ' + pg.score }), String(Object.values(pg.summary).reduce((a, b) => a + b, 0) - (pg.summary.info || 0))]; })) } : null,
      { label: tr('Services'), count: r.trackers.length, body: r.trackers.length ? table([tr('Service'), tr('Type'), tr('Company'), tr('Data goes to')], r.trackers.map((t) => [t.name, t.category, t.vendor + ' (' + t.country + ')', transferTag(t.transfer)])) : h('p', { class: 'empty', text: tr('No known third-party services found.') }) },
      { label: tr('Cookies'), count: r.cookies.length, body: r.cookies.length ? table([tr('Name'), tr('Domain'), tr('Type'), tr('Lifetime')], r.cookies.map((c) => [h('code', { text: c.name }), c.domain, h('span', { class: 'tag ' + (['analytics', 'marketing', 'session-replay', 'social'].includes(c.category) ? 'bad' : c.category === 'necessary' ? 'good' : 'warn'), text: c.category }), c.lifetimeDays == null ? tr('Session') : c.lifetimeDays + tr(' days')])) : h('p', { class: 'empty', text: tr('No cookies seen. Server scans only see cookies from the first response; the Chrome extension sees all of them.') }) },
      { label: tr('Other servers'), count: r.thirdParties.length, body: r.thirdParties.length ? table([tr('Server'), tr('Service'), tr('Data goes to')], r.thirdParties.map((t) => [h('code', { text: t.host }), t.tracker || tr('Unknown'), transferTag(t.transfer)])) : h('p', { class: 'empty', text: tr('The page loads nothing from other servers.') }) },
      { label: tr('Passed'), count: r.passed.length, body: r.passed.length ? h('ul', { class: 'passed' }, r.passed.map((p) => h('li', { text: p }))) : h('p', { class: 'empty', text: tr('No checks passed yet.') }) }
    ]),
    opts.sample ? null : extensionPrompt()));
  if (!opts.sample) renderRecent();
  if (!opts.sample) announce((LANG === 'de' ? 'Prüfung fertig: Note ' : 'Scan finished: grade ') + r.grade + (LANG === 'de' ? ', ' + r.score + ' von 100 Punkten, ' : ', score ' + r.score + ' of 100, ') + total + (LANG === 'de' ? ' Probleme.' : ' problems.'));
  if (!opts.quiet) {
    out.scrollIntoView({ behavior: smooth(), block: 'start' });
    out.focus({ preventScroll: true });
  }
}

/* agency branding: your name on exported and printed reports */
let docReport = null;
function brandForm() {
  const b = store.get('brand', {});
  const by = h('input', { id: 'brandBy', value: b.by || '', placeholder: LANG === 'de' ? 'Agentur Muster' : 'Your agency' });
  const forC = h('input', { id: 'brandFor', value: b.for || '', placeholder: LANG === 'de' ? 'Kunde GmbH' : 'Client Ltd' });
  const save = () => { store.set('brand', { by: by.value.trim(), for: forC.value.trim() }); updateBrandLine(); };
  by.addEventListener('input', save); forC.addEventListener('input', save);
  const f = h('div', { class: 'brandform', id: 'brandForm', hidden: !(b.by || b.for) },
    h('label', {}, tr('Prepared by'), by), h('label', {}, tr('Prepared for'), forC),
    h('p', { class: 'hint', text: tr('Shown on printed reports and in exports. No branding of ours is added. Stored only in this browser.') }));
  setTimeout(updateBrandLine, 0);
  return f;
}
function toggleBrand() { const f = $('brandForm'); if (!f) return; f.hidden = !f.hidden; if (!f.hidden) $('brandBy').focus(); }
function brandLine() {
  const b = store.get('brand', {}); if (!b.by && !b.for) return '';
  return (b.by ? (LANG === 'de' ? 'Erstellt von ' : 'Prepared by ') + b.by : '') + (b.for ? (b.by ? (LANG === 'de' ? ' für ' : ' for ') : (LANG === 'de' ? 'Für ' : 'For ')) + b.for : '') + ' · ' + today();
}
function updateBrandLine() { let el = document.querySelector('.print-brand'); const line = brandLine(); if (!el) { el = h('p', { class: 'print-brand' }); const rep = document.querySelector('#scanResult .report'); if (rep) rep.prepend(el); } el.textContent = line; }
function brandedMarkdown(r) { const line = brandLine(); const md = G.pageReportMarkdown(r) + (r.pages ? '\n\n## ' + (LANG === 'de' ? 'Seiten' : 'Pages') + '\n\n| Page | Grade | Score |\n|---|---|---|\n' + r.pages.map((p) => '| ' + p.url + ' | ' + p.grade + ' | ' + p.score + ' |').join('\n') : ''); return line ? '> ' + line + '\n\n' + md : md; }
function fillSubprocessors(r) { if ($('aSubs') && r) $('aSubs').value = G.processorsFrom(r).map((x) => x.replace(/ \((\w+)\)$/, ' | _Service_ | $1')).join('\n'); }

/* returning users: recent checks instead of the example */
let sampleReport = null;
function renderRecent() {
  const box = $('heroPreview'); if (!box) return false;
  const all = pruneHistory(store.get('history', {}));
  const hosts = Object.keys(all).filter((x) => all[x] && all[x].length && !/\.invalid$/.test(x)).slice(-5).reverse();
  if (!hosts.length) return false;
  const fmt = (d) => new Date(d).toLocaleDateString(LANG === 'de' ? 'de-DE' : undefined, { day: 'numeric', month: 'short' });
  const ink = (g) => ({ A: 'ok', B: 'ok', C: 'medium' }[g] || 'high');
  box.replaceChildren(h('div', { class: 'preview-card recent' },
    h('h2', { class: 'plabel', text: tr('Recent checks') }),
    h('ul', {}, hosts.map((host) => { const e = all[host][0]; return h('li', {},
      h('span', { class: 'grade g-' + ink(e.g), 'aria-label': (LANG === 'de' ? 'Note ' : 'Grade ') + e.g, text: e.g }),
      h('span', { class: 'rhost' }, h('b', { text: host }), h('small', { text: e.s + '/100 · ' + fmt(e.d) })),
      h('button', { type: 'button', class: 'btn small', text: tr('Check again'), 'aria-label': tr('Check again') + ': ' + host, onclick: () => { setMode(false); $('urlInput').value = e.u || host; $('urlForm').requestSubmit(); } })); })),
    h('p', { class: 'hint', text: tr('Stored only in this browser.') }),
    h('div', { class: 'row tight' },
      sampleReport ? h('button', { type: 'button', class: 'link', text: tr('See an example report'), onclick: () => renderPageReport(sampleReport, { sample: true }) }) : null,
      h('button', { type: 'button', class: 'link', text: tr('Clear history'), onclick: () => { store.set('history', {}); fillRecent(); toast(tr('History cleared')); if (document.documentElement.dataset.demo === '1') renderReplay(sampleReport); else if (sampleReport) renderPreview(sampleReport); else box.replaceChildren(); } }))));
  return true;
}

/* home hero: a replay of what a typical page loads before consent */
const REPLAY = [
  [0.12, 'fonts.googleapis.com', 'Google', 'US', 'Fonts'],
  [0.19, 'www.googletagmanager.com', 'Google', 'US', 'Tag manager'],
  [0.31, 'connect.facebook.net', 'Meta', 'US', 'Ad tracking'],
  [0.46, 'static.hotjar.com', 'Hotjar', 'EU', 'Records clicks and scrolling'],
  [0.58, 'www.youtube.com', 'Google', 'US', 'Video embed']
];
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let replayTimers = [];
function renderReplay(r) {
  const box = $('heroPreview'); if (!box) return;
  replayTimers.forEach(clearTimeout); replayTimers = [];
  const timer = h('span', { class: 'rp-time', text: '0.00 s' });
  const rows = REPLAY.map(([t, host, vendor, where, what]) => h('li', { class: 'rp-req' },
    h('span', { class: 'rp-t', text: t.toFixed(2) + ' s' }),
    h('span', { class: 'rp-host' }, h('b', { text: host }), h('small', { text: tr(what) })),
    h('span', { class: 'rp-to', text: vendor + ' · ' + tr(where) })));
  const nReq = h('b', { text: '0' }); const nCo = h('b', { text: '0' });
  const st = stamp(r ? r.grade : 'F', r ? r.score : 38, LANG === 'de' ? 'DEMO' : 'DEMO');
  st.classList.add('rp-stamp');
  const fig = h('figure', { class: 'replay', 'aria-labelledby': 'rpCap' },
    h('div', { class: 'rp-frame', 'aria-hidden': 'true' },
      h('div', { class: 'rp-bar' }, h('span', { class: 'rp-url', text: 'muster-baeckerei.de' }), timer),
      h('ol', { class: 'rp-log' }, rows),
      h('div', { class: 'rp-banner' }, h('span', { text: tr('We use cookies to improve your experience.') }),
        h('span', { class: 'rp-btns' }, h('i', { text: tr('Settings') }), h('i', { class: 'acc', text: tr('Accept') })),
        h('small', { class: 'rp-wait', text: tr('not clicked') })),
      h('div', { class: 'rp-count' }, h('span', {}, nReq, ' ' + tr('requests')), h('span', {}, nCo, ' ' + tr('companies')), h('span', { class: 'zero' }, h('b', { text: '0' }), ' ' + tr('clicks on Accept'))),
      st),
    h('figcaption', { id: 'rpCap' },
      h('span', { class: 'sr', text: tr('In this replay: 5 requests to Google, Meta and Hotjar before anyone clicked Accept. Grade F.') }),
      h('span', { 'aria-hidden': 'true', text: tr('Our demo shop, replayed. Everything here loads while the cookie banner is still unanswered.') }),
      h('span', { class: 'row tight rp-actions' },
        h('button', { type: 'button', class: 'btn primary small', text: tr('Check what yours does'), onclick: () => { const i = $('urlInput'); i.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' }); i.focus({ preventScroll: true }); } }),
        h('button', { type: 'button', class: 'btn quiet small', text: tr('Replay'), onclick: () => play(true) }),
        r ? h('button', { type: 'button', class: 'link', text: tr('Open an example report'), onclick: () => renderPageReport(r, { sample: true }) }) : null)));
  box.setAttribute('aria-label', tr('Replay: what loads before consent'));
  box.replaceChildren(fig);
  const companies = (n) => new Set(REPLAY.slice(0, n).map((x) => x[2])).size;
  function finish() { rows.forEach((x) => x.classList.add('in')); nReq.textContent = REPLAY.length; nCo.textContent = companies(REPLAY.length); timer.textContent = '0.58 s'; fig.classList.add('done'); }
  function play(again) {
    replayTimers.forEach(clearTimeout); replayTimers = [];
    if (reduceMotion()) { finish(); return; }
    fig.classList.remove('done'); st.classList.remove('pressed');
    rows.forEach((x) => x.classList.remove('in')); nReq.textContent = '0'; nCo.textContent = '0'; timer.textContent = '0.00 s';
    const SCALE = 1700; const start = performance.now();
    const tick = () => { const t = Math.min(0.58, (performance.now() - start) / SCALE); timer.textContent = t.toFixed(2) + ' s'; if (t < 0.58) replayTimers.push(setTimeout(tick, 40)); };
    replayTimers.push(setTimeout(tick, 40));
    REPLAY.forEach(([t], i) => replayTimers.push(setTimeout(() => { rows[i].classList.add('in'); nReq.textContent = i + 1; nCo.textContent = companies(i + 1); }, t * SCALE)));
    replayTimers.push(setTimeout(() => { fig.classList.add('done'); void st.offsetWidth; st.classList.add('pressed'); }, 0.58 * SCALE + 450));
    if (again) announce(tr('In this replay: 5 requests to Google, Meta and Hotjar before anyone clicked Accept. Grade F.'));
  }
  // play once, when the replay is actually on screen (below the fold on phones)
  if (reduceMotion() || !('IntersectionObserver' in window)) { finish(); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); play(); } }, { threshold: 0.45 });
  io.observe(fig);
}

/* compact example in the hero */
function renderPreview(r) {
  const box = $('heroPreview'); if (!box) return;
  const top = r.findings.slice(0, 3);
  box.replaceChildren(h('div', { class: 'preview-card' },
    h('div', { class: 'plabel', text: box.dataset.label || 'Example report' }),
    h('div', { class: 'phead' }, stamp(r.grade, r.score, LANG === 'de' ? 'BEISPIEL' : 'SAMPLE'), h('div', {}, h('b', { text: r.title }), h('small', { text: headlineFor(r).split('. ')[0] + '.' }), severityStrip(r.summary, r.findings.length)[0])),
    h('ul', {}, top.map((f) => h('li', {}, h('span', { class: 'sev ' + f.severity, text: LANG === 'de' ? { critical: 'Kritisch', high: 'Hoch', medium: 'Mittel', low: 'Niedrig', info: 'Hinweis' }[f.severity] : f.severity[0].toUpperCase() + f.severity.slice(1) }), h('span', { text: f.title })))),
    h('button', { type: 'button', class: 'link', text: box.dataset.open || 'Open the full example', onclick: () => renderPageReport(r, { sample: true }) })));
}

/* ---------------------------- website scan ---------------------------- */
const SAMPLE_HTML = (window.GDPR_SAMPLES || {}).html || '';

function analyseHtml(html, url, sample) {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: scripts never run
  const data = G.extractFromDocument(doc, G.normalizeUrl(url) || 'https://pasted-page.invalid/');
  data.requests = []; data.storage = { local: [], session: [] }; data.documentCookies = [];
  return G.analyzePage(data, { region: sample ? 'DE' : region, consentContext: 'fresh', lang: LANG });
}

let apiAvailable = false; let crawlMax = 25;
async function checkApi() {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch(ROOT + 'api/health', { signal: ctl.signal }); clearTimeout(t);
    const j = r.ok ? await r.json() : {};
    apiAvailable = !!j.ok;
    if (j.crawlMaxPages) crawlMax = j.crawlMaxPages;
  } catch (e) { apiAvailable = false; }
  if ($('siteWrap')) { $('siteWrap').hidden = !apiAvailable; $('siteMax').textContent = crawlMax; }
  $('apiHint').textContent = apiAvailable
    ? tr('Reads the page as first delivered. Scripts added later by JavaScript need the Chrome extension.')
    : tr('On this site, address checks work by pasting the page source. Enter an address for step-by-step help.');
}
function showGuide(url) {
  const g = $('pasteGuide');
  const first = url
    ? h('li', {}, h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: tr('Open the site in a new tab') }), ' (' + url.replace(/^https?:\/\//, '').replace(/\/$/, '') + ').')
    : h('li', { text: tr('Open the website you want to check.') });
  g.replaceChildren(h('p', { text: tr('Three quick steps, about 30 seconds:') }), h('ol', {}, first,
    h('li', { text: tr('Press Ctrl+U (Mac: Cmd+Option+U) to show the source, then Ctrl+A and Ctrl+C to copy it.') }),
    h('li', { text: tr('Paste it below and press Check page source.') })));
  g.hidden = false;
}

function setMode(html) {
  $('urlForm').hidden = html; $('htmlForm').hidden = !html;
  if (html && $('pasteGuide').hidden) showGuide(G.normalizeUrl($('urlInput').value) || G.normalizeUrl($('htmlUrl').value));
  $('modeToggle').textContent = html ? tr('Scan an address instead') : tr('Paste page source instead');
  (html ? $('htmlInput') : $('urlInput')).focus({ preventScroll: true });
}
$('modeToggle').addEventListener('click', () => setMode($('htmlForm').hidden));
$('urlInput').addEventListener('input', () => { $('urlInput').removeAttribute('aria-invalid'); if ($('scanStatus').classList.contains('error')) setStatus('scanStatus', ''); });
function fillRecent() {
  const dl = $('recentSites'); if (!dl) return;
  dl.replaceChildren(...Object.keys(store.get('history', {})).filter((x) => /\./.test(x) && !/\.invalid$/.test(x)).slice(-8).reverse().map((host) => h('option', { value: host })));
}
fillRecent();
if ($('deRules')) {
  $('deRules').checked = region === 'DE';
  $('deRules').addEventListener('change', () => { region = $('deRules').checked ? 'DE' : 'EU'; store.set('region', region); });
}

$('urlForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = G.normalizeUrl($('urlInput').value);
  if (!url) { setStatus('scanStatus', tr('Enter a website address, for example example.com.'), true); $('urlInput').setAttribute('aria-invalid', 'true'); $('urlInput').focus(); return; }
  $('urlInput').removeAttribute('aria-invalid');
  if (!apiAvailable) { $('htmlUrl').value = url; showGuide(url); setMode(true); setStatus('scanStatus', ''); return; }
  const site = !!($('siteMode') && $('siteMode').checked);
  lastInput = { type: site ? 'site' : 'url', value: url };
  const btn = $('urlBtn'); btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = site ? tr('Checking pages…') : tr('Scanning…'); $('scanProgress').hidden = false;
  setStatus('scanStatus', site ? tr('Checking up to {n} pages of {url}. This takes up to half a minute.').replace('{n}', crawlMax).replace('{url}', url) : tr('Loading ') + url + ' …');
  try {
    const res = await fetch(ROOT + (site ? 'api/crawl' : 'api/scan') + '?url=' + encodeURIComponent(url) + '&region=' + region + '&lang=' + LANG);
    let j; try { j = await res.json(); } catch (err) { throw Object.assign(new Error('HTTP ' + res.status), { code: 'UNKNOWN' }); }
    if (!res.ok) throw Object.assign(new Error(j.error || 'HTTP ' + res.status), { code: j.code || 'UNKNOWN' });
    renderPageReport(j); setStatus('scanStatus', '');
  } catch (err) {
    const code = err.code || (err instanceof TypeError ? 'OFFLINE' : 'UNKNOWN');
    const st = $('scanStatus'); st.className = 'status error'; st.replaceChildren(tr('err.' + code) + ' ');
    if (code !== 'RATE_LIMIT') st.append(h('button', { type: 'button', class: 'link inline-link', text: tr('Paste the page source instead'), onclick: () => { $('htmlUrl').value = url; showGuide(url); setMode(true); } }));
    if (code === 'UNKNOWN') console.warn('scan failed:', err.message);
    $('urlInput').setAttribute('aria-invalid', 'true');
  } finally { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = tr('Scan website'); $('scanProgress').hidden = true; fillRecent(); }
});
$('htmlForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const html = $('htmlInput').value;
  if (!html.trim()) { setStatus('scanStatus', tr('Paste the page source first.'), true); $('htmlInput').focus(); return; }
  if (!/<[a-z!]/i.test(html)) { setStatus('scanStatus', tr('That does not look like HTML. Copy the page source (Ctrl+U), not the visible text.'), true); return; }
  lastInput = { type: 'html', value: html, url: $('htmlUrl').value };
  renderPageReport(analyseHtml(html, $('htmlUrl').value));
  setStatus('scanStatus', tr('Checked the pasted source. Scripts that load later and real cookies need the Chrome extension.'));
});

/* ------------------------------ code scan ------------------------------ */
const SAMPLE_CODE = (window.GDPR_SAMPLES || {}).code || '';
let codeFindings = []; let codeInventory = []; let codeFileCount = 0;

function renderCode(sample) {
  const out = $('codeResult'); out.replaceChildren();
  const summary = {}; G.SEVERITIES.forEach((s) => (summary[s] = codeFindings.filter((f) => f.severity === s).length));
  const byFile = {}; codeFindings.forEach((f) => (byFile[f.file] = byFile[f.file] || []).push(f));
  out.append(...[
    sample ? h('div', { class: 'sample-note' }, tr('Sample result for the example on the left. Replace it with your own code.')) : null,
    h('div', { class: 'code-summary' }, h('span', { class: 'big', text: codeFindings.length }), h('span', { text: (LANG === 'de' ? (codeFindings.length === 1 ? 'Befund in ' : 'Befunde in ') : (codeFindings.length === 1 ? 'finding in ' : 'findings in ')) + plural(codeFileCount, 'file', 'files') })),
    severityStrip(summary, codeFindings.length),
    h('div', { class: 'row tight actions' },
      h('button', { class: 'btn', type: 'button', text: tr('Copy report'), disabled: !codeFindings.length || null, onclick: (e) => copyText(G.codeReportMarkdown(codeFindings, { files: codeFileCount }), e.target) }),
      h('button', { class: 'btn quiet', type: 'button', text: (LANG === 'de' ? 'Datenverzeichnis (' + codeInventory.length + ' Felder)' : 'Data inventory (' + codeInventory.length + ' fields)'), disabled: !codeInventory.length || null, onclick: () => exportText('ropa-draft.md', G.ropaMarkdown(codeInventory), 'text/markdown') })),
    codeFindings.length ? null : h('p', { class: 'empty', text: tr('No findings at this level. Lower the "Show" filter to see hints.') }),
    Object.keys(byFile).length === 1 && codeFileCount === 1
      ? findingsList(codeFindings, (f) => findingEl(Object.assign({}, f, { title: f.message }), (LANG === 'de' ? 'Zeile ' : 'line ') + (f.line + 1) + ' · ' + f.ruleId))
      : Object.keys(byFile).map((file) => h('div', { class: 'file-group' }, h('h3', { text: file }),
        byFile[file].map((f) => findingEl(Object.assign({}, f, { title: f.message }), (LANG === 'de' ? 'Zeile ' : 'line ') + (f.line + 1) + ' · ' + f.ruleId))))].flat().filter(Boolean));
  if (!sample) announce(codeFindings.length + (LANG === 'de' ? ' Befunde in ' : ' findings in ') + plural(codeFileCount, 'file', 'files'));
}
function scanTexts(entries, sample) {
  const min = $('codeMin').value;
  const inv = new Map();
  codeFindings = []; codeFileCount = entries.length;
  entries.forEach(({ name, text }) => {
    codeFindings.push(...G.analyzeCode(text, name, { minSeverity: min }));
    G.collectDataInventory(text, name).forEach((e) => { const c = inv.get(e.field) || Object.assign({ locations: [] }, e); if (c.locations.length < 5) c.locations.push(name + ':' + e.lines[0]); inv.set(e.field, c); });
  });
  codeFindings.sort((a, b) => a.file.localeCompare(b.file) || G.SEVERITIES.indexOf(a.severity) - G.SEVERITIES.indexOf(b.severity) || a.line - b.line);
  codeInventory = [...inv.values()];
  renderCode(sample);
}
$('codeScan').addEventListener('click', () => {
  const text = $('codeInput').value;
  if (!text.trim()) { setStatus('codeStatus', tr('Paste some code, or add files or a folder.'), true); return; }
  scanTexts([{ name: $('codeName').value.trim() || 'snippet.js', text }]);
  setStatus('codeStatus', '');
});
$('codeMin').addEventListener('change', () => { if (codeFileCount) $('codeScan').click(); });
async function readFiles(list) {
  const all = [...list];
  const files = all.filter((f) => {
    const p = f.webkitRelativePath || f.name; const base = p.split('/').pop();
    const ext = base.includes('.') ? base.split('.').pop().toLowerCase() : '';
    return f.size > 0 && f.size < 1024 * 1024 && (G.CODE_EXTENSIONS.includes(ext) || base.startsWith('.env')) && !p.split('/').some((seg) => G.IGNORE_DIRS.includes(seg)) && !/\.min\.js$|package-lock\.json$/.test(base);
  }).slice(0, 5000);
  if (!files.length) { setStatus('codeStatus', all.length ? 'None of the ' + all.length + ' files are supported source files (node_modules, build folders and files over 1 MB are skipped).' : tr('No files selected.'), true); return; }
  const entries = [];
  for (let i = 0; i < files.length; i++) {
    if (i % 100 === 0) { setStatus('codeStatus', 'Reading ' + (i + 1) + ' of ' + files.length + ' files…'); await new Promise((r) => setTimeout(r)); }
    try { entries.push({ name: files[i].webkitRelativePath || files[i].name, text: await files[i].text() }); } catch (e) { /* unreadable file */ }
  }
  scanTexts(entries);
  setStatus('codeStatus', 'Checked ' + plural(entries.length, 'file', 'files') + (all.length > files.length ? ', skipped ' + (all.length - files.length) + ' unsupported' : '') + '. Nothing was uploaded.');
}
$('codeFiles').addEventListener('change', (e) => { readFiles(e.target.files); e.target.value = ''; });
$('codeFolder').addEventListener('change', (e) => { readFiles(e.target.files); e.target.value = ''; });

/* ------------------------------ checklist ------------------------------ */
const QUESTIONS = [
  ['Governance', [
    ['ropa', 'We keep a record of processing activities', 'Art. 30'],
    ['dpo', 'A data protection officer is appointed where required (Germany: usually 20 or more people handling personal data)', 'Art. 37, § 38 BDSG'],
    ['policies', 'Staff know the data protection rules and are trained regularly', 'Art. 24, 39'],
    ['dpia', 'High-risk processing gets a data protection impact assessment', 'Art. 35'],
    ['pbd', 'Privacy by design and by default is part of how we build things', 'Art. 25']]],
  ['Legal basis and consent', [
    ['basis', 'Every processing activity has a documented legal basis', 'Art. 6'],
    ['li', 'Where we rely on legitimate interest, the balancing test is written down', 'Art. 6(1)(f)'],
    ['consent-proof', 'Consent is opt-in, specific, and we can prove it', 'Art. 7(1)'],
    ['withdraw', 'Withdrawing consent is as easy as giving it', 'Art. 7(3)'],
    ['cookies', 'Non-essential cookies and trackers load only after consent', 'ePrivacy Art. 5(3), § 25 TDDDG'],
    ['children', 'Services for children check age or get parental consent', 'Art. 8'],
    ['special', 'Health, religion and other special data has an Art. 9(2) condition', 'Art. 9']]],
  ['Transparency', [
    ['notice', 'The privacy policy is complete, clear and linked on every page', 'Art. 12 to 14'],
    ['impressum', 'The Impressum is easy to reach (German and Austrian sites)', '§ 5 DDG'],
    ['collection-notice', 'Forms show a short privacy notice where data is entered', 'Art. 13']]],
  ['People\'s rights', [
    ['dsar-process', 'We answer requests within one month', 'Art. 12(3)'],
    ['access', 'We can export everything we hold about one person', 'Art. 15, 20'],
    ['erasure', 'We can delete or anonymise a person across systems and backups', 'Art. 17'],
    ['objection', 'Marketing opt-outs take effect immediately', 'Art. 21'],
    ['automated', 'Automated decisions with legal effect can be reviewed by a person', 'Art. 22']]],
  ['Security', [
    ['tls', 'HTTPS everywhere, with HSTS', 'Art. 32'],
    ['encryption', 'Personal data is encrypted at rest', 'Art. 32'],
    ['access-control', 'Least-privilege access, MFA for admins, access is logged', 'Art. 32'],
    ['passwords', 'Passwords are hashed with Argon2, bcrypt or scrypt', 'Art. 32'],
    ['backups', 'Backups are tested and can be restored', 'Art. 32(1)(c)'],
    ['retention', 'Retention periods are set and deletion is automatic', 'Art. 5(1)(e)'],
    ['logs', 'Logs avoid personal data or are kept only briefly', 'Art. 5(1)(c)']]],
  ['Processors and transfers', [
    ['dpa', 'Every processor has signed a data processing agreement', 'Art. 28'],
    ['subprocessors', 'We know and monitor our processors\' sub-processors', 'Art. 28(2)'],
    ['transfers', 'Transfers outside the EU use DPF certification or SCCs with a transfer assessment', 'Art. 44 to 49'],
    ['vendors', 'We considered EU-hosted options for analytics, fonts and CDNs', 'Art. 25']]],
  ['Breaches', [
    ['breach-plan', 'There is an incident plan and we have rehearsed it', 'Art. 33'],
    ['breach-log', 'Every breach is documented, even if not reported', 'Art. 33(5)'],
    ['breach-72h', 'We can notify the authority within 72 hours', 'Art. 33(1)']]]
];
const LABELS = { yes: tr('Yes'), partial: tr('Partly'), no: tr('No'), na: tr('N/A') };
function renderAssess() {
  const answers = store.get('assess', {});
  const list = $('assessList'); list.replaceChildren();
  const openOnly = !!($('assessOpen') && $('assessOpen').checked);
  QUESTIONS.forEach(([section, qs]) => {
    const done = qs.filter(([id]) => answers[id] === 'yes' || answers[id] === 'na').length;
    const shown = openOnly ? qs.filter(([id]) => !(answers[id] === 'yes' || answers[id] === 'na')) : qs;
    if (!shown.length) return;
    list.append(h('div', { class: 'qgroup' }, h('h2', {}, section, h('span', { class: 'qcount', text: ' ' + done + '/' + qs.length })), shown.map(([id, text, ref]) => h('div', { class: 'q' },
      h('div', { id: 'q-' + id }, text, h('small', { text: ref })),
      h('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': 'q-' + id }, Object.keys(LABELS).map((v) => h('button', {
        type: 'button', role: 'radio', 'data-v': v, 'data-q': id, 'aria-checked': answers[id] === v ? 'true' : 'false', text: LABELS[v],
        onclick: () => { if (answers[id] === v) delete answers[id]; else answers[id] = v; store.set('assess', answers); renderAssess(); const b = document.querySelector('[data-q="' + id + '"][data-v="' + v + '"]'); if (b) b.focus({ preventScroll: true }); }
      })))))));
  });
  let pts = 0; let max = 0; let answered = 0; const total = QUESTIONS.reduce((n, [, qs]) => n + qs.length, 0);
  QUESTIONS.forEach(([, qs]) => qs.forEach(([id]) => { const a = answers[id]; if (a) answered++; if (a && a !== 'na') { max += 2; pts += a === 'yes' ? 2 : a === 'partial' ? 1 : 0; } }));
  const pct = max ? Math.round((pts / max) * 100) : 0;
  $('assessBar').style.width = pct + '%';
  $('assessMeter').setAttribute('aria-valuenow', String(pct)); $('assessMeter').setAttribute('aria-valuetext', pct + ' %');
  $('assessScore').textContent = answered ? pct + tr(' % in place, ') + answered + ' of ' + total + tr(' answered') : tr('Not started, ') + total + tr(' questions');
}
if ($('assessOpen')) $('assessOpen').addEventListener('change', renderAssess);
$('assessExport').addEventListener('click', () => {
  const answers = store.get('assess', {});
  const L = ['# GDPR checklist', '', '_' + today() + ': ' + $('assessScore').textContent + '_', '', '## To do', ''];
  let todo = 0;
  QUESTIONS.forEach(([, qs]) => qs.forEach(([id, text, ref]) => { if (answers[id] === 'no' || answers[id] === 'partial') { L.push('- [ ] ' + text + ' (' + ref + ')' + (answers[id] === 'partial' ? ', partly done' : '')); todo++; } }));
  if (!todo) L.push('Nothing marked No or Partly.');
  L.push('');
  QUESTIONS.forEach(([section, qs]) => { L.push('## ' + section, ''); qs.forEach(([id, text, ref]) => L.push('- ' + (LABELS[answers[id]] || 'Not answered') + ': ' + text + ' (' + ref + ')')); L.push(''); });
  exportText('gdpr-checklist.md', L.join('\n'), 'text/markdown');
});
let resetArmed = false;
$('assessReset').addEventListener('click', (e) => {
  if (!resetArmed) { resetArmed = true; e.target.textContent = tr('Click again to clear all'); setTimeout(() => { resetArmed = false; e.target.textContent = tr('Clear answers'); }, 3000); return; }
  resetArmed = false; e.target.textContent = tr('Clear answers'); store.set('assess', {}); renderAssess();
});

/* ------------------------------ templates ------------------------------ */
let currentGen = 'banner';
function selectGen(name) {
  currentGen = name;
  document.querySelectorAll('#genTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.gen === name ? 'true' : 'false'));
  document.querySelectorAll('.gen').forEach((g) => { g.hidden = g.id !== 'gen-' + name; });
  updateGen();
}
$('genTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) selectGen(b.dataset.gen); });
const checked = (sel) => [...document.querySelectorAll(sel + ' input[type=checkbox]:checked')].map((c) => c.value);
const val = (id) => $(id).value.trim() || undefined;
const MD_GENS = ['policy', 'impressum', 'dsar', 'cookies', 'ropa', 'dpa'];
function docSource() {
  const r = docReport || lastRealReport;
  if (r) return { r, note: '' };
  return { r: sampleReport, note: LANG === 'de' ? '<!-- Beispiel aus dem Demo-Shop. Prüfen Sie Ihre Website, dann steht hier Ihre Liste. -->\n\n' : '<!-- Example from the demo shop. Check your website and this becomes your list. -->\n\n' };
}
function genContent() {
  if (currentGen === 'cookies') {
    const { r, note } = docSource();
    if ($('cSource')) $('cSource').textContent = r && !note ? tr('Built from your last check of ') + r.url : tr('No check yet: showing the demo shop. Check your website first.');
    return { title: ($('cLang').value === 'de' ? 'cookie-richtlinie' : 'cookie-policy') + '.md', text: note + G.cookieDeclarationMarkdown(r, { lang: $('cLang').value, company: val('cCompany') }) };
  }
  if (currentGen === 'ropa') {
    const { r, note } = docSource();
    if ($('rSource')) $('rSource').textContent = r && !note ? tr('Built from your last check of ') + r.url : tr('No check yet: showing the demo shop. Check your website first.');
    return { title: ($('rLang').value === 'de' ? 'verarbeitungsverzeichnis' : 'records-of-processing') + '.md', text: note + G.websiteRopaMarkdown(r, { lang: $('rLang').value, controller: val('rController'), contact: val('rContact'), dpo: val('rDpo') }) };
  }
  if (currentGen === 'dpa') return { title: ($('aLang').value === 'de' ? 'av-vertrag' : 'data-processing-agreement') + '.md', text: G.dpaMarkdown({ lang: $('aLang').value, controller: val('aController'), processor: val('aProcessor'), service: val('aService'), data: val('aData'), subjects: val('aSubjects'), subprocessors: $('aSubs').value }) };
  if (currentGen === 'monitor' && !$('mUrl').value && lastRealReport) $('mUrl').value = lastRealReport.url;
  if (currentGen === 'monitor') return { title: 'gdpr-monitoring.yml', text: G.monitorWorkflow({ url: G.normalizeUrl($('mUrl').value) || 'https://example.com', schedule: $('mSchedule').value, pages: Math.max(1, Math.min(500, +$('mPages').value || 25)), failOn: $('mFail').value, region, repo: val('mRepo') || document.documentElement.dataset.repo || undefined }) };
  if (currentGen === 'banner') {
    const cats = checked('#gen-banner .checks');
    const o = { consentMode: $('bConsentMode') ? $('bConsentMode').checked : true, lang: $('bLang').value, position: $('bPos').value, color: $('bColor').value, policyUrl: $('bPolicy').value.trim() || '/privacy', imprintUrl: $('bLang').value === 'de' ? '/impressum' : '', categories: cats.length ? cats : ['analytics'] };
    const b = G.cookieBanner(o);
    return { title: 'consent-banner.html', text: b.snippet, preview: b.snippet, opts: o };
  }
  if (currentGen === 'policy') {
    const useScan = $('pUseScan').checked;
    const src = policyReport || lastRealReport;
    const trackers = useScan && src ? src.trackers.filter((t) => t.category !== 'cdn') : [];
    const text = G.privacyPolicyMarkdown({ company: val('pCompany'), address: val('pAddress'), email: val('pEmail'), dpo: val('pDpo'), hosting: val('pHosting'), authority: val('pAuthority'), services: checked('#pServices'), trackers });
    return { title: 'privacy-policy.md', text: useScan && !src ? '<!-- No website scanned yet: scan your site first to list its services. -->\n\n' + text : text };
  }
  if (currentGen === 'impressum') return { title: 'impressum.md', text: G.impressumMarkdown({ company: val('iCompany'), legalForm: val('iForm'), representative: val('iRep'), address: val('iAddress'), phone: val('iPhone'), email: val('iEmail'), register: val('iRegister'), registerNumber: val('iRegNo'), vatId: val('iVat'), responsible: val('iResp') }) };
  return { title: 'request-' + $('dType').value + '.md', text: G.dsarTemplate({ side: $('dSide').value, type: $('dType').value, name: val('dName'), controller: val('dController') }) };
}
/* tiny Markdown → HTML for our own generated documents (input is escaped first) */
function mdToHtml(md) {
  const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const inline = (x) => x.split('`').map((seg, i) => (i % 2 ? '<code>' + esc(seg) + '</code>' : inl(seg))).join('');
  const inl = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])_(.+?)_(?=[\s).,]|$)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/(?!\/)[^)\s]*)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>').replace(/ {2}$/, '<br>');
  const out = []; let list = false; let para = [];
  const flush = () => { if (para.length) { out.push('<p>' + para.join('\n') + '</p>'); para = []; } if (list) { out.push('</ul>'); list = false; } };
  let tbl = null;
  const cells = (line) => line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => inline(c.trim().replace(/\\\|/g, '|')));
  const endTable = () => { if (tbl) { out.push('<div class="tbl"><table><thead><tr>' + tbl.head.map((c) => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' + tbl.rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'); tbl = null; } };
  md.split(/\r?\n/).forEach((line) => {
    if (/^<!--.*-->$/.test(line.trim())) return;
    if (/^\s*\|/.test(line)) { flush(); if (!tbl) tbl = { head: cells(line), rows: [] }; else if (!/^\s*\|[\s|:-]+\|\s*$/.test(line)) tbl.rows.push(cells(line)); return; }
    endTable();
    let m;
    if ((m = line.match(/^(#{1,3})\s+(.*)$/))) { flush(); out.push('<h' + m[1].length + '>' + inline(m[2]) + '</h' + m[1].length + '>'); }
    else if ((m = line.match(/^>\s?(.*)$/))) { flush(); out.push('<blockquote><p>' + inline(m[1]) + '</p></blockquote>'); }
    else if ((m = line.match(/^[-*]\s+(.*)$/))) { if (para.length) { out.push('<p>' + para.join('\n') + '</p>'); para = []; } if (!list) { out.push('<ul>'); list = true; } out.push('<li>' + inline(m[1]) + '</li>'); }
    else if (!line.trim()) flush();
    else { if (list) { out.push('</ul>'); list = false; } para.push(inline(line)); }
  });
  flush(); endTable();
  return out.join('\n');
}
let genMode = 'preview';
function setGenMode(mode) {
  genMode = mode;
  document.querySelectorAll('#genMode [role=radio]').forEach((b) => b.setAttribute('aria-checked', b.dataset.mode === mode ? 'true' : 'false'));
  updateGen();
}
if ($('genMode')) $('genMode').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setGenMode(b.dataset.mode); });
let lastGen = null;
let genTimer; let lastPreview = '';
function updateGen() {
  clearTimeout(genTimer);
  genTimer = setTimeout(() => {
    const g = genContent(); lastGen = g;
    const doc = MD_GENS.includes(currentGen);
    $('genMode').hidden = !doc;
    const mode = doc ? genMode : 'text';
    const html = doc ? mdToHtml(g.text) : '';
    $('genOutTitle').textContent = mode === 'html' ? g.title.replace(/\.md$/, '.html') : g.title;
    $('genOut').value = mode === 'html' ? html : g.text;
    $('genOut').hidden = mode === 'preview';
    $('genPreview').hidden = mode !== 'preview';
    if (mode === 'preview') $('genPreview').innerHTML = html; // our own generated, escaped markup
    if (g.preview && g.preview !== lastPreview) {
      lastPreview = g.preview;
      // the preview frame has no storage, so the banner always shows; sessionStorage keeps choices per preview
      // preview without any script: the frame is fully sandboxed and the page CSP forbids inline scripts anyway
      const b = G.cookieBanner(g.opts);
      $('bPreview').srcdoc = '<!doctype html><html><body style="margin:0;padding:20px;font:15px system-ui;color:#8a93ad">' + (LANG === 'de' ? 'Ihre Website' : 'Your website') + '<style>' + b.css + '</style>' + b.html.replace('<div id="gdpr-consent-banner"', '<div id="gdpr-consent-banner" data-preview').replace(/ hidden>/, '>').replace(/<form id="gdpr-cb-prefs" hidden>/, '<form id="gdpr-cb-prefs" hidden>') + '</body></html>';
    }
  }, 120);
}
document.querySelectorAll('.gen input, .gen select, .gen textarea').forEach((el) => el.addEventListener('input', updateGen));
['cLang', 'rLang', 'aLang'].forEach((id) => { if ($(id)) $(id).value = LANG; });
$('genCopy').addEventListener('click', async (e) => {
  if (MD_GENS.includes(currentGen) && genMode === 'preview' && window.ClipboardItem && lastGen) {
    // rich copy: pastes with headings and lists into WordPress, Word or Google Docs
    const html = mdToHtml(lastGen.text);
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([lastGen.text], { type: 'text/plain' }) })]); toast(tr('Copied with formatting')); return; } catch (err) { /* fall back to text */ }
  }
  copyText($('genOut').value || (lastGen && lastGen.text) || '', e.target);
});
$('genDownload').addEventListener('click', () => {
  if (MD_GENS.includes(currentGen) && genMode !== 'text' && lastGen) exportText(lastGen.title.replace(/\.md$/, '.html'), '<!doctype html>\n<meta charset="utf-8">\n<title>' + lastGen.title.replace(/\.md$/, '') + '</title>\n' + mdToHtml(lastGen.text), 'text/html');
  else exportText($('genOutTitle').textContent, $('genOut').value);
});

/* ------------------------------ breach clock ------------------------------ */
const STEPS = [
  'Contain it: isolate systems, revoke credentials, stop the leak',
  'Tell your DPO and management, and start a breach log (Art. 33(5))',
  'Keep evidence: logs and disk images',
  'Assess which data, how many people, and how likely and serious the harm is',
  'Decide whether the authority must be told',
  'Notify the authority within 72 hours. Partial information is fine; add the rest later (Art. 33(4))',
  'If the risk to people is high, tell them in plain language (Art. 34)',
  'Inform processors or controllers as your contracts require',
  'Consider the police, the BSI and your cyber insurer',
  'Write down what you learned and improve your safeguards'
];
function renderSteps() {
  const done = store.get('breachSteps', {});
  $('brList').replaceChildren(...STEPS.map((s, i) => h('label', {}, h('input', { type: 'checkbox', checked: done[i] || null, onchange: (e) => { done[i] = e.target.checked; store.set('breachSteps', done); } }), h('span', { text: s }))));
}
const H72 = 72 * 3600 * 1000;
function tick() {
  const start = store.get('breachStart', null);
  const clock = $('brClock');
  if (!start) { clock.textContent = '72:00:00'; clock.className = 'clock'; $('brBar').style.width = '0'; $('brDeadline').textContent = tr('Start the clock when you learn about the breach.'); return; }
  const s = new Date(start).getTime();
  if (s > Date.now()) { clock.textContent = '72:00:00'; clock.className = 'clock'; $('brBar').style.width = '0'; $('brDeadline').textContent = tr('That time is in the future. Enter when you actually learned about the breach.'); return; }
  const deadline = s + H72; const left = deadline - Date.now(); const abs = Math.abs(left);
  const p = (n) => String(n).padStart(2, '0');
  clock.textContent = (left < 0 ? '−' : '') + p(Math.floor(abs / 3600000)) + ':' + p(Math.floor((abs % 3600000) / 60000)) + ':' + p(Math.floor((abs % 60000) / 1000));
  clock.className = 'clock' + (left < 0 ? ' over' : left < 12 * 3600000 ? ' warn' : '');
  const used = Math.min(100, ((Date.now() - s) / H72) * 100);
  $('brBar').style.width = used + '%'; $('brMeter').setAttribute('aria-valuenow', String(Math.round(used)));
  const when = new Date(deadline).toLocaleString(LANG === 'de' ? 'de-DE' : undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  $('brDeadline').textContent = left < 0 ? tr('The deadline passed on ') + when + tr('. Notify now and explain the delay (Art. 33(1)).') : tr('Notify by ') + when + '.';
}
const toLocalInput = (d) => { const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); };
$('brStart').max = toLocalInput(new Date(Date.now() + 60000));
$('brStart').addEventListener('change', () => { const v = $('brStart').value; store.set('breachStart', v && !isNaN(new Date(v)) ? new Date(v).toISOString() : null); tick(); });
$('brNow').addEventListener('click', () => { const d = new Date(); $('brStart').value = toLocalInput(d); store.set('breachStart', d.toISOString()); tick(); });
let brArmed = false;
$('brClear').addEventListener('click', (e) => {
  if (!brArmed) { brArmed = true; e.target.textContent = tr('Click again to reset'); setTimeout(() => { brArmed = false; e.target.textContent = tr('Reset'); }, 3000); return; }
  brArmed = false; e.target.textContent = tr('Reset'); $('brStart').value = ''; store.set('breachStart', null); store.set('breachSteps', {}); renderSteps(); tick();
});
$('brDraft').addEventListener('click', () => {
  const start = store.get('breachStart', null);
  const v = (id, d) => $(id).value.trim() || d;
  const L = ['NOTIFICATION OF A PERSONAL DATA BREACH (Art. 33 GDPR)', '', 'Controller: [name, address]', 'Contact point / DPO: ' + v('brContact', '[name, email, phone]'), 'Became aware: ' + (start ? new Date(start).toLocaleString() : '[date and time]'), 'Breach occurred (if known): [date and time]', '',
    '(a) Nature of the breach: ' + v('brNature', '[description]'),
    '    Data subjects: [customers / employees / …], approx. ' + v('brSubjects', '[number]'),
    '    Categories of data: ' + v('brCats', '[categories]') + ', approx. ' + v('brRecords', '[number]') + ' records',
    '(b) Contact for more information: ' + v('brContact', '[DPO]'),
    '(c) Likely consequences: ' + v('brConseq', '[consequences]'),
    '(d) Measures taken or proposed, including mitigation: ' + v('brMeasures', '[measures]'), '',
    'Data subjects informed (Art. 34): ' + ($('brHigh').value === 'yes' ? 'Yes / planned on [date] via [channel]' : 'No, because the risk is not high: [reason]'),
    'This notification is given in phases (Art. 33(4)); further information will follow.'];
  $('brOut').value = L.join('\n'); $('brOut').hidden = false; $('brCopy').hidden = false;
});
$('brCopy').addEventListener('click', (e) => copyText($('brOut').value, e.target));

/* -------------------------------- fines -------------------------------- */
function parseAmount(s) {
  s = String(s || '').toLowerCase();
  const mult = /(?<![a-z])(mrd|milliarden?|bn|billion|b)\b/.test(s) ? 1e9 : /(?<![a-z])(mio|millionen?|million|m)\b/.test(s) ? 1e6 : /(?<![a-z])(k|tsd|tausend|thousand)\b/.test(s) ? 1e3 : 1;
  s = s.replace(/[^\d.,]/g, '');
  if (!s) return 0;
  const lastSep = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  const decimals = lastSep >= 0 ? s.length - lastSep - 1 : 0;
  if (lastSep >= 0 && decimals > 0 && decimals <= 2) s = s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1);
  else s = s.replace(/[.,]/g, '');
  const n = parseFloat(s) * mult; return isFinite(n) && n > 0 ? Math.min(n, 1e15) : 0;
}
function updateFines() { const t = parseAmount($('fTurnover').value); $('f5').textContent = eur(Math.max(20e6, t * 0.04)); $('f4').textContent = eur(Math.max(10e6, t * 0.02)); }
$('fTurnover').addEventListener('input', updateFines);
$('fTurnover').addEventListener('blur', () => { const t = parseAmount($('fTurnover').value); $('fTurnover').value = t ? new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(t) : ''; });

/* --------------------------------- init --------------------------------- */
route();
checkApi();
if (SAMPLE_HTML) {
  const sample = analyseHtml(SAMPLE_HTML, 'https://shop.muster-baeckerei.example/', true);
  sampleReport = sample;
  if ($('heroPreview')) { if (!renderRecent()) { if (document.documentElement.dataset.demo === '1') renderReplay(sample); else renderPreview(sample); } } else renderPageReport(sample, { sample: true, quiet: true });
}
if (SAMPLE_CODE) { $('codeInput').value = SAMPLE_CODE; scanTexts([{ name: 'signup.jsx', text: SAMPLE_CODE }], true); }
renderAssess();
renderSteps();
const bs = store.get('breachStart', null); if (bs) $('brStart').value = toLocalInput(new Date(bs));
tick(); setInterval(tick, 1000);
selectGen(['banner', 'policy', 'impressum', 'dsar', 'cookies', 'ropa', 'dpa', 'monitor'].includes(document.documentElement.dataset.gen) ? document.documentElement.dataset.gen : 'banner');
updateFines();
}
