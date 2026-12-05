// Privacy policy and legal notice (Impressum) for this project's own website, in English and German.
// Operator details come from seo.config.json → "operator". Rendered by scripts/build-site.js.
// Keep this text in step with what the code actually does (see SECURITY.md → "Data flows").
'use strict';

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ph = (v, label) => (v ? esc(v) : '<mark class="todo">[' + esc(label) + ']</mark>');
const lines = (v, label) => (v ? esc(v).replace(/\n/g, '<br>') : ph('', label));

function storageTable(de) {
  const rows = de ? [
    ['theme', 'Gewähltes Farbschema (hell, dunkel, System)'],
    ['region', 'Ob deutsche und österreichische Regeln mitgeprüft werden'],
    ['history', 'Ihre letzten Prüfungen: Website-Adresse, Note, Punktzahl, Datum. Höchstens 20 Websites, Einträge älter als 90 Tage werden gelöscht. Abschaltbar.'],
    ['assess', 'Ihre Antworten in der Checkliste'],
    ['brand', '„Erstellt von / für“ auf Kundenberichten, falls ausgefüllt'],
    ['breachStart, breachSteps', 'Startzeit und erledigte Schritte der Datenpannen-Uhr'],
    ['keepHistory', 'Ob die letzten Prüfungen gespeichert werden sollen']
  ] : [
    ['theme', 'Colour theme you chose (light, dark, system)'],
    ['region', 'Whether German and Austrian rules are checked too'],
    ['history', 'Your recent checks: website address, grade, score, date. At most 20 websites; entries older than 90 days are deleted. Can be switched off.'],
    ['assess', 'Your answers in the checklist'],
    ['brand', '"Prepared by / for" on client reports, if you filled it in'],
    ['breachStart, breachSteps', 'Start time and completed steps of the breach clock'],
    ['keepHistory', 'Whether recent checks should be kept']
  ];
  return '<div class="scroll"><table class="stack"><thead><tr><th scope="col">' + (de ? 'Eintrag (Präfix gdprcheck:)' : 'Entry (prefix gdprcheck:)') + '</th><th scope="col">' + (de ? 'Inhalt und Zweck' : 'Content and purpose') + '</th></tr></thead><tbody>' +
    rows.map(([k, v]) => '<tr><td><code>' + esc(k) + '</code></td><td>' + esc(v) + '</td></tr>').join('') + '</tbody></table></div>';
}

