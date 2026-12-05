# Chrome Web Store submission answers

Paste these into the Developer Dashboard → Privacy tab. Clear justifications speed up review for extensions with host permissions.

## Single purpose

Audits the currently open website for GDPR and ePrivacy compliance problems (trackers, cookies, consent banner, embeds, forms, data transfers) and shows a report to the user.

## Permission justifications

| Permission | Justification |
|---|---|
| `activeTab`, `scripting` | Reads the open page's HTML (scripts, iframes, links, forms, banner) when the user opens the popup, to detect trackers and consent problems. |
| `host_permissions: <all_urls>` | The user can audit any website; detection needs to read cookies and observe requests for the domain being audited and the third-party domains it loads. |
| `webRequest` | Observes (does not block or modify) which third-party servers a page contacts, to detect trackers that load before consent. |
| `cookies` | Lists cookies set by the audited site and its third parties to classify them (necessary, analytics, marketing) and check lifetime and flags. |
| `browsingData` | Fresh scan: after the user confirms, deletes only the audited site's cookies and storage so the page can be reloaded as a first-time visitor. |
| `storage` | Remembers the user's rules setting (EU or Germany/Austria) and keeps the request log for the current tab in session storage. |
| `tabs` | Reads the active tab's URL and reloads it during a fresh scan. |

## Remote code

No. All code is packaged in the extension.

## Data usage

- Collected: none. Check no data categories.
- The developer certifies: data is not sold, not used for unrelated purposes, not used for creditworthiness.
- Privacy policy URL: `https://YOUR-SITE/privacy/#p6` (generated; section 6 covers the extension: local processing only, request log in session storage, nothing transmitted).
- Data usage disclosures: tick "Website content" and "Web history" as *handled locally, not collected*; certify no sale, no transfer, no use for creditworthiness.

## Store assets in this folder

| File | Size | Use |
|---|---|---|
| `screenshot-en-1..5.png`, `screenshot-de-1..5.png` | 1280×800 | Screenshots per language |
| `promo-tile-en-440x280.png`, `promo-tile-de-440x280.png` | 440×280 | Small promo tile |
| `marquee-en-1400x560.png`, `marquee-de-1400x560.png` | 1400×560 | Marquee (optional) |
| `../../chrome-extension/icons/icon128.png` | 128×128 | Store icon |

Re-render after UI changes: start `store/demo-site` on port 8099 and run `python3 scripts/make-store-assets.py`.
