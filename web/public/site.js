/* Small script for content pages (privacy policy, legal notice): theme, phone menu, and the
   "delete my data" controls. No network requests, no third parties. */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const de = document.documentElement.lang === 'de';
  const KEY = 'gdprcheck:';
  const get = (k, d) => { try { const v = localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };

  // theme: system → light → dark
  const THEMES = ['system', 'light', 'dark'];
  const label = (t) => (de ? 'Farbschema: ' + { system: 'System', light: 'Hell', dark: 'Dunkel' }[t] : 'Colour theme: ' + t);
  function apply(t) {
    if (t === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    const b = $('themeBtn'); if (b) { b.setAttribute('aria-label', label(t)); b.title = label(t); b.dataset.label = label(t); }
  }
  apply(get('theme', 'system'));
  if ($('themeBtn')) $('themeBtn').addEventListener('click', () => { const next = THEMES[(THEMES.indexOf(get('theme', 'system')) + 1) % 3]; set('theme', next); apply(next); });

  // phone menu
  const band = document.querySelector('.band-top'); const btn = $('menuBtn');
  if (band && btn) {
    const cur = document.querySelector('#nav a.on'); if (cur && $('menuCurrent')) $('menuCurrent').textContent = cur.textContent;
    const open = (o, focusBtn) => { band.classList.toggle('open', o); btn.setAttribute('aria-expanded', String(o)); if (!o && focusBtn) btn.focus(); };
    btn.addEventListener('click', () => open(!band.classList.contains('open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && band.classList.contains('open')) open(false, true); });
    document.addEventListener('click', (e) => { if (band.classList.contains('open') && !band.contains(e.target)) open(false); });
  }

  // privacy controls
  const status = (msg) => { const s = $('clearStatus'); if (s) s.textContent = msg; };
  if ($('clearData')) {
    $('clearData').addEventListener('click', () => {
      try { Object.keys(localStorage).filter((k) => k.startsWith(KEY)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
      try { sessionStorage.clear(); } catch (e) { /* ignore */ }
      apply('system'); if ($('keepHistory')) $('keepHistory').checked = true;
      status(de ? 'Erledigt: Alle Daten dieser Website in Ihrem Browser sind gelöscht.' : 'Done: all data this site stored in your browser is deleted.');
    });
  }
  if ($('keepHistory')) {
    $('keepHistory').checked = get('keepHistory', true) !== false;
    $('keepHistory').addEventListener('change', () => {
      const on = $('keepHistory').checked; set('keepHistory', on);
      if (!on) { try { localStorage.removeItem(KEY + 'history'); } catch (e) { /* ignore */ } }
      status(on ? (de ? 'Letzte Prüfungen werden gespeichert.' : 'Recent checks will be kept.') : (de ? 'Letzte Prüfungen werden nicht mehr gespeichert und sind gelöscht.' : 'Recent checks are no longer kept and have been deleted.'));
    });
  }
})();
