# GDPR Compliance Suite

One rule engine, four tools:

| Tool | Folder | What it does |
|---|---|---|
| **Chrome extension** | `chrome-extension/` | Scans the live page: trackers, real cookies, network requests, consent banner, forms. **Fresh scan** clears site data, reloads and checks what fires *before* consent. Badge shows tracker count. Export Markdown/JSON. |
| **Cursor / VS Code extension** | `vscode-extension/` | Inline diagnostics + quick fixes while you code, workspace scan, Art. 30 RoPA draft from your data model, privacy policy / Impressum / DSAR / consent-banner generators. |
| **Web app** | `web/` (18 SEO landing pages, EN + DE) | URL scanner (via bundled Node server), paste-HTML scanner, code scanner (files/folders stay in the browser), 34-question self-assessment, generators with live banner preview, 72-hour breach clock + Art. 33 notification draft, Art. 83 fine calculator. |
| **CLI / CI** | `cli/` | `gdpr-check code . --fail-on high` for pipelines, `gdpr-check url`, `gdpr-check inventory`. Example GitHub Action in `.github/workflows/`. |

Shared engine: `core/gdpr-core.js` (UMD, zero dependencies). `npm run sync` copies it into each package.

> Automated technical heuristics and templates — **not legal advice**. Use them to find problems early, then have a DPO/lawyer review.

## Quick start

Requires Node ≥ 18. The engine, web server, CLI and extensions have no runtime dependencies; `npm install` only pulls dev tools (ESLint, playwright-core, axe-core).

```bash
npm start                # web app on http://localhost:8080
node cli/gdpr-check.js code ./my-project

npm test                 # sync core + 29 engine tests
npm run lint             # ESLint (browser, Node and extension code)
npm run e2e              # build site + browser tests: flows, WCAG 2.2 AA (axe), SEO
npm run test:security    # attack tests: SSRF, traversal, injection, ReDoS, limits, own privacy
npm run check            # all four
```

E2E tests use a local Chrome (`CHROME_PATH`, or `/usr/bin/google-chrome`). CI (`.github/workflows/ci.yml`) runs all of them and packages both extensions.

### Chrome extension
1. `chrome://extensions` → enable **Developer mode**
2. **Load unpacked** → select `chrome-extension/` (or unzip `dist/gdpr-chrome-extension-1.2.0.zip`)
3. Optional: *Details → Allow in Incognito* — the cleanest way to see what loads before consent.

### Cursor / VS Code
- Prebuilt: `dist/gdpr-compliance-checker-1.2.0.vsix`
- **Cursor:** Extensions → `…` menu → *Install from VSIX…*
- **VS Code:** `code --install-extension dist/gdpr-compliance-checker-1.2.0.vsix`
- Rebuild: `npm run package:vscode`

### Web app
- `npm start` (or `PORT=3000 node web/server.js`). The server blocks private/internal addresses (SSRF protection) and rate-limits scans; set `ALLOW_PRIVATE=1` only for local testing.
- Whole-site checks (`/api/crawl`): start page, then legal and form pages, then other links and the sitemap. Default 25 pages per run, set `CRAWL_MAX_PAGES` (up to 500) on your own server. Five per IP per 10 minutes, one at a time.
- `web/public/` also works as a static site (GitHub Pages, Netlify); then URL scanning is disabled and the other tools still work.

### CLI
```bash
node cli/gdpr-check.js code .  --min medium --fail-on high --report gdpr.md
node cli/gdpr-check.js url https://example.de --region DE
node cli/gdpr-check.js site https://example.de --max 100 --baseline last.json --fail-on-new --report site.md
node cli/gdpr-check.js inventory . --out ropa.md
```
Exclude files with `.gdprignore` (globs), single lines with `gdpr-ignore` / `gdpr-ignore-next-line` comments.

## Free here, paid elsewhere

Researched 4 Dec 2026 from vendor pricing pages (per domain, monthly, before VAT). The landing page shows this table with the date.

| Feature | Here | Elsewhere |
|---|---|---|
| Whole-site check | 25 pages per run online, unlimited via CLI/self-hosted | CookieYes Free 100 pages/scan, 5 scans/month; Cookiebot Free up to 50 subpages, paid from €7/month |
| Scheduled re-checks + alerts | GitHub Actions workflow generator (daily/weekly/monthly, alerts on new problems only) | CookieYes monthly from Pro ($25), weekly on Ultimate ($55) |
| Cookie policy from the scan | Any number of services, EN + DE | iubenda Free: 4 services, one language |
| Website scanner, Google Fonts check, AV-Vertrag | Included | eRecht24 Premium, €15–30/month |
| Own name on client reports | Included ("Add your name for client reports") | CookieYes branding removal on Ultimate ($55) |
| Records of processing (Art. 30) from the scan | Included | Privacy-management suites |
| Google Consent Mode v2 check + banner support | Included | Part of paid CMP plans |

