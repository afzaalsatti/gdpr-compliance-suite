// Builds the static, SEO-ready site into web/public/ from web/seo/template.html + web/seo/pages.js.
// Usage: node scripts/build-site.js   (set siteUrl in seo.config.json first)
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'web', 'public');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'seo.config.json'), 'utf8'));
const pages = require(path.join(ROOT, 'web', 'seo', 'pages.js'));
const template = fs.readFileSync(path.join(ROOT, 'web', 'seo', 'template.html'), 'utf8');
const LANDING = require(path.join(ROOT, 'web', 'seo', 'landing.js'));
const SITE = String(cfg.siteUrl || '').replace(/\/+$/, '');
const TODAY = new Date().toISOString().slice(0, 10);
const VIEWS = ['scan', 'code', 'assess', 'generate', 'breach', 'fines'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (p) => SITE + p;
const LEGAL = require('../web/seo/legal.js');
const byPath = Object.fromEntries(pages.concat(LEGAL.PAGES).map((p) => [p.path, p]));
const slug = (p) => (p.path === '/' ? 'home' : p.path.replace(/^\/|\/$/g, '').replace(/\//g, '-'));

// Static interface strings for German pages (dynamic results stay English for now).
const DE = [
  ['>Skip to content<', '>Zum Inhalt springen<'],
  ['aria-label="Tools"', 'aria-label="Werkzeuge"'],
  ['>Website</a>', '>Website</a>'], ['>Code</a>', '>Code</a>'],
  ['>Checklist</a>', '>Checkliste</a>'], ['>Templates</a>', '>Vorlagen</a>'],
  ['>Breach clock</a>', '>Datenpanne</a>'], ['>Fines</a>', '>Bußgelder</a>'],
  ['>Website address<', '>Website-Adresse<'],
  ['>Scan website</button>', '>Website prüfen</button>'],
  ['>Page source</label>', '>Seitenquelltext</label>'],
  ['placeholder="Open the page, press Ctrl+U (Cmd+Option+U on Mac), select all, copy, paste here."', 'placeholder="Seite öffnen, Strg+U drücken (Mac: Cmd+Alt+U), alles markieren, kopieren und hier einfügen."'],
  ['Page address <small>(optional, tells first- and third-party apart)</small>', 'Seitenadresse <small>(optional, trennt eigene und fremde Server)</small>'],
  ['>Check page source</button>', '>Quelltext prüfen</button>'],
  ['aria-label="Rules"', 'aria-label="Regeln"'],
  ['>EU rules</button>', '>EU-Regeln</button>'], ['>Germany and Austria</button>', '>Deutschland und Österreich</button>'],
  ['>Paste page source instead</button>', '>Stattdessen Quelltext einfügen</button>'],
  ['>File name<', '>Dateiname<'], ['>Add files<', '>Dateien hinzufügen<'], ['>Add folder<', '>Ordner hinzufügen<'],
  ['>Show\n', '>Anzeigen\n'], ['>everything</option>', '>alles</option>'], ['>low and above</option>', '>ab niedrig</option>'],
  ['>medium and above</option>', '>ab mittel</option>'], ['>high and above</option>', '>ab hoch</option>'],
  ['>Check code</button>', '>Code prüfen</button>'],
  ['>Not started</b>', '>Noch nicht begonnen</b>'], ['>Export action list</button>', '>Aufgabenliste exportieren</button>'], ['>Clear answers</button>', '>Antworten löschen</button>'],
  ['>Cookie banner</button>', '>Cookie-Banner</button>'], ['>Privacy policy</button>', '>Datenschutzerklärung</button>'],
  ['>Data request letter</button>', '>Auskunftsersuchen</button>'],
  ['>Cookie policy</button>', '>Cookie-Richtlinie</button>'], ['>Records of processing</button>', '>Verarbeitungsverzeichnis</button>'],
  ['>Processing agreement</button>', '>AV-Vertrag</button>'], ['>Monitoring</button>', '>Überwachung</button>'],
  ['> Check the whole site (up to <span id="siteMax">25</span> pages)</label>', '> Ganze Website prüfen (bis zu <span id="siteMax">25</span> Seiten)</label>'],
  ['> Include Google Consent Mode v2 (all four signals, "denied" until people agree)</label>', '> Google Consent Mode v2 einbauen (alle vier Signale auf „denied“, bis zugestimmt wird)</label>'],
  ['Company <input id="cCompany"', 'Unternehmen <input id="cCompany"'],
  ['Lists every cookie and service the check found, by category, with provider, purpose, lifetime and where the data goes. No limit on services. Link it from your banner and privacy policy.', 'Listet jedes gefundene Cookie und jeden Dienst nach Kategorie, mit Anbieter, Zweck, Speicherdauer und Empfängerland. Ohne Begrenzung der Dienste. Verlinken Sie sie im Banner und in der Datenschutzerklärung.'],
  ['Controller <input id="rController"', 'Verantwortlicher <input id="rController"'], ['Contact <input id="rContact"', 'Kontakt <input id="rContact"'], ['Data protection officer <input id="rDpo" placeholder="Optional"', 'Datenschutzbeauftragter <input id="rDpo" placeholder="Optional"'],
  ['Art. 30 GDPR asks most businesses to keep this record. The draft has one entry per website activity the check found, with recipients and transfers filled in.', 'Art. 30 DSGVO verlangt dieses Verzeichnis von den meisten Unternehmen. Der Entwurf enthält je Website-Tätigkeit einen Eintrag, Empfänger und Drittlandübermittlungen sind schon ausgefüllt.'],
  ['Controller (you) <input', 'Verantwortlicher (Sie) <input'], ['Processor (provider) <input id="aProcessor" placeholder="Web agency or host"', 'Auftragsverarbeiter (Dienstleister) <input id="aProcessor" placeholder="Webagentur oder Hoster"'],
  ['Service <input id="aService" placeholder="Website hosting and maintenance"', 'Leistung <input id="aService" placeholder="Hosting und Wartung der Website"'],
  ['Personal data <input id="aData" placeholder="Contact data, usage data, IP addresses"', 'Datenkategorien <input id="aData" placeholder="Kontaktdaten, Nutzungsdaten, IP-Adressen"'],
  ['Data subjects <input id="aSubjects" placeholder="Customers, website visitors"', 'Betroffene <input id="aSubjects" placeholder="Kunden, Website-Besucher"'],
  ['Sub-processors, one per line: Company | Service | Country</label>', 'Unterauftragsverarbeiter, einer pro Zeile: Unternehmen | Leistung | Land</label>'],
  ['Covers every point Art. 28(3) GDPR requires: instructions, confidentiality, security, sub-processors, support, deletion, audits and breach reporting.', 'Enthält alle Punkte, die Art. 28 Abs. 3 DSGVO verlangt: Weisungen, Vertraulichkeit, Sicherheit, Unterauftragsverarbeiter, Unterstützung, Löschung, Kontrollen und Meldung von Datenpannen.'],
  ['Website <input id="mUrl"', 'Website <input id="mUrl"'], ['How often <select', 'Wie oft <select'], ['>Weekly</option>', '>Wöchentlich</option>'], ['>Daily</option>', '>Täglich</option>'], ['>Monthly</option>', '>Monatlich</option>'],
  ['Pages per check <input', 'Seiten pro Prüfung <input'], ['Alert me when <select', 'Benachrichtigen, wenn <select'],
  ['>A new problem appears</option>', '>ein neues Problem auftaucht</option>'], ['>Any high or critical problem exists</option>', '>ein hohes oder kritisches Problem besteht</option>'], ['>Any critical problem exists</option>', '>ein kritisches Problem besteht</option>'],
  ['Checker repository <input', 'Repository des Prüfprogramms <input'],
  ["<li>Fork this project on GitHub and enter the fork's name above.</li>", '<li>Forken Sie dieses Projekt auf GitHub und tragen Sie oben den Namen des Forks ein.</li>'],
  ['<li>Save this file as <code>.github/workflows/gdpr-monitoring.yml</code> in any of your repositories (the fork works).</li>', '<li>Speichern Sie diese Datei als <code>.github/workflows/gdpr-monitoring.yml</code> in einem Ihrer Repositories (der Fork geht auch).</li>'],
  ['<li>GitHub runs it on schedule, keeps the report with each run and emails you when a run fails.</li>', '<li>GitHub führt die Prüfung nach Plan aus, speichert den Bericht bei jedem Lauf und schreibt Ihnen eine E-Mail, wenn ein Lauf fehlschlägt.</li>'],
  ['Language <select', 'Sprache <select'], ['Position <select', 'Position <select'], ['Button colour <input', 'Button-Farbe <input'],
  ['Privacy policy link <input', 'Link zur Datenschutzerklärung <input'], ['>Consent categories</legend>', '>Einwilligungskategorien</legend>'],
  ['> Analytics</label>', '> Statistik</label>'], ['> Functional</label>', '> Funktional</label>'], ['> External media</label>', '> Externe Medien</label>'],
  ['Reject and Accept look identical on purpose. Regulators treat a weaker Reject button as a dark pattern.', 'Ablehnen und Akzeptieren sehen absichtlich gleich aus. Aufsichtsbehörden werten einen schwächeren Ablehnen-Button als Dark Pattern.'],
  ['>How to add it to your site</summary>', '>So binden Sie den Banner ein</summary>'],
  ['>Output</b>', '>Ergebnis</b>'], ['>Copy</button>', '>Kopieren</button>'], ['>Download</button>', '>Herunterladen</button>'],
  ['Became aware at <input', 'Bekannt geworden am <input'], ['>Start now</button>', '>Jetzt starten</button>'], ['>Reset</button>', '>Zurücksetzen</button>'],
  ['Start the clock when you learn about the breach.', 'Starten Sie die Uhr, sobald Sie von der Datenpanne erfahren.'],
  ['>What to do</h2>', '>Was zu tun ist</h2>'], ['>Notification draft</h2>', '>Entwurf der Meldung</h2>'],
  ['>Write notification</button>', '>Meldung erstellen</button>'],
  ['Worldwide annual turnover of the previous year', 'Weltweiter Jahresumsatz des Vorjahres'],
  ['<span>Up to</span>', '<span>Bis zu</span>'],
  ['Breaking the core principles, legal basis, consent rules, people\'s rights or transfer rules. The higher of €20 M or 4 %.', 'Verstöße gegen Grundsätze, Rechtsgrundlagen, Einwilligung, Betroffenenrechte oder Drittlandregeln. Der höhere Wert aus 20 Mio. € oder 4 %.'],
  ['Failures in security, records, DPO, processors or privacy by design. The higher of €10 M or 2 %.', 'Mängel bei Sicherheit, Verzeichnis, Datenschutzbeauftragtem, Auftragsverarbeitung oder Privacy by Design. Der höhere Wert aus 10 Mio. € oder 2 %.'],
  ['Automated technical checks and templates, not legal advice. No cookies, no tracking, nothing is sent to third parties.', 'Automatische technische Prüfungen und Vorlagen, keine Rechtsberatung. Keine Cookies, kein Tracking, nichts geht an Dritte.'],
  ['>Read the GDPR</a>', '>DSGVO im Volltext</a>'],
  ['>Privacy policy</a>', '>Datenschutz</a>'], ['>Legal notice</a>', '>Impressum</a>'], ['>Security</a>', '>Sicherheit</a>'],
  ['>Downloads are blocked in this view. Copy the text and save it as', '>Downloads sind in dieser Ansicht gesperrt. Kopieren Sie den Text und speichern Sie ihn als'],
  ['>Close</button>', '>Schließen</button>'],
  ['Tip: <kbd>Ctrl</kbd> + <kbd>Enter</kbd> checks the source.', 'Tipp: <kbd>Strg</kbd> + <kbd>Enter</kbd> prüft den Quelltext.'],
  ['Press Ctrl and Enter to check the code.', 'Strg und Enter drücken, um den Code zu prüfen.'],
  ['aria-label="Colour theme: system" title="Colour theme"', 'aria-label="Farbschema: System" title="Farbschema"'],
  ['aria-label="Checklist progress"', 'aria-label="Fortschritt der Checkliste"'],
  ['aria-label="Time used of 72 hours"', 'aria-label="Verstrichene Zeit von 72 Stunden"'],
  ['> Also check German and Austrian rules (Impressum)</label>', '> Auch deutsche und österreichische Regeln prüfen (Impressum)</label>'],
  ['> Show only open questions</label>', '> Nur offene Fragen zeigen</label>'],
  ['aria-label="Output format"', 'aria-label="Ausgabeformat"'], ['data-mode="preview" aria-checked="true">Preview<', 'data-mode="preview" aria-checked="true">Vorschau<'],
  ['aria-label="Document preview"', 'aria-label="Dokumentvorschau"'],
  ['<span class="sr">Menu: </span><span id="menuCurrent">Website</span>', '<span class="sr">Menü: </span><span id="menuCurrent">Website</span>']
];

const UI = {
  en: { tools: 'Free GDPR tools', faq: 'Questions and answers', install: 'Also available as', chrome: 'Chrome extension', vscode: 'VS Code extension', openvsx: 'Cursor extension (Open VSX)', source: 'Source code', twin: 'Deutsch', home: 'Home' },
  de: { tools: 'Kostenlose DSGVO-Werkzeuge', faq: 'Fragen und Antworten', install: 'Auch erhältlich als', chrome: 'Chrome-Erweiterung', vscode: 'VS-Code-Erweiterung', openvsx: 'Cursor-Erweiterung (Open VSX)', source: 'Quellcode', twin: 'English', home: 'Startseite' }
};

function head(p) {
  const twin = byPath[p.twin];
  const en = p.lang === 'en' ? p : twin; const de = p.lang === 'de' ? p : twin;
  const og = fs.existsSync(path.join(OUT, 'og', slug(p) + '.png')) ? 'og/' + slug(p) + '.png' : 'og/home.png';
  const home = pages.find((x) => x.lang === p.lang && x.view === 'scan' && (x.path === '/' || x.path === '/de/'));
  const graph = [
    { '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: cfg.siteName, inLanguage: ['en', 'de'] },
    {
      '@type': 'WebApplication', '@id': abs(p.path) + '#app', name: cfg.siteName + ': ' + p.name, url: abs(p.path), description: p.description,
      applicationCategory: 'SecurityApplication', operatingSystem: 'Any (web browser)', inLanguage: p.lang, isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, license: 'https://opensource.org/licenses/MIT',
      ...(cfg.githubRepo ? { codeRepository: cfg.githubRepo } : {})
    },
    { '@type': 'WebPage', '@id': abs(p.path), url: abs(p.path), name: p.title, description: p.description, inLanguage: p.lang, isPartOf: { '@id': abs('/#website') }, dateModified: TODAY, primaryImageOfPage: abs('/' + og) }
  ];
  if (p !== home) graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: UI[p.lang].home, item: abs(home.path) }, { '@type': 'ListItem', position: 2, name: p.name, item: abs(p.path) }] });
  if (p.faq && p.faq.length) graph.push({ '@type': 'FAQPage', '@id': abs(p.path) + '#faq', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  if (p.path === '/' && (cfg.chromeWebStoreUrl || cfg.vscodeMarketplaceUrl || cfg.openVsxUrl)) {
    if (cfg.chromeWebStoreUrl) graph.push({ '@type': 'SoftwareApplication', name: 'GDPR & Cookie Checker (Chrome extension)', applicationCategory: 'BrowserApplication', operatingSystem: 'Chrome', url: cfg.chromeWebStoreUrl, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } });
    if (cfg.vscodeMarketplaceUrl) graph.push({ '@type': 'SoftwareApplication', name: 'GDPR & DSGVO Checker (VS Code extension)', applicationCategory: 'DeveloperApplication', operatingSystem: 'Windows, macOS, Linux', url: cfg.vscodeMarketplaceUrl, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } });
  }
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<link rel="canonical" href="${abs(p.path)}">`,
    `<link rel="alternate" hreflang="en" href="${abs(en.path)}">`,
    `<link rel="alternate" hreflang="de" href="${abs(de.path)}">`,
    `<link rel="alternate" hreflang="x-default" href="${abs(en.path)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(cfg.siteName)}">`,
    `<meta property="og:title" content="${esc(p.title)}">`,
    `<meta property="og:description" content="${esc(p.description)}">`,
    `<meta property="og:url" content="${abs(p.path)}">`,
    `<meta property="og:locale" content="${p.lang === 'de' ? 'de_DE' : 'en_GB'}">`,
    `<meta property="og:locale:alternate" content="${p.lang === 'de' ? 'en_GB' : 'de_DE'}">`,
    `<meta property="og:image" content="${abs('/' + og)}">`,
    `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(p.h1)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    cfg.twitterHandle ? `<meta name="twitter:site" content="${esc(cfg.twitterHandle)}">` : '',
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`
  ].filter(Boolean).map((l) => '  ' + l).join('\n').trimStart();
}

function aboutBlock(p, rootPrefix) {
  const t = UI[p.lang];
  const parts = ['<section class="about" aria-labelledby="about-h0">'];
  p.about.forEach(([h, txt], i) => parts.push(`  <h2${i === 0 ? ' id="about-h0"' : ''}>${esc(h)}</h2>`, `  <p>${esc(txt)}</p>`));
  if (p.faq && p.faq.length) {
    parts.push(`  <h2>${esc(t.faq)}</h2>`, '  <div class="faq">');
    p.faq.forEach(([q, a]) => parts.push(`    <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`));
    parts.push('  </div>');
  }
  const installs = [[cfg.chromeWebStoreUrl, t.chrome], [cfg.openVsxUrl, t.openvsx], [cfg.vscodeMarketplaceUrl, t.vscode], [cfg.githubRepo, t.source]].filter(([u]) => u);
  if (installs.length) parts.push(`  <p class="installs">${esc(t.install)}: ${installs.map(([u, l]) => `<a href="${esc(u)}" rel="noopener">${esc(l)}</a>`).join(', ')}</p>`);
  parts.push('</section>');
  void rootPrefix;
  return parts.join('\n      ');
}

function linksBlock(p, rootPrefix) {
  const t = UI[p.lang];
  const list = pages.filter((x) => x.lang === p.lang);
  const href = (x) => rootPrefix + (x.path === '/' ? '' : x.path.replace(/^\//, ''));
  return `<nav class="sitelinks" aria-label="${esc(t.tools)}"><h2>${esc(t.tools)}</h2><ul>${list.map((x) => `<li><a href="${href(x) || './'}"${x === p ? ' aria-current="page"' : ''}>${esc(x.name)}</a></li>`).join('')}</ul></nav>`;
}

const ICONS = {
  globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
  browser: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01"/><path d="M13 13l2 2 4-4"/></svg>',
  code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/></svg>'
};

function landingBlock(p, rootPrefix) {
  const L = LANDING[p.lang];
  const link = (href, text, cls) => `<a class="${cls || 'btn'}" href="${esc(href)}">${esc(text)}</a>`;
  const tools = L.tools.items.map((it) => {
    let ctas = '';
    if (it.href) ctas = link(it.href, it.cta, 'btn primary');
    else if (cfg[it.key]) ctas = `<a class="btn primary" href="${esc(cfg[it.key])}" rel="noopener">${esc(it.cta)}</a>` + (it.altKey && cfg[it.altKey] ? ` <a class="btn" href="${esc(cfg[it.altKey])}" rel="noopener">${esc(it.ctaAlt)}</a>` : '');
    else if (it.fallback) ctas = link(rootPrefix + it.fallback, it.ctaSoon, 'btn');
    else ctas = `<span class="soon">${esc(it.ctaSoon)}</span>`;
    return `<li><span class="ico">${ICONS[it.icon]}</span><h3>${esc(it.name)}</h3><p>${esc(it.text)}</p><div class="row tight">${ctas}</div></li>`;
  }).join('');
  const checks = L.checks.items.map(([h, t, href]) => `<li><h3>${href ? `<a href="${esc(rootPrefix + href)}">${esc(h)}</a>` : esc(h)}</h3><p>${esc(t)}</p></li>`).join('');
  const steps = L.how.steps.map(([h, t]) => `<li><h3>${esc(h)}</h3><p>${esc(t)}</p></li>`).join('');
  const table = `<div class="scroll"><table class="compare"><thead><tr>${L.compare.cols.map((c, i) => `<th scope="col"${i === 1 ? ' class="us"' : ''}>${c ? esc(c) : '<span class="sr">' + (p.lang === 'de' ? 'Merkmal' : 'Feature') + '</span>'}</th>`).join('')}</tr></thead><tbody>${L.compare.rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td class="us" data-l="GDPR Check"><span class="free">${p.lang === 'de' ? 'Kostenlos' : 'Free'}</span> ${esc(r[1])}</td><td data-l="${esc(L.compare.cols[2])}">${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="landing">
      <section class="band-sec paid" aria-labelledby="l-compare"><h2 id="l-compare">${esc(L.compare.title)}</h2><p class="lead">${esc(L.compare.lead)}</p>${table}<p class="foot-note">${esc(L.compare.foot)}</p></section>
      <section class="band-sec" id="tools" aria-labelledby="l-tools"><h2 id="l-tools">${esc(L.tools.title)}</h2><p class="lead">${esc(L.tools.lead)}</p><ul class="tools">${tools}</ul><p class="cli">${esc(L.tools.cli)} <code>gdpr-check code . --fail-on high</code></p></section>
      <section class="band-sec" aria-labelledby="l-checks"><h2 id="l-checks">${esc(L.checks.title)}</h2><ul class="checks">${checks}</ul></section>
      <section class="band-sec" aria-labelledby="l-how"><h2 id="l-how">${esc(L.how.title)}</h2><ol class="how">${steps}</ol></section>

      </div>`;
}

function ctaBlock(p, rootPrefix) {
  const L = LANDING[p.lang].cta;
  const href = p.view === 'scan' ? '#scanbox' : rootPrefix + (p.lang === 'de' ? 'de/' : '') + '#scanbox';
  return `<aside class="cta-band" aria-labelledby="cta-title"><div class="wrap"><h2 id="cta-title">${esc(L.title)}</h2><p>${esc(L.text)}</p><a class="btn gold" href="${esc(href)}" data-scan-cta>${esc(L.button)}</a></div></aside>`;
}

function render(p) {
  const depth = p.path.split('/').filter(Boolean).length;
  const rootPrefix = depth ? '../'.repeat(depth) : '';
  const twin = byPath[p.twin];
  const twinHref = rootPrefix + (twin.path === '/' ? '' : twin.path.replace(/^\//, '')) || './';
  const home = rootPrefix + (p.lang === 'de' ? 'de/' : '') || './';
  let html = template;
  if (p.lang === 'de') for (const [a, b] of DE) html = html.split(a).join(b);
  html = html
    .replace('<!-- SEO:HEAD -->', head(p))
    .replace(/{{root}}/g, rootPrefix).replace(/{{lang}}/g, p.lang).replace(/{{view}}/g, p.view).replace(/{{gen}}/g, p.gen || '')
    .replace(/{{home}}/g, home || './').replace(/{{twinHref}}/g, twinHref).replace(/{{twinLang}}/g, twin.lang).replace(/{{twinLabel}}/g, UI[p.lang].twin)
    .replace('<!-- SEO:LINKS -->', linksBlock(p, rootPrefix))
    .replace('<!-- SEO:CTA -->', ctaBlock(p, rootPrefix))
    .replace(/{{chromeUrl}}/g, esc(cfg.chromeWebStoreUrl || ''))
    .replace(/{{privacyHref}}/g, rootPrefix + (p.lang === 'de' ? 'de/datenschutz/' : 'privacy/')).replace(/{{imprintHref}}/g, rootPrefix + (p.lang === 'de' ? 'de/impressum/' : 'legal-notice/'))
    .replace(/{{demo}}/g, p.demo ? '1' : '').replace(/{{githubRepo}}/g, esc(cfg.githubRepo || ''))
    .replace(/{{toolsHref}}/g, (rootPrefix + (p.lang === 'de' ? 'de/' : '')) + '#tools')
    .replace(/<ul class="trust">[\s\S]*?<\/ul>/, '<ul class="trust">' + LANDING[p.lang].trust.map((t) => `<li>${esc(t)}</li>`).join('') + '</ul>')
    .replace('<aside class="hero-preview" id="heroPreview" aria-label="Example report">', `<aside class="hero-preview" id="heroPreview" aria-label="${esc(LANDING[p.lang].previewLabel)}" data-label="${esc(LANDING[p.lang].previewLabel)}" data-open="${esc(LANDING[p.lang].previewOpen)}">`)
    .replace('<!-- SEO:LANDING -->', (p.path === '/' || p.path === '/de/') ? landingBlock(p, rootPrefix) : '');
  for (const v of VIEWS) {
    const re = new RegExp(`(<section id="v-${v}" class="view"[^>]*?)( hidden)?>([\\s\\S]*?)</section>`);
    html = html.replace(re, (m, open, _h, body) => {
      if (v === p.view) {
        body = body.replace(/<h1 id="(h-[a-z]+)">[\s\S]*?<\/h1>/, `<h1 id="$1">${esc(p.h1)}</h1>`)
          .replace(/<p class="lead">[\s\S]*?<\/p>/, `<p class="lead">${esc(p.lead)}</p>`)
          .replace(`<!-- SEO:ABOUT:${v} -->`, aboutBlock(p, rootPrefix));
        return `${open}>${body}</section>`;
      }
      body = body.replace(/<h1 id="(h-[a-z]+)">([\s\S]*?)<\/h1>/, '<h2 class="h1" id="$1">$2</h2>').replace(`<!-- SEO:ABOUT:${v} -->`, '');
      return `${open} hidden>${body}</section>`;
    });
  }
  return '<!-- Generated by scripts/build-site.js from web/seo/template.html. Edit the template, not this file. -->\n' + html;
}

// ---------------------------------------------------------------- write
const written = [];
for (const p of pages) {
  const file = path.join(OUT, p.path, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, render(p));
  written.push(p.path);
}

// privacy policy and legal notice: content pages without the tool scripts
const OP = cfg.operator || {};
const missingOp = ['name', 'address', 'email'].filter((k) => !OP[k]);
if (missingOp.length) console.warn('  ! seo.config.json operator.' + missingOp.join(', operator.') + ' empty: the legal notice and privacy policy show placeholders');
for (const lp of LEGAL.PAGES) {
  const base = pages.find((x) => x.path === (lp.lang === 'de' ? '/de/' : '/'));
  const p = Object.assign({}, base, lp, { view: 'legal', about: [], faq: [], demo: false, gen: '' });
  const body = lp.kind === 'privacy' ? LEGAL.privacy(lp.lang, OP, TODAY) : LEGAL.imprint(lp.lang, OP);
  let html = render(p)
    .replace(/<main id="main" class="wrap">[\s\S]*<\/main>/, `<main id="main" class="wrap legal" tabindex="-1"><article><h1>${esc(lp.h1)}</h1>${body}</article></main>`)
    .replace(/<aside class="cta-band"[\s\S]*?<\/aside>/, '')
    .replace(/\s*<script src="[^"]*(gdpr-core|samples|app)\.js"><\/script>/g, '')
    .replace('</body>', `  <script src="${'../'.repeat(lp.path.split('/').filter(Boolean).length)}site.js"></script>\n</body>`)
    .replace(/<a href="([^"]*)" class="on"/g, '<a href="$1"')
    .replace(/<a ([^>]*)aria-current="page"([^>]*)>/g, '<a $1$2>');
  const file = path.join(OUT, lp.path, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

// security.txt (RFC 9116)
fs.mkdirSync(path.join(OUT, '.well-known'), { recursive: true });
const secContact = OP.securityContact || OP.email;
const expires = new Date(Date.now() + 180 * 86400000).toISOString().replace(/\.\d+Z$/, 'Z');
fs.writeFileSync(path.join(OUT, '.well-known', 'security.txt'), [
  secContact ? 'Contact: ' + (/^https?:|^mailto:/.test(secContact) ? secContact : 'mailto:' + secContact) : '# Contact: mailto:security@example.com  (set operator.securityContact in seo.config.json)',
  'Expires: ' + expires,
  'Preferred-Languages: en, de',
  'Canonical: ' + abs('/.well-known/security.txt'),
  'Policy: ' + (cfg.githubRepo ? 'https://github.com/' + cfg.githubRepo + '/blob/main/SECURITY.md' : abs('/privacy/#p10'))
].join('\n') + '\n');

// 404 page: home page, noindex
const notFound = render(Object.assign({}, pages[0], { demo: false, path: '/', title: 'Page not found | GDPR Check', h1: 'Page not found', lead: 'This address does not exist. The website scanner is below, and every tool is linked at the bottom of the page.' }))
  .replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex">')
  .replace(/<link rel="canonical"[^>]*>\n\s*/, '')
  .replace(/\s*<link rel="alternate" hreflang[^>]*>/g, '')
  .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
fs.writeFileSync(path.join(OUT, '404.html'), notFound.replace(/(href|src)="(?!https?:|#|\/|data:)([^"]*)"/g, (m, a, v) => `${a}="/${v.replace(/^\.\//, '')}"`).replace('data-root=""', 'data-root="/"'));

// sitemap with hreflang alternates
const urls = pages.map((p) => {
  const twin = byPath[p.twin]; const en = p.lang === 'en' ? p : twin; const de = p.lang === 'de' ? p : twin;
  return `  <url>\n    <loc>${abs(p.path)}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <xhtml:link rel="alternate" hreflang="en" href="${abs(en.path)}"/>\n    <xhtml:link rel="alternate" hreflang="de" href="${abs(de.path)}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(en.path)}"/>\n  </url>`;
});
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${abs('/sitemap.xml')}\n`);
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: 'GDPR Check', short_name: 'GDPR Check', description: pages[0].description, start_url: '/', scope: '/', display: 'standalone',
  background_color: '#ffffff', theme_color: '#0e4a55', lang: 'en',
  icons: [{ src: '/logo.png', sizes: '96x96', type: 'image/png' }, { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }]
}, null, 2));

// host the extension README images on the site (used by scripts/package-vscode.js)
const vsImg = path.join(ROOT, 'vscode-extension', 'images');
fs.mkdirSync(path.join(OUT, 'assets', 'vscode', 'images'), { recursive: true });
for (const f of fs.readdirSync(vsImg)) if (f.endsWith('.png')) fs.copyFileSync(path.join(vsImg, f), path.join(OUT, 'assets', 'vscode', 'images', f));

// sanity checks
const problems = [];
for (const p of pages) {
  if (p.title.length > 60) problems.push(`${p.path}: title ${p.title.length} chars`);
  if (p.description.length > 160) problems.push(`${p.path}: description ${p.description.length} chars`);
  if (!byPath[p.twin] || byPath[p.twin].twin !== p.path) problems.push(`${p.path}: twin mismatch`);
}
const titles = pages.map((p) => p.title); if (new Set(titles).size !== titles.length) problems.push('duplicate titles');
if (/example\.com/.test(SITE)) problems.push('siteUrl in seo.config.json is still the placeholder ' + SITE);
console.log('Built ' + written.length + ' pages + 404, sitemap.xml, robots.txt, manifest.webmanifest');
problems.forEach((x) => console.warn('  ! ' + x));
