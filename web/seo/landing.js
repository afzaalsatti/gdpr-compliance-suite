// Landing-page sections for the home pages (/ and /de/). Rendered by scripts/build-site.js.
'use strict';

module.exports = {
  en: {
    trust: ['Free and open source', 'No sign-up, no email', 'Pasted pages and code stay in your browser'],
    previewLabel: 'Example report', previewOpen: 'Open the full example',
    tools: {
      title: 'Three ways to check',
      lead: 'Start here, then catch problems where they happen: in the browser and in your code. All three use the same rules.',
      items: [
        { icon: 'globe', name: 'Website check', text: 'Check one page or up to 25 pages of a site at once, or paste the page source. Then create the cookie policy and records from the result.', cta: 'Scan a website', href: '#scanbox' },
        { icon: 'browser', name: 'Chrome extension', text: 'Sees what really runs: scripts that load later, every cookie, and with Fresh scan, everything that fires before consent.', cta: 'Add to Chrome', ctaSoon: 'Coming to the Chrome Web Store', key: 'chromeWebStoreUrl' },
        { icon: 'code', name: 'Cursor and VS Code', text: 'Flags tracking SDKs, personal data in logs, pre-ticked consent and weak hashing as you type, with quick fixes.', cta: 'Install for Cursor', ctaAlt: 'Install for VS Code', ctaSoon: 'Try the code check here', key: 'openVsxUrl', altKey: 'vscodeMarketplaceUrl', fallback: 'gdpr-code-scanner/' }
      ],
      cli: 'For CI pipelines:'
    },
    checks: {
      title: 'What gets checked',
      items: [
        ['Trackers before consent', 'Analytics, ad pixels and session recording that run before anyone agrees.', 'cookie-checker/'],
        ['Cookies and lifetimes', 'Each cookie by vendor and purpose; tracking cookies over 13 months flagged.', 'cookie-checker/'],
        ['Google Fonts', 'Fonts loaded from Google\'s servers, the cause of the 2022 warning-letter wave.', 'google-fonts-checker/'],
        ['Cookie banner design', 'Whether Reject is offered on the first layer as clearly as Accept.', 'cookie-banner-generator/'],
        ['Embeds', 'YouTube, Vimeo, Google Maps, reCAPTCHA and social plugins that load without a click.', ''],
        ['Forms', 'Pre-ticked consent boxes, missing privacy notices and data sent over HTTP.', ''],
        ['Transfers outside the EU', 'Which services send data to the USA or to countries without an adequacy decision.', ''],
        ['Privacy policy and Impressum', 'Missing links, and outdated links to the closed EU dispute platform.', 'privacy-policy-generator/'],
        ['Google Consent Mode v2', 'Whether Google tags wait for consent with all four signals, or default to "granted".', 'consent-mode-v2-checker/'],
        ['Security headers', 'HTTPS, mixed content, HSTS, Referrer-Policy and cookie flags (Art. 32).', '']
      ]
    },
    how: {
      title: 'From finding to fixed',
      steps: [
        ['Scan', 'Enter an address or paste the page source. Problems come back sorted by severity, with a grade.'],
        ['Fix', 'Every problem names the fix and the legal basis. Templates write the cookie banner, privacy policy and Impressum for you.'],
        ['Prove', 'Create the cookie policy, records of processing and processing agreements from your scan, and let a weekly re-check warn you when something new appears.']
      ]
    },
    compare: {
      title: 'Free here. An upgrade everywhere else.',
      lead: 'Consent-banner companies sell these as paid plans. Here they are part of the free tool, with no page limit to buy your way out of.',
      cols: ['', 'GDPR Check', 'Elsewhere'],
      rows: [
        ['Whole-site check', '25 pages per run online, as many as you like with the CLI or your own server. No monthly limit.', 'CookieYes Free: 100 pages per scan, 5 scans a month. Cookiebot Free: sites up to 50 subpages, paid plans from €7 a month.'],
        ['Scheduled re-checks with email alerts', 'Daily, weekly or monthly through GitHub Actions. You hear about new problems only.', 'CookieYes: monthly from Pro at $25 a month, weekly on Ultimate at $55 a month.'],
        ['Cookie policy that lists every service', 'Built from your scan, any number of services, English and German.', 'iubenda Free: up to 4 services, one language.'],
        ['Website scanner, Google Fonts check and processing agreement (AV-Vertrag)', 'Included.', 'eRecht24 Premium membership, from €15 to €30 a month.'],
        ['Your name on client reports, no vendor logo', 'Included.', 'CookieYes: branding removal on Ultimate at $55 a month.'],
        ['Records of processing (Art. 30) drafted from the scan', 'Included.', 'Usually part of paid privacy-management software.'],
        ['Checks your source code, not only the live site', 'Cursor, VS Code and CI.', 'Rarely offered at all.']
      ],
      foot: 'Prices and limits from each vendor\'s pricing page, checked 4 December 2026: per domain, billed monthly, before VAT. Paid tools also do things this project does not: they host your banner and store proof of consent, and eRecht24 adds lawyer-reviewed texts and cover against warning letters.'
    },
    cta: { title: 'See what your website sends before anyone clicks Accept.', text: 'Free, no sign-up, results in seconds.', button: 'Scan your website' }
  },

  de: {
    trust: ['Kostenlos und Open Source', 'Ohne Anmeldung, ohne E-Mail', 'Eingefügte Seiten und Code bleiben im Browser'],
    previewLabel: 'Beispielbericht', previewOpen: 'Vollständiges Beispiel öffnen',
    tools: {
      title: 'Drei Wege zur Prüfung',
      lead: 'Hier starten und Probleme dort finden, wo sie entstehen: im Browser und im Code. Alle drei nutzen dieselben Regeln.',
      items: [
        { icon: 'globe', name: 'Website-Check', text: 'Eine Seite oder bis zu 25 Seiten auf einmal prüfen oder Quelltext einfügen. Danach Cookie-Richtlinie und Verzeichnis aus dem Ergebnis erstellen.', cta: 'Website prüfen', href: '#scanbox' },
        { icon: 'browser', name: 'Chrome-Erweiterung', text: 'Sieht, was wirklich läuft: nachgeladene Skripte, jedes Cookie und mit „Frisch prüfen“ alles, was vor der Einwilligung feuert.', cta: 'Zu Chrome hinzufügen', ctaSoon: 'Bald im Chrome Web Store', key: 'chromeWebStoreUrl' },
        { icon: 'code', name: 'Cursor und VS Code', text: 'Markiert Tracking-SDKs, Personendaten in Logs, vorausgewählte Häkchen und schwache Hashes schon beim Tippen, mit Schnellkorrekturen.', cta: 'Für Cursor installieren', ctaAlt: 'Für VS Code installieren', ctaSoon: 'Code-Check hier ausprobieren', key: 'openVsxUrl', altKey: 'vscodeMarketplaceUrl', fallback: 'de/dsgvo-code-scanner/' }
      ],
      cli: 'Für CI-Pipelines:'
    },
    checks: {
      title: 'Was geprüft wird',
      items: [
        ['Tracking vor der Einwilligung', 'Statistik, Werbepixel und Session-Recording, die vor jeder Zustimmung laufen.', 'de/cookie-check/'],
        ['Cookies und Laufzeiten', 'Jedes Cookie nach Anbieter und Zweck; Tracking-Cookies über 13 Monate markiert.', 'de/cookie-check/'],
        ['Google Fonts', 'Schriften von Google-Servern, Auslöser der Abmahnwelle 2022.', 'de/google-fonts-check/'],
        ['Cookie-Banner', 'Ob „Ablehnen“ auf der ersten Ebene so deutlich angeboten wird wie „Akzeptieren“.', 'de/cookie-banner-generator/'],
        ['Einbindungen', 'YouTube, Vimeo, Google Maps, reCAPTCHA und Social Plugins, die ohne Klick laden.', ''],
        ['Formulare', 'Vorausgewählte Häkchen, fehlende Datenschutzhinweise und Übertragung über HTTP.', ''],
        ['Übermittlungen außerhalb der EU', 'Welche Dienste Daten in die USA oder in Länder ohne Angemessenheitsbeschluss senden.', ''],
        ['Datenschutzerklärung und Impressum', 'Fehlende Links und veraltete Links zur abgeschalteten EU-OS-Plattform.', 'de/impressum-generator/'],
        ['Google Consent Mode v2', 'Ob Google-Tags mit allen vier Signalen auf die Einwilligung warten oder standardmäßig auf „granted“ stehen.', 'de/consent-mode-v2-check/'],
        ['Sicherheits-Header', 'HTTPS, gemischte Inhalte, HSTS, Referrer-Policy und Cookie-Attribute (Art. 32).', '']
      ]
    },
    how: {
      title: 'Vom Befund zur Lösung',
      steps: [
        ['Prüfen', 'Adresse eingeben oder Quelltext einfügen. Die Probleme kommen nach Schwere sortiert zurück, mit Note.'],
        ['Beheben', 'Jedes Problem nennt Lösung und Rechtsgrundlage. Vorlagen erstellen Cookie-Banner, Datenschutzerklärung und Impressum.'],
        ['Nachweisen', 'Cookie-Richtlinie, Verarbeitungsverzeichnis und AV-Verträge aus der Prüfung erstellen und eine wöchentliche Prüfung neue Probleme melden lassen.']
      ]
    },
    compare: {
      title: 'Hier kostenlos. Anderswo ein Upgrade.',
      lead: 'Anbieter von Cookie-Bannern verkaufen das als Bezahltarif. Hier gehört es zum kostenlosen Werkzeug, ohne Seitenlimit, das man freikaufen muss.',
      cols: ['', 'GDPR Check', 'Anderswo'],
      rows: [
        ['Prüfung der ganzen Website', 'Online 25 Seiten pro Lauf, mit der Kommandozeile oder eigenem Server beliebig viele. Kein Monatslimit.', 'CookieYes Free: 100 Seiten pro Scan, 5 Scans im Monat. Cookiebot Free: Websites bis 50 Unterseiten, Bezahltarife ab 7 € im Monat.'],
        ['Regelmäßige Prüfung mit E-Mail-Warnung', 'Täglich, wöchentlich oder monatlich über GitHub Actions. Gemeldet werden nur neue Probleme.', 'CookieYes: monatlich ab Pro für 25 $ im Monat, wöchentlich ab Ultimate für 55 $ im Monat.'],
        ['Cookie-Richtlinie mit allen Diensten', 'Aus Ihrer Prüfung erstellt, beliebig viele Dienste, Deutsch und Englisch.', 'iubenda Free: bis zu 4 Dienste, eine Sprache.'],
        ['Website-Scanner, Google-Fonts-Check und AV-Vertrag', 'Inklusive.', 'eRecht24 Premium-Mitgliedschaft, 15 bis 30 € im Monat.'],
        ['Eigener Name auf Kundenberichten, kein Anbieterlogo', 'Inklusive.', 'CookieYes: Branding entfernen erst mit Ultimate für 55 $ im Monat.'],
        ['Verarbeitungsverzeichnis (Art. 30) aus der Prüfung', 'Inklusive.', 'Meist Teil kostenpflichtiger Datenschutz-Management-Software.'],
        ['Prüft auch den Quellcode, nicht nur die Website', 'Cursor, VS Code und CI.', 'Selten überhaupt angeboten.']
      ],
      foot: 'Preise und Limits laut Preisseite des jeweiligen Anbieters, Stand 4. Dezember 2026: pro Domain, monatliche Zahlung, ohne MwSt. Bezahltools leisten auch, was dieses Projekt nicht bietet: Sie hosten den Banner und speichern Einwilligungsnachweise, eRecht24 bietet zusätzlich anwaltlich geprüfte Texte und Abmahnschutz.'
    },
    cta: { title: 'Sehen Sie, was Ihre Website sendet, bevor jemand „Akzeptieren“ klickt.', text: 'Kostenlos, ohne Anmeldung, Ergebnis in Sekunden.', button: 'Website prüfen' }
  }
};