Not offered here (paid tools do this): hosted banner with stored consent logs, lawyer-reviewed texts, warning-letter cover.

## What is checked

**Websites:** Google Consent Mode v2 (missing, v1 only, default "granted") · HTTPS & mixed content · trackers without a consent mechanism / before consent (60+ services) · non-essential cookies (classified by name) · cookie lifetime > 13 months · Secure/HttpOnly flags · banner without first-layer "Reject" · Google Fonts (LG München I 3 O 17493/20) · other remote fonts & public CDNs · YouTube/Vimeo/Maps/social embeds · reCAPTCHA · session replay · transfers to non-adequate countries & US (DPF) · privacy-policy link · Impressum (DE/AT, §5 DDG) · pre-ticked consent (Planet49) · forms without notice / over HTTP · tracking IDs in Web Storage · server-side tracking cookies, HSTS, Referrer-Policy (server scan).

**Code:** tracker endpoints & SDK imports (JS/TS, Android, iOS) · Google Fonts · YouTube without nocookie (quick fix) · Consent Mode defaulting to "granted" · pre-ticked / default-true consent (quick fix) · PII and secrets in logs · MD5/SHA1/SHA256 password hashing · disabled TLS verification · plain `http://` (quick fix) · cookies without flags · PII in localStorage/SharedPreferences · Art. 9 special-category and national-ID fields · IP address handling · Sentry `sendDefaultPii` · unmasked session replay · fingerprinting libraries · hard-coded emails & valid IBANs.

## Privacy and security

The project follows its own advice: no cookies, no tracking, no third-party requests, no access log, a privacy policy and legal notice in English and German, and a delete-my-data button. The scan server is hardened against SSRF, denial of service, XSS and injection. Details, data flows and the threat model: [SECURITY.md](SECURITY.md). `npm run test:security` proves it.

Before going live: fill in `operator` in `seo.config.json` (legal notice, privacy policy, security.txt), deploy behind TLS with `deploy/nginx.conf` or `deploy/Dockerfile`, and never set `ALLOW_PRIVATE=1` on a public server.

## Launch checklist (SEO and stores)

1. **Set your URLs** in `seo.config.json`: `siteUrl` (required), plus `githubRepo`, `chromeWebStoreUrl`, `vscodeMarketplaceUrl`, `openVsxUrl` once they exist.
2. **Build the site:** `npm run build`. This generates 18 landing pages (9 English, 9 German under `/de/`) into `web/public/`, each with its own title, description, H1, explanations, FAQ, canonical URL, hreflang pair, Open Graph image and JSON-LD, plus `sitemap.xml`, `robots.txt`, `manifest.webmanifest` and a `404.html`.
3. **Deploy** `web/public/` to any static host, or run `npm start` for URL scanning. Static hosts should serve `404.html` for unknown paths.
4. **Submit** `https://YOUR-SITE/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
5. **Chrome Web Store:** upload `dist/gdpr-chrome-extension-*.zip`; copy the texts from `store/chrome/listing.en.md` and `listing.de.md`, the answers from `store/chrome/submission.md`, and the images in `store/chrome/`.
6. **VS Code Marketplace and Open VSX:** `npm run package:vscode`, then `npm run publish:vscode` and `OVSX_PAT=… npm run publish:openvsx`. Cursor installs only from Open VSX, so publish there too.
7. After changing the UI or pages: `npm run og` and `npm run store-assets` (need Python Playwright; serve `store/demo-site` on port 8099 first).

Edit page copy in `web/seo/pages.js`, home-page sections (tools, checks, comparison, call to action) in `web/seo/landing.js`, and markup in `web/seo/template.html`; files in `web/public/**/index.html` are generated.

## User flow

1. **Land:** the home page opens with a question ("Does your website talk to Google before anyone clicks Accept?") and a one-time replay of the demo shop: five requests to Google, Meta and Hotjar tick in while the cookie banner sits unanswered, then the F stamp lands. It plays when it scrolls into view, has a Replay button, shows the end state straight away under reduced motion, and ends on "Check what yours does", which focuses the scan box. Other landing pages show a compact example report instead; the home page explains the three tools, what gets checked, how it works and how it compares.
2. **Scan:** by address (with the bundled server) or by pasting the page source. Without a server, entering an address opens a three-step paste guide instead of an error.
3. **Fix:** results scroll into view with a "Fix these first" plan; every finding has a button into the tool that fixes it (cookie banner, privacy policy pre-filled from the scan, Impressum, or the code scanner).
4. **Check again:** one click re-runs the same check, and the report shows the change since the last check of that site.
5. **Go deeper:** each report invites users to the Chrome extension for scripts that load later and real cookies.

## Accessibility

Targets WCAG 2.2 AA. Checked with axe-core (0 violations on all tool views, light and dark, and in the Chrome popup), plus manual keyboard and screen-reader-semantics tests.

- Full keyboard use: skip link, arrow keys / Home / End in every tab set and segmented control (WAI-ARIA patterns), Escape closes menus, focus returns after dialogs and re-renders
- Focus rings with at least 3:1 contrast on every surface; severity colours meet 4.5:1 on their tinted badges
- Screen readers hear when a scan finishes ("grade F, score 18 of 100, 12 problems"), how many findings a filter shows, and copy/download confirmations
- Progress bars expose their values; invalid input is marked with `aria-invalid` and linked to its message
- Respects reduced motion, increased contrast and Windows forced-colours mode; reflows to 320 px without sideways scrolling
- Print stylesheet turns a report into a clean PDF with every finding expanded

## Usability

- Light, dark or system theme, remembered per browser
- "Recent checks" panel with one-click re-check and a "Clear history" button (stored only in the browser); recent sites also suggest themselves in the address field
- Severity filter chips, expand/collapse all, loading indicator while scanning, toast confirmations
- Plain-language scan errors ("That address does not exist", "The server is not answering", invalid certificate, file instead of page) with a one-click switch to pasting the source
- One **Export** menu (copy, Markdown, JSON, print/PDF) instead of a row of equal buttons; keyboard-operable (arrows, Home/End, Esc)
- "How is the score calculated?" right under the grade
- German/Austrian rules are a plain checkbox, on by default on German pages
- Templates show a rendered preview, plain text or HTML; Copy in preview mode pastes with headings and lists into WordPress, Word or Google Docs
- Checklist: "Show only open questions" and per-section progress
- Shortcuts: `/` jumps to the scan box, `Ctrl`/`Cmd` + `Enter` checks pasted source or code

## Design

One look across the web app, Chrome popup, icons and store images: petrol ink (`#0E4A55`) on white paper, with stamp red (`#B3261E`) reserved for the grade stamp and serious problems. There are no gradients or glow shadows, and dark mode is neutral charcoal rather than navy. The header is quiet paper with a hairline. On phones the tool links fold into one menu button that names the current tool (a disclosure with Esc to close), and language and theme sit inside it. Archivo is used for headings and Atkinson Hyperlegible for reading; both are bundled in `fonts/` (SIL OFL), so the tool sends no visitor data to a font CDN. `npm run icons` redraws every icon size from `scripts/make-icons.py`; `npm run og` and `CHROME=/usr/bin/google-chrome npm run store-assets` (with `store/demo-site` served on port 8099) redraw the share and store images.