function privacy(lang, op, updated) {
  const de = lang === 'de';
  const ctrl = '<p>' + ph(op.name, de ? 'Name oder Firma' : 'Name or company') + '<br>' + lines(op.address, de ? 'Anschrift' : 'Postal address') + '<br>' + (de ? 'E-Mail: ' : 'Email: ') + (op.email ? '<a href="mailto:' + esc(op.email) + '">' + esc(op.email) + '</a>' : ph('', 'E-Mail')) + '</p>';
  const host = op.hosting ? esc(op.hosting) : ph('', de ? 'Hosting-Anbieter, Sitz' : 'Hosting provider, location');
  if (de) return `
<p class="lead">Kurz gesagt: Diese Website setzt keine Cookies, nutzt kein Tracking und keine Statistikdienste und lädt nichts von fremden Servern. Was Sie in die Werkzeuge einfügen, verlässt Ihren Browser nicht.</p>
<h2 id="p1">1. Verantwortlicher</h2>${ctrl}
${op.dpo ? '<p>Datenschutzbeauftragter: ' + esc(op.dpo) + '</p>' : ''}
<h2 id="p2">2. Beim Besuch dieser Website</h2>
<p>Beim Aufruf einer Seite übermittelt Ihr Browser technisch notwendige Daten: IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser und Betriebssystem. Unser Server führt <strong>kein Zugriffsprotokoll</strong>. Um Missbrauch zu verhindern, hält er einen mit einem Zufallswert gebildeten Hashwert Ihrer IP-Adresse (bei IPv6 nur das /64-Netz) höchstens 10 Minuten im Arbeitsspeicher. Dieser Wert wird nie gespeichert und geht bei jedem Neustart verloren.</p>
<p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Unser berechtigtes Interesse ist ein sicherer und für alle verfügbarer Dienst.</p>
<p>Gehostet wird die Website bei: ${host}. Der Anbieter verarbeitet Verbindungsdaten in unserem Auftrag auf Grundlage eines Vertrags nach Art. 28 DSGVO.${op.hostingLogs ? ' ' + esc(op.hostingLogs) : ''}</p>
<p>Schriften, Bilder und Skripte liegen auf unserem Server. Es werden keine Inhalte von Google, CDNs oder anderen Dritten geladen.</p>
<h2 id="p3">3. Prüfung einer Website-Adresse</h2>
<p>Wenn Sie eine Adresse prüfen lassen, sendet Ihr Browser diese Adresse an unseren Server. Er ruft die Seite (bei „Ganze Website prüfen“ bis zu 25 Seiten, dazu robots.txt und sitemap.xml) einmal ab, wertet sie im Arbeitsspeicher aus und schickt Ihnen das Ergebnis. <strong>Weder die Adresse noch der Seiteninhalt noch das Ergebnis werden gespeichert.</strong> Sperren in der robots.txt der geprüften Website beachten wir bei der Prüfung mehrerer Seiten.</p>
<p>Geprüfte Seiten können personenbezogene Daten Dritter enthalten, etwa Namen in einem Impressum. Sie werden nur für die Dauer der Auswertung verarbeitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO: Sie fordern die Prüfung an, und das Interesse an datenschutzkonformen Websites überwiegt bei öffentlich abrufbaren Seiten.</p>
<h2 id="p4">4. Werkzeuge, die nur in Ihrem Browser laufen</h2>
<p>Eingefügter Quelltext, die Code-Prüfung, die Checkliste, alle Vorlagen, die Datenpannen-Uhr und der Bußgeldrechner arbeiten vollständig in Ihrem Browser. Diese Daten werden nicht an uns oder Dritte übertragen.</p>
<h2 id="p5">5. Daten in Ihrem Browser (Local Storage)</h2>
<p>Damit Einstellungen und Ihre Arbeit erhalten bleiben, speichert die Website folgende Einträge im Local Storage Ihres Browsers. Sie werden nie an uns übertragen. Wir setzen keine Cookies.</p>
${storageTable(true)}
<p>Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG: Die Speicherung ist unbedingt erforderlich, damit die von Ihnen genutzten Funktionen arbeiten. Die Einträge bleiben, bis Sie sie löschen.</p>
<p><button type="button" class="btn" id="clearData">Alle Daten dieser Website in Ihrem Browser löschen</button> <label class="inline small-check"><input type="checkbox" id="keepHistory" checked> Letzte Prüfungen speichern</label></p>
<p class="status" id="clearStatus" role="status"></p>
<h2 id="p6">6. Chrome-Erweiterung</h2>
<p>Die Erweiterung prüft die Website im aktiven Tab <strong>ausschließlich lokal in Ihrem Browser</strong>. Dafür liest sie den Seitenaufbau, die Cookies der Website und der von ihr geladenen fremden Server sowie die Adressen der Netzwerkanfragen des Tabs. Das Anfrageprotokoll liegt im Sitzungsspeicher des Browsers und wird gelöscht, wenn Sie den Tab oder den Browser schließen. Die gewählte Region wird im lokalen Speicher der Erweiterung abgelegt.</p>
<p>„Frisch prüfen“ löscht nach Ihrer Bestätigung Cookies und Website-Daten nur der geprüften Website in Ihrem Browser und lädt sie neu. Die Erweiterung sendet keine Daten an uns oder Dritte und enthält keine Statistik oder Werbung.</p>
<h2 id="p7">7. Cursor-/VS-Code-Erweiterung und Kommandozeile</h2>
<p>Beide laufen auf Ihrem Rechner und senden keine Telemetrie. Die Kommandozeile ruft nur die Adressen ab, die Sie mit „url“ oder „site“ angeben.</p>
<h2 id="p8">8. Empfänger und Drittländer</h2>
<p>Außer dem Hosting-Anbieter erhält niemand Daten. Eine Übermittlung in Länder außerhalb der EU bzw. des EWR findet nicht statt${op.hostingCountry && !/^(DE|EU|EWR|EEA|AT|NL|FI|FR|IE)$/i.test(op.hostingCountry) ? ', außer durch den Hosting-Anbieter (' + esc(op.hostingCountry) + ')' : ''}.</p>
<h2 id="p9">9. Ihre Rechte</h2>
<p>Sie haben das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und <strong>Widerspruch gegen Verarbeitungen nach Art. 6 Abs. 1 lit. f (Art. 21 DSGVO)</strong>. Da wir keine Daten speichern, die Sie identifizieren, können wir Sie in der Regel nicht zuordnen (Art. 11 DSGVO). Schreiben Sie uns trotzdem jederzeit.</p>
<p>Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei: ${op.authority ? esc(op.authority) : ph('', 'zuständige Aufsichtsbehörde')}.</p>
<h2 id="p10">10. Sicherheit</h2>
<p>Die Verbindung ist per TLS verschlüsselt. Eine strenge Content-Security-Policy verhindert das Ausführen fremder Skripte. Sicherheitslücken melden Sie bitte wie in <a href="/.well-known/security.txt">security.txt</a> beschrieben.</p>
<p>Eine automatisierte Entscheidungsfindung oder ein Profiling findet nicht statt.</p>
<p class="hint">Stand: ${esc(updated)}</p>`;

  return `
<p class="lead">In short: this website sets no cookies, uses no tracking or analytics and loads nothing from other companies' servers. Whatever you paste into the tools stays in your browser.</p>
<h2 id="p1">1. Who is responsible</h2>${ctrl}
${op.dpo ? '<p>Data protection officer: ' + esc(op.dpo) + '</p>' : ''}
<h2 id="p2">2. When you visit this website</h2>
<p>When you open a page, your browser sends technical data: IP address, time, the page requested, browser and operating system. Our server keeps <strong>no access log</strong>. To prevent abuse, it holds a salted hash of your IP address (for IPv6, only the /64 network) in memory for at most 10 minutes. It is never written to disk and is lost on every restart.</p>
<p>The legal basis is Art. 6(1)(f) GDPR. Our legitimate interest is keeping the service secure and available to everyone.</p>
<p>The website is hosted by: ${host}. The host processes connection data on our behalf under an agreement according to Art. 28 GDPR.${op.hostingLogs ? ' ' + esc(op.hostingLogs) : ''}</p>
<p>Fonts, images and scripts are served from our own server. Nothing is loaded from Google, CDNs or any other third party.</p>
<h2 id="p3">3. Checking a website address</h2>
<p>When you check an address, your browser sends it to our server. The server loads that page once (up to 25 pages for "Check the whole site", plus robots.txt and sitemap.xml), analyses it in memory and returns the result to you. <strong>The address, the page content and the result are not stored.</strong> When checking several pages, we follow the checked site's robots.txt.</p>
<p>Checked pages can contain personal data of other people, such as names in a legal notice. It is processed only for the duration of the analysis. The legal basis is Art. 6(1)(f) GDPR: you request the check, and for publicly available pages the interest in privacy-compliant websites prevails.</p>
<h2 id="p4">4. Tools that run only in your browser</h2>
<p>Pasted page source, the code check, the checklist, all templates, the breach clock and the fine calculator run entirely in your browser. This data is not sent to us or anyone else.</p>
<h2 id="p5">5. Data kept in your browser (local storage)</h2>
<p>To keep your settings and work, the website stores these entries in your browser's local storage. They are never sent to us. We set no cookies.</p>
${storageTable(false)}
<p>The legal basis is § 25(2) no. 2 TDDDG (Germany) and Art. 5(3) ePrivacy Directive: storing them is strictly necessary for the features you use. They stay until you delete them.</p>
<p><button type="button" class="btn" id="clearData">Delete all data this site stored in your browser</button> <label class="inline small-check"><input type="checkbox" id="keepHistory" checked> Keep my recent checks</label></p>
<p class="status" id="clearStatus" role="status"></p>
<h2 id="p6">6. Chrome extension</h2>
<p>The extension checks the website in the active tab <strong>entirely inside your browser</strong>. To do so it reads the page structure, the cookies of that site and of the third-party servers it loads, and the addresses of the tab's network requests. The request log lives in the browser's session storage and is deleted when you close the tab or the browser. The region you choose is kept in the extension's local storage.</p>
<p>"Fresh scan" deletes, after you confirm, the cookies and site data of the checked site only, in your browser, and reloads it. The extension sends no data to us or anyone else and contains no analytics or advertising.</p>
<h2 id="p7">7. Cursor / VS Code extension and command line</h2>
<p>Both run on your computer and send no telemetry. The command line only loads the addresses you give to "url" or "site".</p>
<h2 id="p8">8. Recipients and transfers</h2>
<p>Apart from the hosting provider, nobody receives data. There is no transfer to countries outside the EU/EEA${op.hostingCountry && !/^(DE|EU|EEA|AT|NL|FI|FR|IE)$/i.test(op.hostingCountry) ? ', except by the hosting provider (' + esc(op.hostingCountry) + ')' : ''}.</p>
<h2 id="p9">9. Your rights</h2>
<p>You have the right of access (Art. 15), rectification (Art. 16), erasure (Art. 17), restriction (Art. 18), data portability (Art. 20) and <strong>to object to processing based on Art. 6(1)(f) (Art. 21 GDPR)</strong>. As we store nothing that identifies you, we usually cannot link any data to you (Art. 11 GDPR). You can still write to us at any time.</p>
<p>You can complain to a data protection supervisory authority, for example: ${op.authority ? esc(op.authority) : ph('', 'competent supervisory authority')}.</p>
<h2 id="p10">10. Security</h2>
<p>Connections are encrypted with TLS. A strict Content Security Policy stops foreign scripts from running. Please report vulnerabilities as described in <a href="/.well-known/security.txt">security.txt</a>.</p>
<p>There is no automated decision-making or profiling.</p>
<p class="hint">Last updated: ${esc(updated)}</p>`;
}

