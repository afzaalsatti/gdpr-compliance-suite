# Security and privacy

## Reporting a vulnerability

Please report security problems privately, not in a public issue: use GitHub's "Report a vulnerability" (Security tab) or the contact in `/.well-known/security.txt` (set `operator.securityContact` in `seo.config.json`). You'll get an answer within 7 days. Please give us 90 days to fix it before you publish.

## Data flows (what the project does with personal data)

| Part | Data | Where it goes | Kept |
|---|---|---|---|
| Website, any page | IP address, request line, browser | Our server, in memory only | Not logged. A salted HMAC of the IP (IPv6: the /64) is kept up to 10 minutes for rate limiting; the salt changes on every start |
| Website check by address | The address; the checked page(s) | Our server fetches them, analyses them in a worker, returns the result | Not stored |
| Pasted source, code check, checklist, templates, breach clock, fine calculator | Whatever you enter | Stays in your browser | — |
| Browser storage (`gdprcheck:*` in localStorage) | Theme, region, recent checks (≤ 20 sites, ≤ 90 days, can be switched off), checklist answers, report branding, breach clock | Your browser only | Until you delete it (button on the privacy page) |
| Chrome extension | Page structure, cookies and request URLs of the open tab | Your browser only; request log in session storage | Until the tab or browser closes |
| VS Code / Cursor extension, CLI | Your source files | Your computer | — |

No cookies, no analytics, no third-party requests (fonts and scripts are self-hosted). The privacy policy (`/privacy/`, `/de/datenschutz/`) and legal notice (`/legal-notice/`, `/de/impressum/`) are generated from `web/seo/legal.js` and `seo.config.json → operator`. The test `our own pages pass our own check` runs the scanner on every built page and fails if a tracker, third-party request, inline script or inline event handler appears.

## Threat model and defences

**Server-side request forgery (the scan API fetches URLs chosen by strangers)**
- Every DNS answer is checked at connect time (no DNS-rebinding window); IP literals are checked directly.
- Blocked: all RFC 6890 special-purpose ranges, including loopback, private, link-local and cloud metadata (169.254.169.254), CGNAT, benchmarking, documentation, multicast, IPv4-mapped/-compatible IPv6, NAT64 and 6to4.
- Only ports 80, 443, 8080 and 8443. Only `http:`/`https:`, also after redirects (max. 5, each re-checked). Credentials in URLs are dropped.
- 3 MB response limit, 15 s idle timeout, 20 s hard deadline per response, no compression accepted (no decompression bombs).
- `ALLOW_PRIVATE=1` lifts the address check for local testing only. Never set it on a public server.

**Denial of service**
- HTML from scanned sites is parsed by a linear-time tokenizer (no regex backtracking over the document) inside a worker thread with an 8 s and 256 MB limit.
- `.gdprignore` globs from untrusted repositories use a linear matcher, not regular expressions.
- Per-IP limits (20 scans/min, 5 whole-site checks/10 min, one at a time), global concurrency limits (`MAX_CONCURRENT_SCANS`, `MAX_CONCURRENT_CRAWLS`), bounded limiter memory, header/request timeouts against slow-loris.
- Whole-site checks follow the checked site's robots.txt and stop after `CRAWL_MAX_PAGES` (default 25) or 25 s.

**Cross-site scripting and injection**
- `Content-Security-Policy: script-src 'self'` with no inline scripts anywhere; `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'self'`.
- Scan results are rendered with `textContent`; `href`/`src` from scanned data must be http(s) or relative. Document previews escape all input before the tiny Markdown renderer runs, and links may only be http(s) or same-site.
- The cookie banner preview runs in a fully sandboxed iframe with no scripts.
- Generated code that users paste elsewhere (cookie banner, GitHub workflow) accepts only validated values: hex colours, http(s)/relative URLs, `[\w-]` keys; the workflow passes the URL through an environment variable and validates repository and ref names, so no shell or `${{ }}` expression injection.

**Cross-site request forgery / abuse via visitors' browsers**: the API refuses requests whose `Sec-Fetch-Site` is not `same-origin`/`none`. No state-changing endpoints exist (GET/HEAD only; everything else answers 405).

**Static files**: path traversal (plain, encoded, double-encoded, backslash, NUL), dotfiles (except `.well-known`) and symlinks leaving `web/public` are refused. Directory redirects cannot become open redirects.

**Chrome extension**: Manifest V3 with an explicit CSP; the background worker only answers messages from the extension's own pages (never content scripts or other extensions) and validates them; session storage is restricted to trusted contexts; page data is rendered without `innerHTML`.

**Supply chain**: no runtime dependencies. Dev dependencies are installed with `--ignore-scripts`, audited in CI (`npm audit`), and updated by Dependabot. CodeQL (security-extended) runs on every push and weekly. Workflows run with `contents: read` and don't persist credentials.

## Deploying safely

- Run behind TLS. `deploy/nginx.conf` (no access log, request limits, `X-Forwarded-For` replaced, not appended) plus `TRUST_PROXY=1 HOST=127.0.0.1`, or the hardened `deploy/gdpr-check.service` (systemd sandboxing) or `deploy/Dockerfile` (non-root, read-only).
- `HTTPS_ONLY=1` (implied by `TRUST_PROXY=1`) adds HSTS and `upgrade-insecure-requests`.
- Static hosting (no scan API): `web/public/_headers` sets the same headers on Netlify and Cloudflare Pages.
- Fill in `operator` in `seo.config.json` before going live; the build warns while it's empty.

## Tests

`npm run test:security` attacks a production-configured server: SSRF in 18 spellings, blocked ports, traversal in 13 variants, open redirects, methods, oversized URLs, cross-site API calls, error leakage, rate limits, hostile HTML (15 adversarial inputs, each must finish in under 1.5 s), hostile globs, banner and workflow injection, and the site's own privacy (no trackers, third parties, inline scripts or cookies; legal pages linked everywhere). The browser suite adds HTML-injection and data-deletion checks.