## Edge cases handled

- `localhost:3000` and other host:port input, addresses with spaces, empty template fields (no "undefined" in generated text)
- GA4's `gtag/js?id=G-…` loader is classified as Google Analytics (and `AW-` as Google Ads), not just Tag Manager
- Addresses without `https://`, pasted text that isn't HTML, empty input, 4xx/5xx pages, more than 5 redirects, ISO-8859-1 pages
- SSRF: private, loopback and link-local addresses are refused, including IP literals and DNS that resolves to them
- Banners rendered in shadow DOM or with long vendor lists; pages too large or still loading
- Downloads blocked inside embedded viewers fall back to a copy dialog
- Pages Chrome won't let extensions read (Web Store, `chrome://`, PDFs) get a plain explanation
- Quick fixes on `m.youtube.com` and protocol-relative URLs; CRLF files; minified lines are skipped
- `gdpr.exclude` globs apply to live diagnostics as well as workspace scans; deleted files lose their diagnostics

## Project layout

```
core/            gdpr-core.js (engine), fetch-page.js (Node URL fetcher), test.js
chrome-extension/ manifest.json, background.js, popup/, content/, lib/, icons/
vscode-extension/ extension.js, package.json, lib/, images/
web/             server.js, seo/ (template.html, pages.js), public/ (generated pages, app.js, styles.css, og/, fonts/)
store/           Chrome listing texts (EN/DE), submission answers, screenshots, promo tiles, demo site
seo.config.json  your site URL and store links
cli/             gdpr-check.js
scripts/         sync-core.js
dist/            prebuilt .vsix and Chrome .zip
```

## Extending

Add a tracker → `TRACKERS` in `core/gdpr-core.js` (domains, category, vendor, country). Add a cookie → `COOKIE_DB`. Add a code rule → inside `analyzeCode`. Then `npm test` (syncs into all packages).

## Notes on the law (as built in, Dec 2026)

- German cookie rules are in **§25 TDDDG** (formerly TTDSG); the Impressum duty is **§5 DDG** (formerly TMG).
- US transfers: covered by the EU-US Data Privacy Framework only for certified vendors.
- The EU ODR platform was shut down in July 2025, so the Impressum template doesn't link to it.

MIT licensed.