function imprint(lang, op) {
  const de = lang === 'de';
  const row = (label, v, ph1) => (v || ph1 ? '<p><strong>' + esc(label) + '</strong><br>' + (v ? esc(v).replace(/\n/g, '<br>') : ph('', ph1)) + '</p>' : '');
  if (de) return `
<p class="lead">Angaben gemäß § 5 DDG.</p>
${row('Anbieter', [op.name, op.address].filter(Boolean).join('\n'), !op.name ? 'Name oder Firma, Anschrift' : '')}
${row('Vertreten durch', op.representative, '')}
${row('Kontakt', [op.email && 'E-Mail: ' + op.email, op.phone && 'Telefon: ' + op.phone].filter(Boolean).join('\n'), !op.email ? 'E-Mail und Telefon' : '')}
${row('Registereintrag', op.register, '')}
${row('Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG', op.vatId, '')}
${row('Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV', op.responsible, '')}
<h2>Verbraucherstreitbeilegung</h2>
<p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
<h2>Hinweis</h2>
<p>Die Werkzeuge auf dieser Website liefern automatische technische Prüfungen und Vorlagen. Sie ersetzen keine Rechtsberatung.</p>
<p><a href="../datenschutz/">Datenschutzerklärung</a></p>`;
  return `
<p class="lead">Information according to § 5 DDG (German Digital Services Act).</p>
${row('Provider', [op.name, op.address].filter(Boolean).join('\n'), !op.name ? 'Name or company, postal address' : '')}
${row('Represented by', op.representative, '')}
${row('Contact', [op.email && 'Email: ' + op.email, op.phone && 'Phone: ' + op.phone].filter(Boolean).join('\n'), !op.email ? 'Email and phone' : '')}
${row('Register entry', op.register, '')}
${row('VAT identification number', op.vatId, '')}
${row('Responsible for content (§ 18(2) MStV)', op.responsible, '')}
<h2>Consumer dispute resolution</h2>
<p>We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.</p>
<h2>Note</h2>
<p>The tools on this website provide automated technical checks and templates. They are not legal advice.</p>
<p><a href="../privacy/">Privacy policy</a></p>`;
}

