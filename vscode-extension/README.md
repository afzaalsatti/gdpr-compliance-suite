# GDPR & DSGVO Checker for VS Code and Cursor

Catch GDPR problems while you write the code that causes them: tracking that runs without consent, Google Fonts, personal data in logs, pre-ticked consent boxes, weak password hashing and special-category data. Runs locally; nothing leaves your machine.

![GDPR findings as squiggles, hover explanation with the legal reference, and the Problems panel](images/preview-diagnostics.png)

## Why

Most privacy violations on websites and apps are not deliberate. A font link, a log line, a `useState(true)` on a newsletter flag. In Germany and Austria these exact mistakes trigger warning letters (Abmahnungen); everywhere in the EU they are what regulators check first. They are cheapest to fix in the editor.

## What it flags

| Problem | Severity | Example |
|---|---|---|
| Google Fonts from Google's servers | high | `fonts.googleapis.com` (LG München I, 3 O 17493/20) |
| Trackers and SDKs without consent | medium | GA4, Meta Pixel, Hotjar, Mixpanel, PostHog, `gtag(...)` |
| Consent Mode defaulting to granted | high | `gtag('consent','default',{analytics_storage:'granted'})` |
| Pre-ticked or default-true consent | high / medium | `<input type="checkbox" checked> Newsletter`, `useState(true)` |
| Personal data and secrets in logs | high / medium | `log.info("user {}", email)` |
| Weak password hashing | high | `md5(password)` |
| TLS verification disabled | high | `rejectUnauthorized: false`, `verify=False` |
| Plain HTTP endpoints | medium | `http://api…` |
| PII in localStorage / SharedPreferences | medium | `localStorage.setItem('email', …)` |
| Art. 9 special-category fields | medium | `diagnosis`, `religion`, `ethnicity` |
| Transfers to non-adequate countries | high | Yandex, Baidu, TikTok endpoints |
| YouTube without privacy mode | medium | `youtube.com/embed/…` |
| Cookies without Secure / HttpOnly / SameSite | low | `res.cookie('sid', token)` |

Quick fixes switch YouTube to `youtube-nocookie.com`, change `http://` to `https://`, remove pre-ticked state, or add an ignore comment. Suppress a line with `gdpr-ignore` or `gdpr-ignore-next-line`.

Languages: JavaScript, TypeScript, JSX/TSX, Vue, Svelte, HTML, PHP, Python, Ruby, Java, Kotlin, Go, Rust, C#, Swift, Dart, SQL, Prisma, YAML, JSON, CSS and more.

## Commands

Open the Command Palette and type **GDPR**:

- **Scan Workspace**: every file into the Problems panel, plus a Markdown report
- **Generate Data Inventory**: an Art. 30 Record of Processing draft from the personal-data fields in your code
- **Generate Privacy Policy Template**: optionally lists the third-party services found in your code
- **Generate Cookie Consent Banner**: dependency-free, equal Accept and Reject, categories, withdrawable
- **Generate Impressum (DE)** and **Data Subject Request Template**

## Settings

`gdpr.minSeverity`, `gdpr.analyzeOnType`, `gdpr.exclude` (globs), `gdpr.maxFiles`, `gdpr.enable`.

## Also available

The same rules run in a free Chrome extension that checks live websites for trackers before consent, and in a command-line tool for CI (`gdpr-check code . --fail-on high`).

## Deutsch

DSGVO-Probleme schon beim Programmieren finden: Tracking ohne Einwilligung, Google Fonts, personenbezogene Daten in Logs, vorausgewählte Häkchen, schwache Passwort-Hashes und besondere Kategorien nach Art. 9. Befehle und Einstellungen sind auf Deutsch, wenn VS Code oder Cursor auf Deutsch eingestellt ist.

---

Automated technical checks, not legal advice. MIT licensed.