const PAGES = [
  { path: '/privacy/', lang: 'en', twin: '/de/datenschutz/', kind: 'privacy', name: 'Privacy policy', title: 'Privacy policy | GDPR Check', description: 'How GDPR Check handles data: no cookies, no tracking, no third parties, no access log. What the website check, the extensions and your browser storage do.', h1: 'Privacy policy' },
  { path: '/de/datenschutz/', lang: 'de', twin: '/privacy/', kind: 'privacy', name: 'Datenschutzerklärung', title: 'Datenschutzerklärung | GDPR Check', description: 'Wie GDPR Check mit Daten umgeht: keine Cookies, kein Tracking, keine Dritten, kein Zugriffsprotokoll. Was Website-Prüfung, Erweiterungen und Browser-Speicher tun.', h1: 'Datenschutzerklärung' },
  { path: '/legal-notice/', lang: 'en', twin: '/de/impressum/', kind: 'imprint', name: 'Legal notice', title: 'Legal notice | GDPR Check', description: 'Legal notice (Impressum) for GDPR Check according to § 5 DDG: provider, contact details and responsible person.', h1: 'Legal notice' },
  { path: '/de/impressum/', lang: 'de', twin: '/legal-notice/', kind: 'imprint', name: 'Impressum', title: 'Impressum | GDPR Check', description: 'Impressum von GDPR Check nach § 5 DDG: Anbieter, Kontaktdaten und Verantwortlicher für den Inhalt.', h1: 'Impressum' }
];

module.exports = { PAGES, privacy, imprint };
