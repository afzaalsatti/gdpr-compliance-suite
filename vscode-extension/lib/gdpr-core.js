/*!
 * GDPR Compliance Suite — shared rule engine
 * Works in browsers, Chrome extensions (MV3), Node.js and VS Code / Cursor extensions.
 * MIT License. Not legal advice: results are technical heuristics that support,
 * but never replace, a review by a data-protection professional.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GDPRCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '1.1.0';

  /* ------------------------------------------------------------------ */
  /* Constants                                                          */
  /* ------------------------------------------------------------------ */

  const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];
  const SEVERITY_PENALTY = { critical: 25, high: 12, medium: 6, low: 2, info: 0 };

  // EU/EEA + countries with an EU adequacy decision (simplified, check current list).
  const EEA = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','EU'];
  const ADEQUATE = ['AD','AR','CA','FO','GG','IL','IM','JP','JE','NZ','KR','CH','GB','UY'];
  // US is covered only for vendors self-certified under the EU-US Data Privacy Framework.
  const CONDITIONAL = { US: 'Only covered if the vendor is certified under the EU-US Data Privacy Framework (dataprivacyframework.gov). Otherwise SCCs + transfer impact assessment are needed.' };

  const REFS = {
    consent: ['GDPR Art. 6(1)(a)', 'GDPR Art. 7', 'ePrivacy Dir. Art. 5(3)', 'DE: §25 TDDDG'],
    transparency: ['GDPR Art. 12', 'GDPR Art. 13', 'GDPR Art. 14'],
    security: ['GDPR Art. 5(1)(f)', 'GDPR Art. 32'],
    transfer: ['GDPR Art. 44–49 (Chapter V)'],
    minimisation: ['GDPR Art. 5(1)(c)', 'GDPR Art. 25'],
    special: ['GDPR Art. 9', 'GDPR Art. 35'],
    impressum: ['DE: §5 DDG (Digitale-Dienste-Gesetz)', 'AT: §5 ECG'],
    planet49: ['CJEU C-673/17 (Planet49)', 'GDPR Art. 4(11)', 'GDPR Art. 7'],
    fonts: ['LG München I, 20.01.2022, 3 O 17493/20', 'GDPR Art. 6(1)'],
    ip: ['CJEU C-582/14 (Breyer)', 'GDPR Art. 4(1)']
  };

  /* ------------------------------------------------------------------ */
  /* Third-party / tracker database                                     */
  /* category: analytics | marketing | session-replay | tag-manager |   */
  /* social | video | maps | fonts | captcha | cdn | chat | payment |   */
  /* consent | monitoring | push | ab-testing                           */
  /* ------------------------------------------------------------------ */

  const TRACKERS = [
    { id: 'google-analytics', name: 'Google Analytics', category: 'analytics', vendor: 'Google', country: 'US', domains: ['google-analytics.com', 'analytics.google.com'], urlPatterns: [/googletagmanager\.com\/gtag\/js\?(?:.*&)?id=(?:G|UA)-/i], inline: [/\bgtag\s*\(\s*['"]config['"]\s*,\s*['"](?:G|UA)-/, /\bga\s*\(\s*['"]create['"]/, /GoogleAnalyticsObject/] },
    { id: 'google-tag-manager', name: 'Google Tag Manager', category: 'tag-manager', vendor: 'Google', country: 'US', domains: ['googletagmanager.com'], inline: [/googletagmanager\.com\/gtm\.js/, /\bGTM-[A-Z0-9]{4,}/] },
    { id: 'google-ads', name: 'Google Ads / DoubleClick', category: 'marketing', vendor: 'Google', country: 'US', domains: ['doubleclick.net', 'googleadservices.com', 'googlesyndication.com', 'adservice.google.com', 'googletagservices.com'], urlPatterns: [/googletagmanager\.com\/gtag\/js\?(?:.*&)?id=(?:AW|DC)-/i], inline: [/\bgtag\s*\(\s*['"]config['"]\s*,\s*['"]AW-/] },
    { id: 'google-fonts', name: 'Google Fonts', category: 'fonts', vendor: 'Google', country: 'US', domains: ['fonts.googleapis.com', 'fonts.gstatic.com'] },
    { id: 'google-maps', name: 'Google Maps', category: 'maps', vendor: 'Google', country: 'US', domains: ['maps.googleapis.com', 'maps.gstatic.com'], urlPatterns: [/google\.[a-z.]+\/maps/] },
    { id: 'recaptcha', name: 'Google reCAPTCHA', category: 'captcha', vendor: 'Google', country: 'US', domains: ['recaptcha.net'], urlPatterns: [/google\.com\/recaptcha/, /gstatic\.com\/recaptcha/] },
    { id: 'youtube', name: 'YouTube', category: 'video', vendor: 'Google', country: 'US', domains: ['youtube.com', 'ytimg.com', 'googlevideo.com', 'youtu.be'] },
    { id: 'youtube-nocookie', name: 'YouTube (privacy-enhanced)', category: 'video', vendor: 'Google', country: 'US', domains: ['youtube-nocookie.com'], lowRisk: true },
    { id: 'meta-pixel', name: 'Meta (Facebook) Pixel', category: 'marketing', vendor: 'Meta', country: 'US', domains: ['connect.facebook.net'], urlPatterns: [/facebook\.com\/tr(?:[/?]|$)/], inline: [/\bfbq\s*\(\s*['"]init['"]/] },
    { id: 'facebook-social', name: 'Facebook social plugins', category: 'social', vendor: 'Meta', country: 'US', domains: ['facebook.com', 'fbcdn.net'] },
    { id: 'instagram', name: 'Instagram embeds', category: 'social', vendor: 'Meta', country: 'US', domains: ['instagram.com', 'cdninstagram.com'] },
    { id: 'linkedin-insight', name: 'LinkedIn Insight Tag', category: 'marketing', vendor: 'LinkedIn (Microsoft)', country: 'US', domains: ['snap.licdn.com', 'px.ads.linkedin.com'], inline: [/_linkedin_partner_id/, /\blintrk\s*\(/] },
    { id: 'tiktok-pixel', name: 'TikTok Pixel', category: 'marketing', vendor: 'TikTok', country: 'CN', domains: ['analytics.tiktok.com'], inline: [/\bttq\.load\s*\(/] },
    { id: 'twitter', name: 'X / Twitter', category: 'marketing', vendor: 'X Corp', country: 'US', domains: ['static.ads-twitter.com', 'analytics.twitter.com', 'ads-api.twitter.com', 'platform.twitter.com', 'syndication.twitter.com'], inline: [/\btwq\s*\(\s*['"]init/] },
    { id: 'pinterest', name: 'Pinterest Tag', category: 'marketing', vendor: 'Pinterest', country: 'US', domains: ['ct.pinterest.com', 's.pinimg.com'], inline: [/\bpintrk\s*\(\s*['"]load/] },
    { id: 'snapchat', name: 'Snap Pixel', category: 'marketing', vendor: 'Snap', country: 'US', domains: ['sc-static.net', 'tr.snapchat.com'], inline: [/\bsnaptr\s*\(\s*['"]init/] },
    { id: 'bing-ads', name: 'Microsoft Advertising (UET)', category: 'marketing', vendor: 'Microsoft', country: 'US', domains: ['bat.bing.com'], inline: [/\buetq\b/] },
    { id: 'criteo', name: 'Criteo', category: 'marketing', vendor: 'Criteo', country: 'FR', domains: ['criteo.com', 'criteo.net'] },
    { id: 'taboola', name: 'Taboola', category: 'marketing', vendor: 'Taboola', country: 'US', domains: ['taboola.com'] },
    { id: 'outbrain', name: 'Outbrain', category: 'marketing', vendor: 'Outbrain', country: 'US', domains: ['outbrain.com'] },
    { id: 'amazon-ads', name: 'Amazon Advertising', category: 'marketing', vendor: 'Amazon', country: 'US', domains: ['amazon-adsystem.com'] },
    { id: 'quantcast', name: 'Quantcast', category: 'marketing', vendor: 'Quantcast', country: 'US', domains: ['quantserve.com', 'quantcount.com'] },
    { id: 'scorecard', name: 'Comscore ScorecardResearch', category: 'analytics', vendor: 'Comscore', country: 'US', domains: ['scorecardresearch.com'] },
    { id: 'adobe-analytics', name: 'Adobe Analytics', category: 'analytics', vendor: 'Adobe', country: 'US', domains: ['omtrdc.net', 'demdex.net', '2o7.net', 'adobedtm.com'] },
    { id: 'hotjar', name: 'Hotjar', category: 'session-replay', vendor: 'Hotjar (Contentsquare)', country: 'MT', domains: ['hotjar.com', 'hotjar.io'], inline: [/\bhjid\s*:/, /static\.hotjar\.com/] },
    { id: 'clarity', name: 'Microsoft Clarity', category: 'session-replay', vendor: 'Microsoft', country: 'US', domains: ['clarity.ms'], inline: [/clarity\.ms\/tag/] },
    { id: 'fullstory', name: 'FullStory', category: 'session-replay', vendor: 'FullStory', country: 'US', domains: ['fullstory.com'] },
    { id: 'logrocket', name: 'LogRocket', category: 'session-replay', vendor: 'LogRocket', country: 'US', domains: ['logrocket.com', 'lr-ingest.io', 'lr-in.com'] },
    { id: 'mouseflow', name: 'Mouseflow', category: 'session-replay', vendor: 'Mouseflow', country: 'DK', domains: ['mouseflow.com'] },
    { id: 'mixpanel', name: 'Mixpanel', category: 'analytics', vendor: 'Mixpanel', country: 'US', domains: ['mixpanel.com', 'mxpnl.com'], inline: [/\bmixpanel\.init\s*\(/] },
    { id: 'segment', name: 'Segment', category: 'analytics', vendor: 'Twilio', country: 'US', domains: ['segment.com', 'segment.io'], inline: [/\banalytics\.load\s*\(\s*['"]/] },
    { id: 'amplitude', name: 'Amplitude', category: 'analytics', vendor: 'Amplitude', country: 'US', domains: ['amplitude.com'], inline: [/\bamplitude\.(init|getInstance)\s*\(/] },
    { id: 'heap', name: 'Heap', category: 'analytics', vendor: 'Heap', country: 'US', domains: ['heap.io', 'heapanalytics.com'] },
    { id: 'posthog', name: 'PostHog', category: 'analytics', vendor: 'PostHog', country: 'US', domains: ['posthog.com'], inline: [/\bposthog\.init\s*\(/], note: 'PostHog offers EU hosting (eu.posthog.com).' },
    { id: 'matomo-cloud', name: 'Matomo Cloud', category: 'analytics', vendor: 'InnoCraft', country: 'DE', domains: ['matomo.cloud', 'innocraft.cloud'], inline: [/\b_paq\.push\s*\(/] },
    { id: 'plausible', name: 'Plausible', category: 'analytics', vendor: 'Plausible Insights', country: 'EE', domains: ['plausible.io'], lowRisk: true, note: 'Cookieless, EU-hosted. Usually no consent required (confirm with your DPO).' },
    { id: 'cloudflare-insights', name: 'Cloudflare Web Analytics', category: 'analytics', vendor: 'Cloudflare', country: 'US', domains: ['cloudflareinsights.com'], lowRisk: true },
    { id: 'yandex-metrica', name: 'Yandex Metrica', category: 'analytics', vendor: 'Yandex', country: 'RU', domains: ['mc.yandex.ru', 'mc.yandex.com', 'yandex.ru'] },
    { id: 'baidu-tongji', name: 'Baidu Tongji', category: 'analytics', vendor: 'Baidu', country: 'CN', domains: ['hm.baidu.com'] },
    { id: 'hubspot', name: 'HubSpot', category: 'marketing', vendor: 'HubSpot', country: 'US', domains: ['hs-scripts.com', 'hs-analytics.net', 'hsforms.net', 'hsforms.com', 'hubspot.com', 'hs-banner.com', 'usemessages.com'] },
    { id: 'optimizely', name: 'Optimizely', category: 'ab-testing', vendor: 'Optimizely', country: 'US', domains: ['optimizely.com'] },
    { id: 'vwo', name: 'VWO', category: 'ab-testing', vendor: 'Wingify', country: 'IN', domains: ['visualwebsiteoptimizer.com', 'wingify.com'] },
    { id: 'intercom', name: 'Intercom', category: 'chat', vendor: 'Intercom', country: 'US', domains: ['intercom.io', 'intercomcdn.com', 'intercomassets.com'] },
    { id: 'zendesk', name: 'Zendesk', category: 'chat', vendor: 'Zendesk', country: 'US', domains: ['zdassets.com', 'zendesk.com', 'zopim.com'] },
    { id: 'tawk', name: 'tawk.to', category: 'chat', vendor: 'tawk.to', country: 'US', domains: ['tawk.to'] },
    { id: 'crisp', name: 'Crisp', category: 'chat', vendor: 'Crisp', country: 'FR', domains: ['crisp.chat'] },
    { id: 'drift', name: 'Drift', category: 'chat', vendor: 'Salesloft', country: 'US', domains: ['drift.com', 'driftt.com'] },
    { id: 'disqus', name: 'Disqus', category: 'social', vendor: 'Disqus', country: 'US', domains: ['disqus.com', 'disquscdn.com'] },
    { id: 'addthis', name: 'AddThis / ShareThis', category: 'social', vendor: 'Oracle / ShareThis', country: 'US', domains: ['addthis.com', 'sharethis.com'] },
    { id: 'vimeo', name: 'Vimeo', category: 'video', vendor: 'Vimeo', country: 'US', domains: ['vimeo.com', 'vimeocdn.com'] },
    { id: 'typekit', name: 'Adobe Fonts', category: 'fonts', vendor: 'Adobe', country: 'US', domains: ['use.typekit.net', 'p.typekit.net'] },
    { id: 'fontawesome', name: 'Font Awesome CDN', category: 'fonts', vendor: 'Fonticons', country: 'US', domains: ['use.fontawesome.com', 'kit.fontawesome.com', 'ka-f.fontawesome.com'] },
    { id: 'gravatar', name: 'Gravatar', category: 'cdn', vendor: 'Automattic', country: 'US', domains: ['gravatar.com'] },
    { id: 'public-cdn', name: 'Public JS CDN', category: 'cdn', vendor: 'Various', country: 'US', domains: ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'ajax.googleapis.com', 'code.jquery.com', 'stackpath.bootstrapcdn.com', 'maxcdn.bootstrapcdn.com'] },
    { id: 'sentry', name: 'Sentry', category: 'monitoring', vendor: 'Functional Software', country: 'US', domains: ['sentry.io', 'sentry-cdn.com'], note: 'Sentry offers EU data residency (de.sentry.io).' },
    { id: 'onesignal', name: 'OneSignal', category: 'push', vendor: 'OneSignal', country: 'US', domains: ['onesignal.com'] },
    { id: 'stripe', name: 'Stripe', category: 'payment', vendor: 'Stripe', country: 'US', domains: ['stripe.com', 'stripe.network'], lowRisk: true },
    { id: 'paypal', name: 'PayPal', category: 'payment', vendor: 'PayPal', country: 'LU', domains: ['paypal.com', 'paypalobjects.com'], lowRisk: true }
  ];

  const CMPS = [
    { name: 'Cookiebot', domains: ['cookiebot.com', 'cookiebot.eu'], selectors: ['#CybotCookiebotDialog', '#CookiebotWidget'] },
    { name: 'OneTrust', domains: ['cookielaw.org', 'onetrust.com'], selectors: ['#onetrust-banner-sdk', '#onetrust-consent-sdk'] },
    { name: 'Usercentrics', domains: ['usercentrics.eu', 'usercentrics.com'], selectors: ['#usercentrics-root', '#usercentrics-cmp-ui'] },
    { name: 'Didomi', domains: ['privacy-center.org', 'didomi.io'], selectors: ['#didomi-host', '#didomi-notice'] },
    { name: 'Borlabs Cookie', domains: [], selectors: ['#BorlabsCookieBox', '#BorlabsCookieBoxWrap', '.BorlabsCookie'] },
    { name: 'CookieYes', domains: ['cookieyes.com', 'cdn-cookieyes.com'], selectors: ['.cky-consent-container', '#cookie-law-info-bar'] },
    { name: 'Complianz', domains: [], selectors: ['#cmplz-cookiebanner-container', '.cmplz-cookiebanner'] },
    { name: 'iubenda', domains: ['iubenda.com'], selectors: ['#iubenda-cs-banner', '.iubenda-cs-container'] },
    { name: 'Klaro', domains: ['kiprotect.com'], selectors: ['.klaro', '#klaro'] },
    { name: 'Osano', domains: ['osano.com'], selectors: ['.osano-cm-window', '.osano-cm-dialog'] },
    { name: 'Quantcast Choice', domains: ['quantcast.mgr.consensu.org', 'cmp.quantcast.com'], selectors: ['#qc-cmp2-container', '.qc-cmp2-container'] },
    { name: 'TrustArc', domains: ['trustarc.com', 'truste.com'], selectors: ['#truste-consent-track', '#consent_blackbar'] },
    { name: 'consentmanager', domains: ['consentmanager.net'], selectors: ['#cmpbox', '#cmpwrapper'] },
    { name: 'Termly', domains: ['termly.io'], selectors: ['#termly-code-snippet-support'] },
    { name: 'CookieFirst', domains: ['cookiefirst.com'], selectors: ['.cookiefirst-root'] },
    { name: 'Sourcepoint', domains: ['sp-prod.net', 'sourcepoint.com', 'privacy-mgmt.com'], selectors: ['[id^="sp_message_container"]'] },
    { name: 'Axeptio', domains: ['axept.io'], selectors: ['#axeptio_overlay', '#axeptio_main_button'] },
    { name: 'Cookie Script', domains: ['cookie-script.com'], selectors: ['#cookiescript_injected'] },
    { name: 'Civic Cookie Control', domains: ['civiccomputing.com'], selectors: ['#ccc', '#ccc-notify'] },
    { name: 'CCM19', domains: ['ccm19.de'], selectors: ['.ccm-root', '#ccm-widget'] },
    { name: 'Real Cookie Banner', domains: [], selectors: ['[id^="real-cookie-banner"]', '.rcb-banner'] },
    { name: 'CookieConsent (orestbida)', domains: [], selectors: ['#cc-main', '#cc_div'] },
    { name: 'Osano cookieconsent (legacy)', domains: [], selectors: ['.cc-window'] },
    { name: 'GDPR Suite banner', domains: [], selectors: ['#gdpr-consent-banner'] }
  ];

  /* ------------------------------------------------------------------ */
  /* Cookie database                                                    */
  /* ------------------------------------------------------------------ */

  const COOKIE_DB = [
    [/^_ga$|^_ga_|^_gid$|^_gat|^__utm[a-z]$|^_dc_gtm_/, 'Google Analytics', 'analytics'],
    [/^_gcl_|^_gac_|^IDE$|^DSID$|^test_cookie$|^__gads$|^__gpi$|^FPAU$|^FPGCLAW$/, 'Google Ads', 'marketing'],
    [/^NID$|^1P_JAR$|^AEC$|^SOCS$|^CONSENT$|^__Secure-(?:3P|1P)?(?:SID|APISID|PSID)/, 'Google', 'marketing'],
    [/^YSC$|^VISITOR_INFO1_LIVE$|^VISITOR_PRIVACY_METADATA$|^__Secure-YEC$|^PREF$/, 'YouTube', 'marketing'],
    [/^_fbp$|^_fbc$|^fr$|^datr$|^sb$/, 'Meta', 'marketing'],
    [/^_hj/, 'Hotjar', 'session-replay'],
    [/^_clck$|^_clsk$|^CLID$|^ANONCHK$|^SM$/, 'Microsoft Clarity', 'session-replay'],
    [/^MUID$|^_uetsid$|^_uetvid$|^MR$/, 'Microsoft Advertising', 'marketing'],
    [/^li_|^lidc$|^bcookie$|^bscookie$|^UserMatchHistory$|^AnalyticsSyncHistory$|^lang$/, 'LinkedIn', 'marketing'],
    [/^_ttp$|^_tt_enable_cookie$|^ttwid$/, 'TikTok', 'marketing'],
    [/^_pin_unauth$|^_pinterest_|^_derived_epik$|^_epik$/, 'Pinterest', 'marketing'],
    [/^_scid|^sc_at$/, 'Snapchat', 'marketing'],
    [/^cto_|^uid$/, 'Criteo', 'marketing'],
    [/^__qca$|^mc$/, 'Quantcast', 'marketing'],
    [/^mp_/, 'Mixpanel', 'analytics'],
    [/^ajs_/, 'Segment', 'analytics'],
    [/^amp_|^AMP_/, 'Amplitude', 'analytics'],
    [/^ph_.*_posthog$/, 'PostHog', 'analytics'],
    [/^_pk_|^MATOMO_|^mtm_|^piwik_/, 'Matomo', 'analytics'],
    [/^hubspotutk$|^__hstc$|^__hssc$|^__hssrc$|^messagesUtk$/, 'HubSpot', 'marketing'],
    [/^intercom-/, 'Intercom', 'functional'],
    [/^vuid$|^__cf_bm$|^_cfuvid$|^cf_clearance$|^__cfruid$/, 'Cloudflare / Vimeo', 'necessary'],
    [/^_shopify_(y|s|sa_t|sa_p)$/, 'Shopify', 'analytics'],
    [/^__stripe_mid$|^__stripe_sid$/, 'Stripe', 'necessary'],
    [/^CookieConsent$|^OptanonConsent$|^OptanonAlertBoxClosed$|^euconsent|^uc_|^didomi_token$|^borlabs-cookie$|^cookieyes-consent$|^cmplz_|^cookielawinfo|^CookieScriptConsent$|^klaro$|^cc_cookie$|^gdpr_consent$|^__cmpcc/, 'Consent manager', 'necessary'],
    [/^PHPSESSID$|^JSESSIONID$|^ASP\.NET_SessionId$|^\.AspNetCore\.|^connect\.sid$|^laravel_session$|^XSRF-TOKEN$|^csrftoken$|^_csrf$|^sessionid$|^session$|^__Host-|^__Secure-next-auth|^next-auth\.|^wordpress_logged_in|^wordpress_sec_|^wp-settings|^wordpress_test_cookie$|^wp_woocommerce_session_|^woocommerce_|^cart$|^_session_id$|^SESS[a-f0-9]+$/, 'Session / security', 'necessary']
  ];

  const NON_ESSENTIAL = ['analytics', 'marketing', 'session-replay', 'social', 'ab-testing'];

  function classifyCookie(name) {
    for (const [re, vendor, category] of COOKIE_DB) {
      if (re.test(name)) return { vendor, category };
    }
    return { vendor: 'Unknown', category: 'unknown' };
  }

  /* ------------------------------------------------------------------ */
  /* URL helpers                                                        */
  /* ------------------------------------------------------------------ */

  const MULTI_TLDS = ['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'co.nz', 'co.jp', 'com.br', 'com.tr', 'co.in', 'com.pk', 'co.za', 'com.cn', 'com.mx', 'co.at', 'or.at', 'gv.at'];

  function safeUrl(u, base) {
    if (!u || typeof u !== 'string') return null;
    u = u.trim();
    if (/^(data|blob|javascript|about|mailto|tel|chrome|chrome-extension):/i.test(u)) return null;
    try { return new URL(u, base || undefined); } catch (e) { return null; }
  }

  function hostOf(u, base) { const p = safeUrl(u, base); return p ? p.hostname.toLowerCase() : null; }

  function registrableDomain(host) {
    if (!host) return '';
    host = host.toLowerCase().replace(/\.$/, '');
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) return host;
    const parts = host.split('.');
    if (parts.length <= 2) return host;
    const last2 = parts.slice(-2).join('.');
    if (MULTI_TLDS.includes(last2)) return parts.slice(-3).join('.');
    return last2;
  }

  function hostMatches(host, domain) {
    return host === domain || host.endsWith('.' + domain);
  }

  function lookupTracker(url) {
    const p = safeUrl(url, 'https://x.invalid/');
    if (!p || p.hostname === 'x.invalid') return null;
    const host = p.hostname.toLowerCase();
    const full = host + p.pathname + p.search;
    // most specific match wins (longest domain)
    let best = null; let bestLen = -1;
    for (const t of TRACKERS) {
      for (const d of t.domains) {
        if (hostMatches(host, d) && d.length > bestLen) { best = t; bestLen = d.length; }
      }
      if (t.urlPatterns) for (const re of t.urlPatterns) if (re.test(full) && 1000 > bestLen) { best = t; bestLen = 1000; }
    }
    return best;
  }

  function lookupCmpByUrl(url) {
    const host = hostOf(url, 'https://x.invalid/');
    if (!host) return null;
    for (const c of CMPS) for (const d of c.domains) if (hostMatches(host, d)) return c.name;
    return null;
  }

  function transferRisk(country) {
    if (!country) return 'unknown';
    if (EEA.includes(country)) return 'eea';
    if (ADEQUATE.includes(country)) return 'adequate';
    if (CONDITIONAL[country]) return 'conditional';
    return 'third-country';
  }

  /* ------------------------------------------------------------------ */
  /* Extraction: DOM (browser / extension) and raw HTML (Node)          */
  /* ------------------------------------------------------------------ */

  const PRIVACY_LINK_RE = /privacy|datenschutz|confidentialit|privacidad|privacit|privacybeleid|prywatno|ochrana osobn|tietosuoja|integritet|personvern|gdpr|dsgvo|rgpd/i;
  const IMPRINT_LINK_RE = /impressum|imprint|legal notice|mentions l[ée]gales|aviso legal|colofon|note legali|anbieterkennzeichnung/i;
  const COOKIE_TEXT_RE = /cookie|consent|einwilligung|zustimm|tracking|datenschutz|privacy|rgpd|gdpr|dsgvo/i;
  const ACCEPT_RE = /\b(accept\w*|agree|allow( all)?|ok(?:ay)?|got it|i understand|akzeptier\w*|zustimm\w*|einverstanden|annehmen|erlauben|accepter|aceptar|accetta|accepteren|zgadzam)\b/i;
  const REJECT_RE = /\b(reject\w*|decline|deny|refuse|disagree|necessary only|only necessary|essential only|only essential|continue without accepting|ablehnen|nur notwendige|nur essenzielle|nur erforderliche|alle ablehnen|refuser|tout refuser|continuer sans accepter|rechazar|rifiuta|weigeren|odrzu\w*)\b/i;
  const SETTINGS_RE = /\b(settings|preferences|customi[sz]e|manage|options|einstellungen|anpassen|individuell|param[eè]tres|personnaliser|configurar|impostazioni)\b/i;
  const CONSENT_CHECKBOX_RE = /newsletter|marketing|consent|einwillig|agree|zustimm|terms|agb|privacy|datenschutz|promotion|offers|angebote|werbung|partner|third.?part/i;
  const PII_INPUT_RE = /e-?mail|phone|tel|mobile|name|address|adresse|street|stra(ss|ß)e|zip|plz|postal|birth|geburt|iban|card|ssn|passport|message|nachricht/i;

  function textOf(el) { return (el && (el.innerText || el.textContent) || '').replace(/\s+/g, ' ').trim(); }

  /** Collect compliance-relevant data from a live DOM document. */
  function extractFromDocument(doc, url) {
    const win = doc.defaultView || {};
    const base = url || (doc.location && doc.location.href) || '';
    const data = emptyData(base);
    const abs = (u) => { const p = safeUrl(u, base); return p ? p.href : null; };

    doc.querySelectorAll('script').forEach((s) => {
      if (s.src) data.scripts.push({ src: abs(s.getAttribute('src')), type: s.type || '' });
      else if (data.inlineScripts.length < 80) data.inlineScripts.push((s.textContent || '').slice(0, 6000));
    });
    doc.querySelectorAll('iframe, frame, embed, object').forEach((f) => {
      const src = f.getAttribute('src') || f.getAttribute('data-src') || f.getAttribute('data') || '';
      if (src) data.iframes.push({ src: abs(src) || src, lazy: !f.getAttribute('src') && !!f.getAttribute('data-src') });
    });
    doc.querySelectorAll('link[href]').forEach((l) => {
      const rel = (l.getAttribute('rel') || '').toLowerCase();
      const href = abs(l.getAttribute('href'));
      if (!href) return;
      if (rel.includes('stylesheet') || rel.includes('preload') || rel.includes('icon') || rel.includes('modulepreload')) data.stylesheets.push(href);
      else if (rel.includes('preconnect') || rel.includes('dns-prefetch')) data.preconnects.push(href);
    });
    doc.querySelectorAll('style').forEach((s) => { if (data.inlineStyles.length < 40) data.inlineStyles.push((s.textContent || '').slice(0, 20000)); });
    doc.querySelectorAll('img[src], source[src], video[src], audio[src]').forEach((i) => {
      const src = abs(i.getAttribute('src'));
      if (src) data.media.push(src);
    });
    let n = 0;
    doc.querySelectorAll('a[href]').forEach((a) => {
      if (n++ > 800) return;
      data.links.push({ href: abs(a.getAttribute('href')) || a.getAttribute('href'), text: textOf(a).slice(0, 120), title: a.getAttribute('title') || '' });
    });
    doc.querySelectorAll('form').forEach((f) => data.forms.push(extractForm(f, abs)));
    // checkboxes outside forms (SPA)
    doc.querySelectorAll('input[type=checkbox]').forEach((c) => {
      if (c.form) return;
      const label = labelFor(doc, c);
      if (CONSENT_CHECKBOX_RE.test(label + ' ' + (c.name || '') + ' ' + (c.id || ''))) {
        data.looseCheckboxes.push({ name: c.name || c.id || '', label: label.slice(0, 160), checked: !!c.checked });
      }
    });

    // CMP detection via DOM
    for (const cmp of CMPS) {
      for (const sel of cmp.selectors) {
        try { if (doc.querySelector(sel)) { data.cmpDom.push(cmp.name); break; } } catch (e) { /* bad selector */ }
      }
    }
    data.banner = detectBanner(doc);
    data.lang = (doc.documentElement && doc.documentElement.getAttribute('lang')) || '';
    data.title = doc.title || '';
    data.bodyTextSample = textOf(doc.body).slice(0, 4000);
    try { data.storage.local = Object.keys(win.localStorage || {}); } catch (e) { /* blocked */ }
    try { data.storage.session = Object.keys(win.sessionStorage || {}); } catch (e) { /* blocked */ }
    try { data.documentCookies = (doc.cookie || '').split(';').map((c) => c.split('=')[0].trim()).filter(Boolean); } catch (e) { /* sandboxed */ }
    try {
      if (win.performance && win.performance.getEntriesByType) {
        data.requests = win.performance.getEntriesByType('resource').slice(0, 1500).map((r) => ({ url: r.name, type: r.initiatorType, time: Math.round(r.startTime) }));
      }
    } catch (e) { /* ignore */ }
    data.metaReferrer = (doc.querySelector('meta[name=referrer]') || {}).content || '';
    return data;
  }

  function labelFor(doc, input) {
    let t = '';
    if (input.id) { try { const l = doc.querySelector('label[for="' + cssEscape(input.id) + '"]'); if (l) t = textOf(l); } catch (e) { /* ignore */ } }
    if (!t && input.closest) { const l = input.closest('label'); if (l) t = textOf(l); }
    if (!t && input.parentElement) t = textOf(input.parentElement);
    return t || input.getAttribute('aria-label') || '';
  }

  function cssEscape(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  function extractForm(f, abs) {
    const doc = f.ownerDocument;
    const inputs = [];
    f.querySelectorAll('input, textarea, select').forEach((i) => {
      const type = (i.getAttribute('type') || i.tagName.toLowerCase()).toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) return;
      inputs.push({
        type, name: i.getAttribute('name') || '', id: i.id || '',
        autocomplete: i.getAttribute('autocomplete') || '',
        label: labelFor(doc, i).slice(0, 160),
        checked: type === 'checkbox' ? !!i.checked : undefined,
        required: !!i.required
      });
    });
    const text = textOf(f).slice(0, 1500);
    const links = Array.from(f.querySelectorAll('a[href]')).map((a) => textOf(a) + ' ' + (a.getAttribute('href') || ''));
    return {
      action: abs(f.getAttribute('action') || '') || '',
      method: (f.getAttribute('method') || 'get').toLowerCase(),
      inputs, text, hasPrivacyReference: PRIVACY_LINK_RE.test(text) || links.some((l) => PRIVACY_LINK_RE.test(l))
    };
  }

  function detectBanner(doc) {
    const res = { found: false, text: '', hasAccept: false, hasReject: false, hasSettings: false, selector: '' };
    const candidates = [];
    try {
      doc.querySelectorAll('[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[id*="gdpr" i],[class*="gdpr" i],[aria-label*="cookie" i],[role="dialog"],[aria-modal="true"]').forEach((el) => candidates.push(el));
    } catch (e) {
      // older engines without the `i` flag
      doc.querySelectorAll('[id*="cookie"],[class*="cookie"],[id*="consent"],[class*="consent"],[role="dialog"]').forEach((el) => candidates.push(el));
    }
    // CMPs often render in shadow DOM (e.g. Usercentrics)
    const all = doc.querySelectorAll('*');
    for (let k = 0; k < all.length && k < 30000 && candidates.length < 400; k++) if (all[k].shadowRoot) candidates.push(all[k].shadowRoot);
    let best = null; let bestScore = 0;
    for (const el of candidates) {
      const full = textOf(el) || (el.textContent || '').replace(/\s+/g, ' ').trim();
      // whole-page wrappers are not banners; long CMP texts (vendor lists) are fine
      if (!full || full.length < 20 || full.length > 20000 || !COOKIE_TEXT_RE.test(full.slice(0, 4000))) continue;
      if (el === doc.body || el === doc.documentElement) continue;
      const t = full.slice(0, 3000);
      const buttons = Array.from(el.querySelectorAll('button, a, [role=button], input[type=button], input[type=submit]')).map((b) => (textOf(b) || b.value || b.getAttribute('aria-label') || '').slice(0, 60));
      const score = (buttons.some((b) => ACCEPT_RE.test(b)) ? 2 : 0) + (/cookie/i.test(t) ? 2 : 0) + (buttons.length ? 1 : 0);
      if (score > bestScore) {
        bestScore = score; best = { el, t, buttons };
      }
    }
    if (best && bestScore >= 3) {
      res.found = true;
      res.text = best.t.slice(0, 400);
      res.buttons = best.buttons.filter(Boolean).slice(0, 12);
      res.hasAccept = best.buttons.some((b) => ACCEPT_RE.test(b));
      res.hasReject = best.buttons.some((b) => REJECT_RE.test(b));
      res.hasSettings = best.buttons.some((b) => SETTINGS_RE.test(b));
      res.selector = best.el.id ? '#' + best.el.id : (best.el.className && typeof best.el.className === 'string' ? '.' + best.el.className.trim().split(/\s+/)[0] : '');
    }
    return res;
  }

  function emptyData(url) {
    return {
      url: url || '', scripts: [], inlineScripts: [], iframes: [], stylesheets: [], inlineStyles: [], preconnects: [], media: [],
      links: [], forms: [], looseCheckboxes: [], cmpDom: [], banner: { found: false }, lang: '', title: '', bodyTextSample: '',
      storage: { local: [], session: [] }, documentCookies: [], requests: [], cookies: [], responseHeaders: null, metaReferrer: ''
    };
  }

  /** Regex-based extraction for raw HTML (Node / server-side / pasted source). */
  /**
   * Linear-time HTML tokenizer for server-side scans. Hostile pages cannot make it slow:
   * every character is visited a bounded number of times (no regex backtracking over the document).
   */
  const RAW_TEXT = { script: 1, style: 1, textarea: 1, title: 1 };
  function parseAttrs(src) {
    const out = {}; let i = 0; const n = src.length;
    while (i < n) {
      while (i < n && /[\s/]/.test(src[i])) i++;
      const s0 = i;
      while (i < n && !/[\s=/>]/.test(src[i])) i++;
      const name = src.slice(s0, i).toLowerCase();
      if (!name) { i++; continue; }
      while (i < n && /\s/.test(src[i])) i++;
      let val = '';
      if (src[i] === '=') {
        i++; while (i < n && /\s/.test(src[i])) i++;
        const q = src[i];
        if (q === '"' || q === "'") { const e = src.indexOf(q, i + 1); const stop = e < 0 ? n : e; val = src.slice(i + 1, stop); i = stop + 1; }
        else { const v0 = i; while (i < n && !/[\s>]/.test(src[i])) i++; val = src.slice(v0, i); }
      }
      if (!(name in out)) out[name] = val;
    }
    return out;
  }
  function tokenize(html) {
    const tokens = []; const n = html.length; let i = 0;
    const lower = html.toLowerCase();
    while (i < n && tokens.length < 200000) {
      const lt = html.indexOf('<', i);
      if (lt < 0) break;
      if (html.startsWith('<!--', lt)) { const e = html.indexOf('-->', lt + 4); if (e < 0) break; i = e + 3; continue; }
      const closing = html[lt + 1] === '/';
      let j = lt + (closing ? 2 : 1);
      const nameStart = j;
      while (j < n && /[a-zA-Z0-9-]/.test(html[j])) j++;
      if (j === nameStart || !/[a-zA-Z]/.test(html[nameStart])) { i = lt + 1; continue; }
      const name = lower.slice(nameStart, j);
      // find the end of the tag, honouring quotes, at most 2 KB ahead
      const gt = html.indexOf('>', j);
      if (gt < 0) break; // no tag can end anywhere after this point
      let k = j; let q = null; const limit = Math.min(n, j + 2048);
      if (gt - j > 2048 && html.slice(j, j + 2048).search(/["']/) < 0) { i = j; continue; }
      if (gt - j <= 2048 && html.slice(j, gt).search(/["']/) < 0) k = gt;
      else {
        for (; k < limit; k++) { const c = html[k]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; }
        if (k >= limit) { if (gt < limit) k = gt; else { i = j; continue; } }
      }
      if (closing) { tokens.push({ type: 'close', name, start: lt, end: k + 1 }); i = k + 1; continue; }
      const tok = { type: 'open', name, start: lt, end: k + 1, attrs: parseAttrs(html.slice(j, html[k - 1] === '/' ? k - 1 : k)) };
      tokens.push(tok);
      i = k + 1;
      if (RAW_TEXT[name]) {
        const close = lower.indexOf('</' + name, i);
        const stop = close < 0 ? n : close;
        tok.text = html.slice(i, Math.min(stop, i + 200000));
        i = stop;
      }
    }
    return tokens;
  }
  // first closing tag of `name` at or after position `pos` (binary search over precomputed positions)
  function nextClose(closes, name, pos) {
    const arr = closes[name]; if (!arr) return -1;
    let lo = 0, hi = arr.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < pos) lo = mid + 1; else hi = mid; }
    return lo < arr.length ? arr[lo] : -1;
  }

  function extractFromHtml(html, url) {
    const data = emptyData(url);
    html = String(html || '');
    const base = url || 'https://example.invalid/';
    const abs = (u) => { if (u == null || u === '') return null; const p = safeUrl(decodeEntities(u), base); return p ? p.href : null; };
    const tokens = tokenize(html);
    const closes = {};
    tokens.forEach((t) => { if (t.type === 'close') (closes[t.name] = closes[t.name] || []).push(t.start); });
    const inner = (t, max) => { const c = nextClose(closes, t.name, t.end); const stop = c < 0 ? Math.min(html.length, t.end + max) : Math.min(c, t.end + max); return html.slice(t.end, stop); };
    const classIdTokens = [];
    let bodyTok = null;
    const formToks = [];
    for (const t of tokens) {
      if (t.type !== 'open') continue;
      const a = t.attrs;
      if (a.id || a.class) classIdTokens.push((a.id || '') + ' ' + (a.class || ''));
      switch (t.name) {
        case 'script':
          if (a.src) data.scripts.push({ src: abs(a.src), type: a.type || '' });
          else if (data.inlineScripts.length < 80) data.inlineScripts.push((t.text || '').slice(0, 6000));
          break;
        case 'iframe': case 'frame': case 'embed':
          if (a.src || a['data-src']) data.iframes.push({ src: abs(a.src || a['data-src']) || a.src || a['data-src'], lazy: !a.src && !!a['data-src'] });
          break;
        case 'link': {
          const rel = (a.rel || '').toLowerCase(); const href = abs(a.href);
          if (!href) break;
          if (/preconnect|dns-prefetch/.test(rel)) data.preconnects.push(href); else data.stylesheets.push(href);
          break;
        }
        case 'style': data.inlineStyles.push((t.text || '').slice(0, 20000)); break;
        case 'img': case 'source': case 'video': case 'audio': { const src = abs(a.src); if (src) data.media.push(src); break; }
        case 'a':
          if (data.links.length < 800) data.links.push({ href: abs(a.href) || a.href || '', text: stripTags(inner(t, 2000)).slice(0, 120), title: a.title || '' });
          break;
        case 'form': if (formToks.length < 200) formToks.push(t); break;
        case 'html': if (a.lang) data.lang = (a.lang.match(/^[\w-]+/) || [''])[0]; break;
        case 'title': if (!data.title) data.title = stripTags(t.text || '').slice(0, 300); break;
        case 'body': if (!bodyTok) bodyTok = t; break;
        case 'meta': if ((a.name || '').toLowerCase() === 'referrer' && a.content) data.metaReferrer = a.content; break;
        default: break;
      }
    }
    // forms: inputs and labels between <form> and its closing tag
    formToks.forEach((ft) => {
      const c = nextClose(closes, 'form', ft.end); const stop = c < 0 ? html.length : c;
      const body = html.slice(ft.end, Math.min(stop, ft.end + 100000));
      let lo = 0, hi = tokens.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (tokens[mid].start < ft.end) lo = mid + 1; else hi = mid; }
      const inside = [];
      for (let x = lo; x < tokens.length && tokens[x].start < Math.min(stop, ft.end + 100000) && inside.length < 500; x++) if (tokens[x].type === 'open') inside.push(tokens[x]);
      const labels = {};
      inside.forEach((t) => { if (t.name === 'label' && t.attrs.for) labels[t.attrs.for] = stripTags(inner(t, 600)); });
      const inputs = [];
      inside.forEach((t) => {
        if (!['input', 'textarea', 'select'].includes(t.name)) return;
        const a = t.attrs; const type = (a.type || t.name).toLowerCase();
        if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) return;
        const id = a.id || '';
        const after = stripTags(html.slice(t.start, t.start + 400)).slice(0, 160);
        inputs.push({ type, name: a.name || '', id, autocomplete: a.autocomplete || '', label: (id && labels[id]) || after, checked: type === 'checkbox' ? 'checked' in a : undefined, required: 'required' in a });
      });
      data.forms.push({ action: abs(ft.attrs.action || '') || '', method: (ft.attrs.method || 'get').toLowerCase(), inputs, text: stripTags(body.slice(0, 20000)).slice(0, 1500), hasPrivacyReference: PRIVACY_LINK_RE.test(body) });
    });
    // consent tools recognised by id/class names
    const ids = classIdTokens.join('\n');
    for (const cmp of CMPS) {
      for (const sel of cmp.selectors) {
        const token = sel.replace(/^\[id\^="|"\]$/g, '').replace(/^[#.]/, '');
        if (token && ids.includes(token)) { data.cmpDom.push(cmp.name); break; }
      }
    }
    // visible text sample: body without scripts and styles (bounded)
    const bStart = bodyTok ? bodyTok.end : 0;
    let sample = ''; let pos = bStart;
    for (const t of tokens) {
      if (t.start < bStart || sample.length > 20000) continue;
      if (t.type === 'open' && (t.name === 'script' || t.name === 'style')) { sample += html.slice(pos, t.start) + ' '; const c = nextClose(closes, t.name, t.end); pos = c < 0 ? html.length : c; }
    }
    sample += html.slice(pos, pos + 20000);
    data.bodyTextSample = stripTags(sample.slice(0, 40000)).slice(0, 4000);
    // cookie banner heuristic: first block element whose id/class mentions cookie, consent or gdpr
    let candidates = 0;
    for (const t of tokens) {
      if (t.type !== 'open' || !['div', 'section', 'aside', 'dialog'].includes(t.name)) continue;
      if (!/cookie|consent|gdpr/i.test((t.attrs.id || '') + ' ' + (t.attrs.class || ''))) continue;
      if (++candidates > 20) break;
      const body = inner(t, 6000);
      const txt = stripTags(body);
      const btns = [];
      tokenize(body).forEach((bt) => { if (bt.type === 'open' && (bt.name === 'button' || bt.name === 'a')) { const c = body.toLowerCase().indexOf('</' + bt.name, bt.end); btns.push(stripTags(body.slice(bt.end, c < 0 ? bt.end + 200 : c)).slice(0, 60)); } });
      if (COOKIE_TEXT_RE.test(txt)) { data.banner = { found: true, text: txt.slice(0, 400), buttons: btns, hasAccept: btns.some((b) => ACCEPT_RE.test(b)), hasReject: btns.some((b) => REJECT_RE.test(b)), hasSettings: btns.some((b) => SETTINGS_RE.test(b)) }; break; }
    }
    return data;
  }

  function stripTags(s) {
    s = String(s || ''); let out = ''; let i = 0;
    while (i < s.length) { const lt = s.indexOf('<', i); if (lt < 0) { out += s.slice(i); break; } out += s.slice(i, lt) + ' '; const gt = s.indexOf('>', lt); if (gt < 0) break; i = gt + 1; }
    return decodeEntities(out).replace(/\s+/g, ' ').trim();
  }
  function decodeEntities(s) {
    return String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d));
  }


  /* ------------------------------------------------------------------ */
  /* German texts for website findings (opts.lang === 'de')             */
  /* ------------------------------------------------------------------ */
  const FINDINGS_DE = {
    'consent-mode-granted': ['Google Consent Mode steht standardmäßig auf „granted“', 'Die Voreinstellung erlaubt Speicherung, bevor jemand zugestimmt hat. Die Google-Tags verhalten sich so, als läge eine Einwilligung vor.', 'ad_storage, analytics_storage, ad_user_data und ad_personalization standardmäßig auf „denied“ setzen und erst nach Zustimmung aktualisieren.'],
    'consent-mode-v1': ['Google Consent Mode ohne die v2-Signale', 'Eine Voreinstellung ist vorhanden, aber ad_user_data und ad_personalization fehlen. Google braucht beide für Messung und Remarketing bei Besuchern aus dem EWR.', 'ad_user_data und ad_personalization (Standard „denied“) in die Voreinstellung und in jedes Update aufnehmen.'],
    'consent-mode-unseen': ['Google Consent Mode im HTML nicht sichtbar', 'Google-Tags sind vorhanden, aber im HTML steht keine Voreinstellung. Viele Consent-Tools setzen sie per eigenem Skript, das eine serverseitige Prüfung nicht sieht.', 'Consent Mode v2 im Google Tag Assistant oder mit der Chrome-Erweiterung prüfen und sicherstellen, dass der Standard „denied“ ist.'],
    'consent-mode-missing': ['Google Consent Mode v2 ist nicht eingerichtet', 'Google-Tags laufen ohne Einwilligungs-Voreinstellung. Ohne Consent Mode v2 schränkt Google Messung und Werbefunktionen für Besucher aus dem EWR ein, und die Tags können nicht auf eine Entscheidung warten.', 'Vor dem Google-Tag eine Voreinstellung mit allen vier Signalen auf „denied“ setzen und sie aus dem Cookie-Banner aktualisieren. Die Cookie-Banner-Vorlage hier macht beides.'],
    'no-https': ['Seite nicht über HTTPS ausgeliefert', 'Personenbezogene Daten wie IP-Adressen, Cookies und Formulareingaben werden unverschlüsselt übertragen.', 'Die gesamte Website über HTTPS ausliefern, HTTP auf HTTPS umleiten und einen HSTS-Header setzen.'],
    'mixed-content': ['Gemischte Inhalte (HTTP auf einer HTTPS-Seite)', (f) => 'Einige Ressourcen werden über unverschlüsseltes HTTP geladen.', 'Alle eingebundenen Ressourcen über HTTPS laden.'],
    'tracking-without-consent': ['Tracking ohne jede Einwilligungslösung', 'Statistik- oder Marketing-Dienste sind aktiv, aber es wurde weder ein Cookie-Banner noch ein Consent-Management gefunden.', 'Einen Cookie-Banner mit gleichwertigen Buttons für Akzeptieren und Ablehnen einsetzen und diese Dienste erst nach Einwilligung laden.'],
    'tracking-before-consent': ['Tracking vor der Einwilligung', 'Diese Dienste wurden bei einem frischen Besuch geladen, bevor eine Einwilligung vorlag.', 'Skripte bis zur Einwilligung blockieren (z. B. type="text/plain" data-consent="analytics") oder Google Consent Mode v2 im Zustand „denied“ ohne Cookies nutzen.'],
    'tracking-verify-consent': ['Tracking aktiv: prüfen, ob es auf die Einwilligung wartet', 'Eine Einwilligungslösung ist vorhanden, die Dienste laufen aber. Haben Sie auf dieser Seite schon zugestimmt, ist das zu erwarten.', 'Einen „Frisch prüfen“-Scan (Cookies gelöscht) durchführen, um sicherzugehen, dass vor der Einwilligung nichts lädt.'],
    'non-essential-cookies': [(f, ctx) => ctx === 'fresh' ? 'Nicht notwendige Cookies vor der Einwilligung' : 'Nicht notwendige Cookies gesetzt', 'Es sind Statistik- oder Marketing-Cookies vorhanden.', 'Nicht notwendige Cookies erst nach Einwilligung setzen. Ausgenommen sind nur unbedingt erforderliche Cookies (§ 25 Abs. 2 TDDDG).'],
    'server-sets-tracking-cookie': ['Server setzt Tracking-Cookies schon bei der ersten Antwort', 'Bereits die erste HTTP-Antwort setzt nicht notwendige Cookies. Eine Einwilligung kann zu diesem Zeitpunkt nicht vorliegen.', 'Nicht notwendige Cookies serverseitig erst setzen, wenn die Einwilligung gespeichert ist.'],
    'banner-no-reject': ['Cookie-Banner ohne „Ablehnen“ auf der ersten Ebene', 'Ablehnen muss so einfach sein wie Zustimmen. Gefunden wurden nur Akzeptieren und gegebenenfalls Einstellungen.', 'Einen Button „Alle ablehnen“ auf der ersten Ebene ergänzen, genauso auffällig wie „Alle akzeptieren“.'],
    'google-fonts': ['Google Fonts von Google-Servern geladen', 'Die IP-Adresse jedes Besuchers wird ohne Rechtsgrundlage an Google übermittelt. Ein deutsches Gericht hat dafür Schadensersatz zugesprochen.', 'Schriften lokal einbinden (z. B. über @fontsource-Pakete oder gwfh.mranftl.com) und fonts.googleapis.com sowie fonts.gstatic.com entfernen.'],
    'remote-fonts': ['Schriften von fremden CDNs geladen', 'Externe Schriftdienste erhalten die IP-Adressen der Besucher.', 'Schriften und Icon-Sets lokal einbinden.'],
    'youtube-embed': ['YouTube ohne erweiterten Datenschutzmodus oder 2-Klick-Lösung', 'YouTube-iFrames laden sofort, setzen Cookies und übermitteln Daten an Google.', 'youtube-nocookie.com verwenden und das Video erst nach einem Klick laden (2-Klick-Lösung).'],
    'vimeo-embed': ['Vimeo ohne dnt=1 eingebunden', 'Vimeo setzt Tracking-Cookies, wenn nicht „Do Not Track“ angefordert wird.', '?dnt=1 an die Player-URL anhängen und eine 2-Klick-Lösung nutzen.'],
    'google-maps': ['Google Maps ohne Nutzeraktion geladen', 'Karten-Einbindungen übermitteln IP- und Gerätedaten sofort an Google.', 'Ein statisches Bild mit „Karte laden“-Button oder einen selbst gehosteten OpenStreetMap-Server verwenden.'],
    'social-embeds': ['Social-Media-Plugins und -Einbindungen', 'Social Plugins übermitteln beim Laden Besucherdaten an die Plattform (gemeinsame Verantwortlichkeit).', 'Einfache Teilen-Links ohne SDK oder 2-Klick-Einbindungen nutzen; bei Bedarf eine Vereinbarung nach Art. 26 DSGVO schließen.'],
    'recaptcha': ['Google reCAPTCHA im Einsatz', 'reCAPTCHA erfasst Geräte- und Verhaltensdaten und sendet sie an Google.', 'Erst nach Einwilligung laden oder auf eine datenschutzfreundliche Alternative wechseln (z. B. Friendly Captcha, ALTCHA, mCaptcha).'],
    'session-replay': ['Session-Recording-Tools', 'Session Replay kann eingegebene personenbezogene Daten, Mausbewegungen und Bildschirminhalte aufzeichnen.', 'Einwilligung einholen, alle Eingaben und sensiblen Elemente maskieren und eine Datenschutz-Folgenabschätzung dokumentieren.'],
    'high-risk-transfer': ['Datenübermittlung in Länder ohne Angemessenheitsbeschluss', 'Anbieter in Ländern ohne EU-Angemessenheitsbeschluss erhalten Besucherdaten.', 'Diese Dienste entfernen oder Standardvertragsklauseln samt Transfer Impact Assessment abschließen.'],
    'us-transfer': ['Datenübermittlungen in die USA', 'US-Anbieter erhalten Daten. Abgedeckt nur, wenn der Anbieter unter dem EU-US Data Privacy Framework zertifiziert ist; sonst sind Standardvertragsklauseln und eine Transfer-Folgenabschätzung nötig.', 'DPF-Zertifizierung jedes Anbieters prüfen, Auftragsverarbeitungsverträge (Art. 28) schließen und die Anbieter in der Datenschutzerklärung nennen.'],
    'public-cdn': ['Bibliotheken von öffentlichen CDNs geladen', 'Öffentliche CDNs erhalten die IP-Adresse jedes Besuchers und können seitenübergreifend tracken.', 'JavaScript- und CSS-Bibliotheken selbst hosten.'],
    'no-privacy-policy': ['Kein Link zur Datenschutzerklärung gefunden', 'Die Datenschutzerklärung muss von jeder Seite aus erreichbar sein.', 'Einen klar beschrifteten Link „Datenschutz“ in den Footer jeder Seite setzen.'],
    'no-impressum': ['Kein Link zum Impressum', 'Geschäftsmäßige Websites in Deutschland und Österreich brauchen ein leicht erreichbares Impressum.', 'Einen Link „Impressum“ neben dem Datenschutz-Link im Footer ergänzen.'],
    'outdated-odr-link': ['Veralteter Link zur EU-OS-Plattform', 'Die EU-Plattform zur Online-Streitbeilegung wurde am 20. Juli 2025 abgeschaltet (Verordnung (EU) 2024/3228); der Link ist tot und die Pflicht entfallen.', 'Den OS-Link aus Impressum und AGB entfernen; eine E-Mail-Adresse für Verbraucherbeschwerden angeben.'],
    'prechecked-consent': ['Vorausgewähltes Einwilligungs-Häkchen', 'Eine Einwilligung durch vorausgewählte Kästchen ist unwirksam; sie muss aktiv erteilt werden.', 'Häkchen für Einwilligung, Newsletter und Werbung standardmäßig leer lassen.'],
    'form-no-notice': ['Formulare ohne Datenschutzhinweis', 'Formulare fragen personenbezogene Daten ab, verweisen aber nicht auf die Datenschutzerklärung.', 'Einen kurzen Hinweis am Absende-Button ergänzen: Zweck, Rechtsgrundlage und Link zur Datenschutzerklärung.'],
    'form-insecure-action': ['Formular sendet personenbezogene Daten über HTTP', 'Formulardaten werden unverschlüsselt übertragen.', 'Eine HTTPS-Adresse als Formularziel verwenden.'],
    'password-over-http': ['Passwortfeld auf einer Seite ohne HTTPS', 'Zugangsdaten können abgefangen werden.', 'Login-Seiten ausschließlich über HTTPS ausliefern.'],
    'cookie-not-secure': ['Cookies ohne Secure-Flag', 'Eigene Cookies könnten über HTTP übertragen werden.', 'Secure setzen (bei Sitzungs-Cookies zusätzlich HttpOnly und SameSite=Lax/Strict).'],
    'session-cookie-httponly': ['Sitzungs-Cookie per JavaScript lesbar', 'Sitzungs- und Login-Cookies ohne HttpOnly können per XSS gestohlen werden.', 'HttpOnly für Sitzungs- und Authentifizierungs-Cookies setzen.'],
    'cookie-lifetime': ['Tracking-Cookies laufen länger als 13 Monate', 'Aufsichtsbehörden (z. B. die CNIL) empfehlen höchstens 13 Monate für Reichweitenmessung.', 'Laufzeit verkürzen und die Einwilligung regelmäßig erneut einholen.'],
    'unknown-cookies': ['Nicht zugeordnete Cookies', 'Einige Cookies konnten nicht automatisch eingeordnet werden.', 'Zweck, Laufzeit und Anbieter jedes Cookies in der Cookie-Richtlinie dokumentieren.'],
    'storage-tracking': ['Tracking-Kennungen im Web Storage', 'Für localStorage und sessionStorage gelten dieselben Einwilligungsregeln wie für Cookies (§ 25 TDDDG).', 'Diese Einträge erst nach Einwilligung schreiben.'],
    'no-hsts': ['HSTS-Header fehlt', 'Browser verbinden sich eventuell zuerst über HTTP.', 'Strict-Transport-Security: max-age=31536000; includeSubDomains setzen.'],
    'no-referrer-policy': ['Keine Referrer-Policy', 'Vollständige Seitenadressen, die personenbezogene Daten enthalten können, gelangen an Dritte.', 'Referrer-Policy: strict-origin-when-cross-origin (oder strenger) setzen.'],
    'server-version': ['Serverversion sichtbar', 'Der Server-Header verrät Softwareversionen.', 'Versionsangaben ausblenden.']
  };
  const PASSED_DE = { 'Served over HTTPS': 'Über HTTPS ausgeliefert', 'Banner offers Accept and Reject': 'Banner bietet Akzeptieren und Ablehnen', 'Privacy policy link present': 'Link zur Datenschutzerklärung vorhanden', 'Impressum / legal notice link present': 'Impressum-Link vorhanden', 'Google Consent Mode v2 default found': 'Google Consent Mode v2 voreingestellt' };
  function localizeReport(r, lang) {
    if (lang !== 'de') return r;
    r.findings.forEach((f) => {
      const d = FINDINGS_DE[f.id]; if (!d) return;
      const val = (x) => (typeof x === 'function' ? x(f, r.consentContext) : x);
      f.title = val(d[0]); f.description = val(d[1]); f.recommendation = val(d[2]);
    });
    r.passed = r.passed.map((p) => PASSED_DE[p] || p.replace('Consent banner / CMP detected', 'Cookie-Banner / Consent-Management erkannt'));
    r.disclaimer = 'Automatische technische Prüfung, keine Rechtsberatung.';
    r.lang = 'de';
    return r;
  }

  /* ------------------------------------------------------------------ */
  /* Page analysis                                                      */
  /* ------------------------------------------------------------------ */

  /**
   * @param {object} data   Output of extractFromDocument / extractFromHtml, optionally enriched with:
   *   cookies: [{name, domain, secure, httpOnly, sameSite, expirationDate, session}] (Chrome cookies API)
   *   requests: [{url, type, time}] (observed network requests)
   *   responseHeaders: {header: value} of the main document (server scan)
   *   setCookieHeaders: string[] (server scan)
   * @param {object} opts   { consentContext: 'fresh' | 'unknown', region: 'DE' | 'EU' }
   */
  function analyzePage(data, opts) {
    opts = Object.assign({ consentContext: 'unknown', region: 'EU' }, opts || {});
    data = Object.assign(emptyData(data && data.url), data || {});
    data.url = normalizeUrl(data.url);
    ['scripts', 'inlineScripts', 'iframes', 'stylesheets', 'inlineStyles', 'media', 'links', 'forms', 'looseCheckboxes', 'cmpDom', 'documentCookies', 'requests', 'cookies', 'setCookieHeaders'].forEach((k) => { if (!Array.isArray(data[k])) data[k] = []; });
    if (!data.storage || typeof data.storage !== 'object') data.storage = { local: [], session: [] };
    if (!data.banner) data.banner = { found: false };
    const findings = []; const passed = [];
    const add = (f) => findings.push(Object.assign({ evidence: [], references: [] }, f));

    const pageUrl = safeUrl(data.url);
    const pageHost = pageUrl ? pageUrl.hostname.toLowerCase() : '';
    const firstParty = registrableDomain(pageHost);
    const isHttps = pageUrl ? pageUrl.protocol === 'https:' : false;
    const isLocal = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(pageHost) || !pageHost;

    // --- Collect all resource URLs -------------------------------------
    const resources = [];
    const pushRes = (u, kind) => { if (u && /^https?:/i.test(u)) resources.push({ url: u, kind }); };
    data.scripts.forEach((s) => pushRes(s.src, 'script'));
    data.iframes.forEach((f) => pushRes(f.src, 'iframe'));
    data.stylesheets.forEach((s) => pushRes(s, 'stylesheet'));
    data.media.forEach((s) => pushRes(s, 'media'));
    (data.requests || []).forEach((r) => pushRes(r.url, r.type || 'request'));
    // @import / url() inside inline styles
    data.inlineStyles.forEach((css) => {
      const re = /(?:@import\s+(?:url\()?|url\()\s*['"]?(https?:\/\/[^'")\s]+)/gi; let m;
      while ((m = re.exec(css))) pushRes(m[1], 'css-import');
    });

    // --- Third parties & trackers --------------------------------------
    const thirdParties = new Map(); // host -> {host, tracker, kinds:Set, count}
    const trackers = new Map();     // id -> {..tracker, evidence:Set}
    for (const r of resources) {
      const h = hostOf(r.url);
      if (!h) continue;
      const tracker = lookupTracker(r.url);
      const isThird = registrableDomain(h) !== firstParty;
      if (isThird) {
        const tp = thirdParties.get(h) || { host: h, tracker: tracker ? tracker.id : null, trackerName: tracker ? tracker.name : null, country: tracker ? tracker.country : null, kinds: new Set(), count: 0 };
        tp.kinds.add(r.kind); tp.count++; thirdParties.set(h, tp);
      }
      if (tracker && isThird) {
        const t = trackers.get(tracker.id) || Object.assign({}, tracker, { evidence: new Set() });
        if (t.evidence.size < 6) t.evidence.add(trim(r.url, 140));
        trackers.set(tracker.id, t);
      }
    }
    // inline signatures
    const inlineAll = data.inlineScripts.join('\n');
    for (const t of TRACKERS) {
      if (!t.inline) continue;
      for (const re of t.inline) {
        if (re.test(inlineAll)) {
          const tr = trackers.get(t.id) || Object.assign({}, t, { evidence: new Set() });
          tr.evidence.add('inline script matches ' + re.source.slice(0, 50));
          trackers.set(t.id, tr);
          break;
        }
      }
    }
    // CMP
    const cmpNames = new Set(data.cmpDom || []);
    resources.forEach((r) => { const c = lookupCmpByUrl(r.url); if (c) cmpNames.add(c); });
    if (/__tcfapi|__cmp\s*\(/.test(inlineAll)) cmpNames.add('IAB TCF CMP');
    const hasCmp = cmpNames.size > 0 || (data.banner && data.banner.found);

    // --- Cookies ---------------------------------------------------------
    const cookieMap = new Map();
    (data.cookies || []).forEach((c) => cookieMap.set(c.name + '|' + (c.domain || ''), Object.assign({}, c)));
    (data.documentCookies || []).forEach((name) => { if (![...cookieMap.values()].some((c) => c.name === name)) cookieMap.set(name + '|' + pageHost, { name, domain: pageHost }); });
    (data.setCookieHeaders || []).forEach((h) => {
      const c = parseSetCookie(h, pageHost);
      if (c) { c.fromServer = true; cookieMap.set(c.name + '|' + c.domain, c); }
    });
    const cookies = [...cookieMap.values()].map((c) => {
      const cls = classifyCookie(c.name);
      const dom = (c.domain || pageHost).replace(/^\./, '');
      const lifetimeDays = c.expirationDate ? Math.round((c.expirationDate * 1000 - Date.now()) / 86400000) : (c.maxAgeDays != null ? c.maxAgeDays : null);
      return Object.assign({}, c, cls, { domain: dom, thirdParty: registrableDomain(dom) !== firstParty, lifetimeDays });
    });
    const nonEssentialCookies = cookies.filter((c) => NON_ESSENTIAL.includes(c.category));

    // --- Findings: transport -----------------------------------------------
    if (!isHttps && !isLocal && pageUrl) {
      add({ id: 'no-https', severity: 'critical', title: 'Page not served over HTTPS', description: 'Personal data (including IP addresses, cookies and form input) travels unencrypted.', recommendation: 'Serve the entire site over HTTPS and redirect HTTP → HTTPS. Add an HSTS header.', references: REFS.security });
    } else if (isHttps) passed.push('Served over HTTPS');

    if (isHttps) {
      const mixed = resources.filter((r) => /^http:\/\//i.test(r.url));
      if (mixed.length) add({ id: 'mixed-content', severity: 'medium', title: 'Mixed content (HTTP resources on an HTTPS page)', description: mixed.length + ' resource(s) are loaded over plain HTTP.', recommendation: 'Load all sub-resources via HTTPS.', references: REFS.security, evidence: uniq(mixed.map((r) => trim(r.url, 120))).slice(0, 8) });
    }

    // --- Findings: tracking & consent --------------------------------------
    const trackerList = [...trackers.values()].map((t) => Object.assign({}, t, { evidence: [...t.evidence], transfer: transferRisk(t.country) }));
    const consentRequiring = trackerList.filter((t) => !t.lowRisk && ['analytics', 'marketing', 'session-replay', 'social', 'ab-testing', 'tag-manager', 'video', 'maps', 'chat', 'push'].includes(t.category));
    const hardTrackers = consentRequiring.filter((t) => ['analytics', 'marketing', 'session-replay', 'ab-testing'].includes(t.category));

    if (hasCmp) passed.push('Consent banner / CMP detected' + (cmpNames.size ? ' (' + [...cmpNames].join(', ') + ')' : ''));

    // Google Consent Mode v2 (required by Google for ads features in the EEA since March 2024)
    const googleTags = trackerList.filter((t) => ['google-analytics', 'google-ads', 'google-tag-manager'].includes(t.id));
    if (googleTags.length) {
      const m = /gtag\(\s*['"]consent['"]\s*,\s*['"]default['"]\s*,\s*\{([\s\S]{0,600}?)\}/.exec(inlineAll) || /['"]consent['"]\s*,\s*['"]default['"]\s*,\s*\{([\s\S]{0,600}?)\}/.exec(inlineAll);
      const cmEvidence = googleTags.map((t) => t.name);
      if (m) {
        const body = m[1];
        if (/(ad_storage|analytics_storage|ad_user_data|ad_personalization)['"]?\s*:\s*['"]granted/.test(body) && !/region\s*:/.test(body)) {
          add({ id: 'consent-mode-granted', severity: 'high', title: 'Google Consent Mode defaults to "granted"', description: 'The consent default allows storage before anyone agreed, so Google tags behave as if consent was given.', recommendation: 'Set ad_storage, analytics_storage, ad_user_data and ad_personalization to "denied" by default and update them only after the visitor agrees.', references: REFS.consent, evidence: [trim(body.replace(/\s+/g, ' '), 140)] });
        } else if (!/ad_user_data/.test(body) || !/ad_personalization/.test(body)) {
          add({ id: 'consent-mode-v1', severity: 'medium', title: 'Google Consent Mode without the v2 signals', description: 'A consent default is set, but ad_user_data and ad_personalization are missing. Google needs both for measurement and remarketing of EEA visitors.', recommendation: 'Add ad_user_data and ad_personalization (default "denied") to the consent default and to every consent update.', references: REFS.consent, evidence: [trim(body.replace(/\s+/g, ' '), 140)] });
        } else passed.push('Google Consent Mode v2 default found');
      } else if (hasCmp) {
        add({ id: 'consent-mode-unseen', severity: 'info', title: 'Google Consent Mode not visible in the page', description: 'Google tags are present, but no consent default appears in the HTML. Many consent tools set it from their own script, which a server-side check cannot see.', recommendation: 'Confirm Consent Mode v2 in Google Tag Assistant or with the Chrome extension, and make sure the default is "denied".', references: REFS.consent, evidence: cmEvidence });
      } else {
        add({ id: 'consent-mode-missing', severity: 'medium', title: 'Google Consent Mode v2 is not set up', description: 'Google tags run without a consent default. Without Consent Mode v2, Google limits measurement and ads features for EEA visitors, and the tags cannot wait for a decision.', recommendation: 'Add a consent default with all four signals set to "denied" before the Google tag, and update it from your cookie banner. The cookie banner template here does both.', references: REFS.consent, evidence: cmEvidence });
      }
    }

    if (hardTrackers.length && !hasCmp) {
      add({ id: 'tracking-without-consent', severity: 'critical', title: 'Tracking without any consent mechanism', description: 'Analytics/marketing tools are active but no cookie banner or consent management platform was found.', recommendation: 'Implement a consent banner (equal "Accept" and "Reject" buttons) and only load these tools after opt-in consent.', references: REFS.consent, evidence: hardTrackers.map((t) => t.name) });
    } else if (hardTrackers.length && opts.consentContext === 'fresh') {
      add({ id: 'tracking-before-consent', severity: 'high', title: 'Trackers fire before consent', description: 'These tools loaded on a fresh visit before any consent was given.', recommendation: 'Block the scripts until consent (e.g. type="text/plain" data-consent="analytics", or Google Consent Mode v2 in "denied" state with no cookies).', references: REFS.consent, evidence: hardTrackers.map((t) => t.name) });
    } else if (hardTrackers.length) {
      add({ id: 'tracking-verify-consent', severity: 'medium', title: 'Tracking tools active — verify they wait for consent', description: 'A consent mechanism exists, but these tools are loaded. If you previously accepted cookies on this site this is expected.', recommendation: 'Run a "fresh scan" (cookies cleared) to verify nothing loads before opt-in.', references: REFS.consent, evidence: hardTrackers.map((t) => t.name) });
    }

    if (nonEssentialCookies.length) {
      const sev = !hasCmp ? 'high' : (opts.consentContext === 'fresh' ? 'high' : 'low');
      add({ id: 'non-essential-cookies', severity: sev, title: 'Non-essential cookies set' + (opts.consentContext === 'fresh' ? ' before consent' : ''), description: nonEssentialCookies.length + ' analytics/marketing cookie(s) are present.', recommendation: 'Non-essential cookies may only be set after consent. Only strictly necessary cookies are exempt.', references: REFS.consent, evidence: nonEssentialCookies.slice(0, 15).map((c) => c.name + ' (' + c.vendor + ', ' + c.domain + ')') });
    }
    const serverTracking = cookies.filter((c) => c.fromServer && NON_ESSENTIAL.includes(c.category));
    if (serverTracking.length) add({ id: 'server-sets-tracking-cookie', severity: 'high', title: 'Server sets tracking cookies on first response', description: 'The very first HTTP response sets non-essential cookies — impossible to have consent at that point.', recommendation: 'Do not set non-essential cookies server-side until consent is stored.', references: REFS.consent, evidence: serverTracking.map((c) => c.name) });

    const banner = data.banner || {};
    if (banner.found) {
      if (banner.hasAccept && !banner.hasReject) {
        add({ id: 'banner-no-reject', severity: 'medium', title: 'Cookie banner lacks a first-layer "Reject" option', description: 'Refusing must be as easy as accepting. Only "Accept"' + (banner.hasSettings ? ' and settings' : '') + ' buttons were detected.', recommendation: 'Add a "Reject all" button on the first layer with the same prominence as "Accept all".', references: ['EDPB Cookie Banner Taskforce report (Jan 2023)', 'GDPR Art. 7(3)'].concat(REFS.consent.slice(0, 1)), evidence: (banner.buttons || []).slice(0, 6) });
      } else if (banner.hasAccept && banner.hasReject) passed.push('Banner offers Accept and Reject');
    }

    // Fonts
    const gf = trackers.get('google-fonts');
    if (gf) add({ id: 'google-fonts', severity: 'high', title: 'Google Fonts loaded from Google servers', description: 'Each visitor\'s IP address is sent to Google without a legal basis. A German court awarded damages for this.', recommendation: 'Self-host the fonts (e.g. via @fontsource packages or gwfh.mranftl.com) and remove fonts.googleapis.com / fonts.gstatic.com.', references: REFS.fonts.concat(REFS.transfer), evidence: [...gf.evidence] });
    const otherFonts = trackerList.filter((t) => t.category === 'fonts' && t.id !== 'google-fonts');
    if (otherFonts.length) add({ id: 'remote-fonts', severity: 'medium', title: 'Fonts loaded from third-party CDNs', description: 'Remote font services receive visitor IP addresses.', recommendation: 'Self-host fonts and icon sets.', references: REFS.minimisation, evidence: otherFonts.map((t) => t.name) });

    // Embeds
    const ytIframes = data.iframes.filter((f) => /youtube\.com\/embed|youtu\.be/i.test(f.src || '') && !f.lazy);
    if (ytIframes.length) add({ id: 'youtube-embed', severity: 'medium', title: 'YouTube embedded without privacy mode / 2-click', description: ytIframes.length + ' YouTube iframe(s) load immediately and set cookies / transfer data to Google.', recommendation: 'Use youtube-nocookie.com and a 2-click placeholder (load the iframe only after the user clicks).', references: REFS.consent, evidence: ytIframes.map((f) => trim(f.src, 120)).slice(0, 5) });
    const vimeo = data.iframes.filter((f) => /player\.vimeo\.com/i.test(f.src || '') && !/[?&]dnt=1/.test(f.src) && !f.lazy);
    if (vimeo.length) add({ id: 'vimeo-embed', severity: 'low', title: 'Vimeo embedded without dnt=1', description: 'Vimeo sets tracking cookies unless "Do Not Track" is requested.', recommendation: 'Append ?dnt=1 to the player URL and use a 2-click placeholder.', references: REFS.consent, evidence: vimeo.map((f) => trim(f.src, 120)).slice(0, 5) });
    const maps = data.iframes.filter((f) => /google\.[a-z.]+\/maps|maps\.google/i.test(f.src || '') && !f.lazy);
    if (maps.length || trackers.has('google-maps')) add({ id: 'google-maps', severity: 'medium', title: 'Google Maps loaded without user action', description: 'Maps embeds transfer IP and device data to Google immediately.', recommendation: 'Use a static image with a "Load map" button, or a self-hosted OpenStreetMap tile server.', references: REFS.consent.concat(REFS.transfer), evidence: maps.map((f) => trim(f.src, 120)).slice(0, 3) });
    const social = trackerList.filter((t) => t.category === 'social');
    if (social.length) add({ id: 'social-embeds', severity: 'medium', title: 'Social media plugins / embeds', description: 'Social plugins transmit visitor data to the platform on page load (joint controllership).', recommendation: 'Use plain share links (no SDK) or 2-click embeds, and a joint-controller agreement where needed.', references: ['CJEU C-40/17 (Fashion ID)'].concat(REFS.consent.slice(0, 1)), evidence: social.map((t) => t.name) });
    if (trackers.has('recaptcha')) add({ id: 'recaptcha', severity: 'medium', title: 'Google reCAPTCHA in use', description: 'reCAPTCHA collects device and behavioural data and sends it to Google.', recommendation: 'Load it only after consent, or switch to an EU/privacy-friendly alternative (e.g. Friendly Captcha, ALTCHA, mCaptcha).', references: REFS.consent.concat(REFS.transfer), evidence: [...trackers.get('recaptcha').evidence] });

    const replay = trackerList.filter((t) => t.category === 'session-replay');
    if (replay.length) add({ id: 'session-replay', severity: 'medium', title: 'Session recording tools', description: 'Session replay can capture typed personal data, mouse movements and screen content.', recommendation: 'Require consent, mask all inputs and sensitive elements, and document a DPIA.', references: REFS.consent.concat(['GDPR Art. 35']), evidence: replay.map((t) => t.name) });

    // Transfers
    const thirdCountry = trackerList.filter((t) => t.transfer === 'third-country');
    if (thirdCountry.length) add({ id: 'high-risk-transfer', severity: 'high', title: 'Data sent to countries without adequacy', description: 'Vendors located in countries without an EU adequacy decision receive visitor data.', recommendation: 'Remove these services or put SCCs and a transfer impact assessment in place.', references: REFS.transfer, evidence: thirdCountry.map((t) => t.name + ' (' + t.country + ')') });
    const usVendors = uniq(trackerList.filter((t) => t.transfer === 'conditional').map((t) => t.vendor));
    if (usVendors.length) add({ id: 'us-transfer', severity: 'low', title: 'US data transfers', description: usVendors.length + ' US vendor(s) receive data. ' + CONDITIONAL.US, recommendation: 'Check each vendor\'s DPF certification, sign DPAs (Art. 28) and list them in your privacy policy.', references: REFS.transfer.concat(['EU-US DPF adequacy decision (10 Jul 2023)']), evidence: usVendors });

    const cdns = trackerList.filter((t) => t.category === 'cdn');
    if (cdns.length) add({ id: 'public-cdn', severity: 'low', title: 'Libraries loaded from public CDNs', description: 'Public CDNs receive each visitor\'s IP address and can track across sites.', recommendation: 'Bundle/self-host JavaScript and CSS libraries.', references: REFS.minimisation, evidence: uniq(cdns.flatMap((t) => t.evidence)).slice(0, 6) });

    // --- Findings: transparency --------------------------------------------
    const privacyLinks = data.links.filter((l) => PRIVACY_LINK_RE.test(l.text + ' ' + l.title + ' ' + (l.href || '')));
    if (!privacyLinks.length) add({ id: 'no-privacy-policy', severity: 'high', title: 'No privacy policy link found', description: 'Visitors must be able to reach the privacy notice from every page.', recommendation: 'Add a clearly labelled "Privacy Policy" link to the footer of every page.', references: REFS.transparency });
    else passed.push('Privacy policy link present');

    const germanContext = /^de|^at/i.test(data.lang || '') || /\.(de|at)$/.test(pageHost) || opts.region === 'DE';
    const imprintLinks = data.links.filter((l) => IMPRINT_LINK_RE.test(l.text + ' ' + l.title + ' ' + (l.href || '')));
    if (germanContext && !imprintLinks.length) add({ id: 'no-impressum', severity: 'medium', title: 'No Impressum / legal notice link', description: 'Commercial websites targeting Germany/Austria must provide an easily reachable Impressum.', recommendation: 'Add an "Impressum" link next to the privacy policy link in the footer.', references: REFS.impressum });
    else if (imprintLinks.length) passed.push('Impressum / legal notice link present');

    const odr = data.links.filter((l) => /ec\.europa\.eu\/(?:consumers\/)?odr/i.test(l.href || ''));
    if (odr.length) add({ id: 'outdated-odr-link', severity: 'low', title: 'Outdated link to the EU ODR platform', description: 'The EU online dispute resolution platform was shut down on 20 July 2025 (Regulation (EU) 2024/3228); the link is dead and the duty to show it no longer applies.', recommendation: 'Remove the ODR link from the Impressum/terms; keep an email address for consumer complaints.', references: ['Regulation (EU) 2024/3228'], evidence: uniq(odr.map((l) => l.href)).slice(0, 3) });

    // --- Findings: forms ---------------------------------------------------
    const formIssues = { prechecked: [], noNotice: 0, insecure: [], passwordHttp: false };
    const checkPrechecked = (cb, ctx) => { if (cb.checked && CONSENT_CHECKBOX_RE.test((cb.label || '') + ' ' + (cb.name || ''))) formIssues.prechecked.push((cb.label || cb.name || 'checkbox').slice(0, 80) + (ctx ? ' [' + ctx + ']' : '')); };
    data.forms.forEach((f, i) => {
      const pii = f.inputs.filter((inp) => ['email', 'tel', 'password', 'textarea'].includes(inp.type) || PII_INPUT_RE.test(inp.name + ' ' + inp.id + ' ' + inp.autocomplete + ' ' + inp.label));
      f.inputs.filter((inp) => inp.type === 'checkbox').forEach((cb) => checkPrechecked(cb, 'form ' + (i + 1)));
      const isSearch = f.inputs.length <= 2 && f.inputs.every((inp) => inp.type === 'search' || /search|suche|query|^q$|^s$/i.test(inp.name));
      if (pii.length && !isSearch && !f.hasPrivacyReference && !f.inputs.some((p) => p.type === 'password')) formIssues.noNotice++;
      if (f.action && /^http:\/\//i.test(f.action) && pii.length) formIssues.insecure.push(trim(f.action, 100));
      if (!isHttps && !isLocal && f.inputs.some((inp) => inp.type === 'password')) formIssues.passwordHttp = true;
    });
    (data.looseCheckboxes || []).forEach((cb) => checkPrechecked(cb));
    if (formIssues.prechecked.length) add({ id: 'prechecked-consent', severity: 'high', title: 'Pre-ticked consent checkbox', description: 'Consent via pre-ticked boxes is invalid — it must be an active opt-in.', recommendation: 'Leave consent/newsletter/marketing checkboxes unchecked by default.', references: REFS.planet49, evidence: formIssues.prechecked });
    if (formIssues.noNotice) add({ id: 'form-no-notice', severity: 'medium', title: 'Forms collect personal data without privacy notice', description: formIssues.noNotice + ' form(s) ask for personal data but contain no reference to the privacy policy.', recommendation: 'Add a short notice near the submit button: purpose, legal basis and a link to the privacy policy.', references: REFS.transparency });
    if (formIssues.insecure.length) add({ id: 'form-insecure-action', severity: 'high', title: 'Form submits personal data over HTTP', description: 'Form data is transmitted unencrypted.', recommendation: 'Use an HTTPS form action.', references: REFS.security, evidence: formIssues.insecure });
    if (formIssues.passwordHttp) add({ id: 'password-over-http', severity: 'critical', title: 'Password field on non-HTTPS page', description: 'Login credentials can be intercepted.', recommendation: 'Serve login pages over HTTPS only.', references: REFS.security });

    // --- Findings: cookie attributes ---------------------------------------
    if (isHttps && data.cookies && data.cookies.length) {
      const insecure = cookies.filter((c) => c.secure === false && !c.thirdParty);
      if (insecure.length) add({ id: 'cookie-not-secure', severity: 'low', title: 'Cookies without Secure flag', description: insecure.length + ' first-party cookie(s) could be sent over HTTP.', recommendation: 'Set Secure (and HttpOnly + SameSite=Lax/Strict for session cookies).', references: REFS.security, evidence: insecure.slice(0, 10).map((c) => c.name) });
      const sessionNoHttpOnly = cookies.filter((c) => c.category === 'necessary' && /sess|sid|auth|token/i.test(c.name) && c.httpOnly === false);
      if (sessionNoHttpOnly.length) add({ id: 'session-cookie-httponly', severity: 'medium', title: 'Session cookie readable by JavaScript', description: 'Session/auth cookies without HttpOnly can be stolen via XSS.', recommendation: 'Set HttpOnly on session and authentication cookies.', references: REFS.security, evidence: sessionNoHttpOnly.map((c) => c.name) });
    }
    const longLived = cookies.filter((c) => NON_ESSENTIAL.includes(c.category) && c.lifetimeDays > 395);
    if (longLived.length) add({ id: 'cookie-lifetime', severity: 'low', title: 'Tracking cookies live longer than 13 months', description: 'Supervisory authorities (e.g. CNIL) recommend a maximum of 13 months for audience-measurement cookies.', recommendation: 'Reduce cookie lifetime and re-ask for consent periodically.', references: ['CNIL guidelines on cookies (2020)'].concat(REFS.minimisation.slice(0, 1)), evidence: longLived.slice(0, 10).map((c) => c.name + ' (' + c.lifetimeDays + ' days)') });
    const unknown = cookies.filter((c) => c.category === 'unknown');
    if (unknown.length) add({ id: 'unknown-cookies', severity: 'info', title: 'Unclassified cookies', description: unknown.length + ' cookie(s) could not be categorised automatically.', recommendation: 'Document purpose, duration and provider of every cookie in your cookie policy.', references: REFS.transparency.slice(1, 2), evidence: unknown.slice(0, 15).map((c) => c.name + ' (' + c.domain + ')') });

    // Storage
    const trackerKeys = (data.storage.local || []).concat(data.storage.session || []).filter((k) => /^(_hj|amplitude|mp_|ajs_|_ga|__anon_id|ph_|_fbp|_uet|_clck|tt_|_pin|intercom|optimizely|segment|__mp|_ttp|_ym)/i.test(k));
    if (trackerKeys.length) add({ id: 'storage-tracking', severity: 'low', title: 'Tracking identifiers in Web Storage', description: 'localStorage/sessionStorage access is covered by the same consent rules as cookies.', recommendation: 'Only write these keys after consent.', references: REFS.consent, evidence: trackerKeys.slice(0, 10) });

    // Headers (server mode)
    if (data.responseHeaders) {
      const h = lowerKeys(data.responseHeaders);
      if (isHttps && !h['strict-transport-security']) add({ id: 'no-hsts', severity: 'low', title: 'HSTS header missing', description: 'Browsers may connect via HTTP first.', recommendation: 'Add Strict-Transport-Security: max-age=31536000; includeSubDomains', references: REFS.security });
      if (!h['referrer-policy'] && !data.metaReferrer && thirdParties.size) add({ id: 'no-referrer-policy', severity: 'low', title: 'No Referrer-Policy', description: 'Full page URLs (which can contain personal data) may leak to third parties.', recommendation: 'Set Referrer-Policy: strict-origin-when-cross-origin (or stricter).', references: REFS.minimisation });
      if (h['server'] && /\d/.test(h['server'])) add({ id: 'server-version', severity: 'info', title: 'Server version disclosed', description: 'The Server header reveals software versions: ' + trim(h['server'], 60), recommendation: 'Hide version banners.', references: REFS.security });
    }

    // --- Score -----------------------------------------------------------------
    const summary = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    let penalty = 0;
    findings.forEach((f) => { summary[f.severity]++; penalty += SEVERITY_PENALTY[f.severity]; });
    const score = Math.max(0, 100 - penalty);
    findings.sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity));

    return localizeReport({
      tool: 'GDPR Compliance Suite', version: VERSION, url: data.url, title: data.title, scannedAt: new Date().toISOString(),
      consentContext: opts.consentContext, score, grade: gradeFor(score, summary), summary, findings, passed,
      trackers: trackerList.map((t) => ({ id: t.id, name: t.name, category: t.category, vendor: t.vendor, country: t.country, transfer: t.transfer, note: t.note || '', evidence: t.evidence })),
      cmp: { detected: hasCmp, names: [...cmpNames], banner: banner.found ? { hasAccept: !!banner.hasAccept, hasReject: !!banner.hasReject, hasSettings: !!banner.hasSettings, buttons: banner.buttons || [] } : null },
      cookies: cookies.map((c) => ({ name: c.name, domain: c.domain, vendor: c.vendor, category: c.category, thirdParty: c.thirdParty, secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite, lifetimeDays: c.lifetimeDays, fromServer: !!c.fromServer })),
      thirdParties: [...thirdParties.values()].map((t) => ({ host: t.host, tracker: t.trackerName, country: t.country, transfer: transferRisk(t.country), kinds: [...t.kinds], count: t.count })).sort((a, b) => b.count - a.count),
      forms: data.forms.length,
      disclaimer: 'Automated technical check — not legal advice.'
    }, opts.lang);
  }

  function gradeFor(score, s) {
    if (s.critical) return score >= 50 ? 'D' : 'F';
    if (score >= 90) return 'A';
    if (score >= 75) return 'B';
    if (score >= 60) return 'C';
    if (score >= 40) return 'D';
    return 'F';
  }

  function parseSetCookie(header, defaultDomain) {
    const parts = String(header).split(';').map((p) => p.trim());
    const [nv, ...attrs] = parts;
    const eq = nv.indexOf('=');
    if (eq < 1) return null;
    const c = { name: nv.slice(0, eq).trim(), domain: defaultDomain, secure: false, httpOnly: false, sameSite: 'unspecified', session: true };
    attrs.forEach((a) => {
      const [k, ...v] = a.split('='); const key = k.toLowerCase(); const val = v.join('=');
      if (key === 'domain') c.domain = val.replace(/^\./, '');
      else if (key === 'secure') c.secure = true;
      else if (key === 'httponly') c.httpOnly = true;
      else if (key === 'samesite') c.sameSite = val.toLowerCase();
      else if (key === 'max-age') { c.maxAgeDays = Math.round(+val / 86400); c.session = false; }
      else if (key === 'expires') { const t = Date.parse(val); if (!isNaN(t)) { c.expirationDate = t / 1000; c.session = false; } }
    });
    return c;
  }

  /* ------------------------------------------------------------------ */
  /* Code analysis (VS Code / Cursor extension, CLI, web code scanner)  */
  /* ------------------------------------------------------------------ */

  const PII_TERMS = [
    // [normalised term, category, exactOnly]
    ['ipaddress', 'online-identifier'], ['ipaddr', 'online-identifier'], ['remoteaddr', 'online-identifier'], ['ip', 'online-identifier', true],
    ['deviceid', 'online-identifier'], ['useragent', 'online-identifier'], ['advertisingid', 'online-identifier'], ['idfa', 'online-identifier', true], ['gaid', 'online-identifier', true], ['cookieid', 'online-identifier'], ['sessionid', 'online-identifier'],
    ['email', 'contact'], ['emailaddress', 'contact'], ['mail', 'contact', true], ['phone', 'contact'], ['mobile', 'contact', true], ['telephone', 'contact'], ['telefon', 'contact'], ['fax', 'contact', true],
    ['street', 'contact'], ['address', 'contact'], ['adresse', 'contact'], ['zipcode', 'contact'], ['zip', 'contact', true], ['postcode', 'contact'], ['postalcode', 'contact'], ['plz', 'contact', true], ['city', 'contact', true],
    ['firstname', 'identity'], ['lastname', 'identity'], ['fullname', 'identity'], ['surname', 'identity'], ['givenname', 'identity'], ['familyname', 'identity'], ['vorname', 'identity'], ['nachname', 'identity'], ['username', 'identity'],
    ['dateofbirth', 'identity'], ['birthdate', 'identity'], ['birthday', 'identity'], ['dob', 'identity', true], ['geburtsdatum', 'identity'], ['gender', 'identity'], ['nationality', 'identity'], ['age', 'identity', true],
    ['passport', 'government-id'], ['nationalid', 'government-id'], ['ssn', 'government-id', true], ['socialsecurity', 'government-id'], ['taxid', 'government-id'], ['steuerid', 'government-id'], ['personalausweis', 'government-id'], ['idcard', 'government-id'], ['driverslicense', 'government-id'], ['driverlicense', 'government-id'], ['svnr', 'government-id', true],
    ['iban', 'financial'], ['bic', 'financial', true], ['creditcard', 'financial'], ['cardnumber', 'financial'], ['cvv', 'financial', true], ['cvc', 'financial', true], ['accountnumber', 'financial'], ['salary', 'financial'], ['income', 'financial'], ['gehalt', 'financial'],
    ['latitude', 'location'], ['longitude', 'location'], ['geolocation', 'location'], ['gps', 'location', true], ['lat', 'location', true], ['lng', 'location', true], ['coordinates', 'location'],
    ['password', 'credentials'], ['passwd', 'credentials'], ['pwd', 'credentials', true], ['passwordhash', 'credentials'], ['securityanswer', 'credentials'], ['pin', 'credentials', true],
    // Art. 9 special categories
    ['health', 'special-category'], ['medical', 'special-category'], ['diagnosis', 'special-category'], ['disability', 'special-category'], ['illness', 'special-category'], ['medication', 'special-category'], ['allergy', 'special-category'], ['allergies', 'special-category'], ['bloodtype', 'special-category'], ['pregnan', 'special-category'],
    ['religion', 'special-category'], ['religious', 'special-category'], ['confession', 'special-category'], ['konfession', 'special-category'], ['ethnicity', 'special-category'], ['ethnic', 'special-category'], ['race', 'special-category', true],
    ['sexualorientation', 'special-category'], ['sexuality', 'special-category'], ['politicalopinion', 'special-category'], ['politicalparty', 'special-category'], ['unionmember', 'special-category'], ['tradeunion', 'special-category'],
    ['biometric', 'special-category'], ['faceid', 'special-category'], ['facetemplate', 'special-category'], ['fingerprinttemplate', 'special-category'], ['genetic', 'special-category'], ['dna', 'special-category', true]
  ];
  const PII_EXCLUDE = /^(emailer|emails?sent|mailer|mailto|ipc|ipv4|ipv6|ipsum|zipfile|zipped|unzip|address(?:able|book)?space|addressof|readdress|ageing|agent|pinned|pinterest|spinner|pipeline|raceCondition|race_condition|trace|embrace|grace)$/i;

  function classifyIdentifier(id) {
    if (!id || id.length < 2 || PII_EXCLUDE.test(id)) return null;
    const norm = id.toLowerCase().replace(/[_\-\s.]/g, '');
    if (norm.length > 40) return null;
    // split camelCase/snake to words for exact matching
    const words = id.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[\s_\-.]+/).filter(Boolean);
    let hit = null;
    for (const [term, category, exact] of PII_TERMS) {
      if (exact) { if (words.includes(term) || norm === term) { hit = { term, category }; break; } }
      else if (norm.includes(term)) { hit = { term, category }; break; }
    }
    if (!hit) return null;
    // ignore obvious non-data identifiers (e.g. validateEmail, emailRegex, sendEmail)
    if (/^(is|has|validate|send|format|render|show|handle|on|set|get|parse|check|update|toggle|use|fetch|reset)[A-Z_]/.test(id) || /(Regex|Pattern|Validator|Label|Placeholder|Error|Input|Field|Button|Icon|Template|Service|Controller|Component|Handler|Sent|Changed|Visible|Enabled|Url|Link)$/i.test(id)) return null;
    return hit;
  }

  const LOG_CALL_RE = /\b(console\.(?:log|info|warn|error|debug|trace)|logger\.\w+|log\.(?:info|debug|warn|warning|error|trace|fatal)|LOG(?:GER)?\.\w+|logging\.\w+|print(?:ln|f)?|System\.(?:out|err)\.print\w*|puts|fmt\.(?:Print|Fprint|Sprint)\w*|Log\.[dviwe]|Timber\.\w|error_log|var_dump|print_r|Debug\.Log)\s*\(/;
  const LOG_PII_RE = /\b\w*(password|passwd|pwd|secret|token|apikey|api_key|ssn|iban|creditcard|credit_card|cardnumber|card_number|cvv|email|e_mail|phone|birth|dob|address|ipaddress|ip_address|nationalid|passport|taxid|health|diagnosis)\w*\b/i;
  const TRACKING_PACKAGES = /(?:from\s+|require\s*\(\s*|import\s*\(\s*|import\s+)['"](react-ga4?|vue-gtag(?:-next)?|ngx-google-analytics|@next\/third-parties\/google|gtag\.js|@segment\/analytics-next|@segment\/analytics-node|analytics-node|mixpanel(?:-browser)?|amplitude-js|@amplitude\/[\w-]+|posthog-js|posthog-node|@hotjar\/browser|react-hotjar|@fullstory\/browser|logrocket|react-facebook-pixel|@microsoft\/clarity|@intercom\/messenger-js-sdk|react-gtm-module|@vercel\/analytics|@fingerprintjs\/[\w-]+|fingerprintjs\d?|clientjs|heap-api|@datadog\/browser-rum|smartlook-client|mouseflow)['"]/;
  const TRACKING_PACKAGES_OTHER = /(com\.google\.firebase:firebase-analytics|com\.facebook\.android:facebook|com\.appsflyer|com\.adjust\.sdk|io\.branch|FirebaseAnalytics|AppsFlyerLib|google-analytics-data|segment-analytics|mixpanel-android|mixpanel\.Mixpanel\(|posthog\.Posthog\()/; // gdpr-ignore
  const INLINE_TRACKER_CALL = /\b(gtag|fbq|ttq|_paq|lintrk|snaptr|pintrk|twq|uetq|hj|clarity|_hsq)\s*(?:\.push)?\s*\(\s*['"[]/;

  function ibanValid(s) {
    const iban = s.replace(/\s+/g, '').toUpperCase();
    if (iban.length < 15 || iban.length > 34) return false;
    const re = iban.slice(4) + iban.slice(0, 4);
    let rem = 0;
    for (const ch of re) {
      const v = /[A-Z]/.test(ch) ? (ch.charCodeAt(0) - 55).toString() : ch;
      for (const d of v) rem = (rem * 10 + +d) % 97;
    }
    return rem === 1;
  }

  function lineIgnored(lines, i) {
    return /gdpr-ignore(?!-next)/.test(lines[i]) || (i > 0 && /gdpr-ignore-next-line/.test(lines[i - 1]));
  }

  function isCommentLine(line) { return /^\s*(\/\/|#(?!\w*!)|\*|\/\*|<!--|--\s)/.test(line); }

  /**
   * Analyse source code. Returns [{ruleId, severity, line (0-based), column, endColumn, message, recommendation, references, fix?}]
   */
  function analyzeCode(text, filename, options) {
    options = options || {};
    const findings = [];
    if (!text || typeof text !== 'string') return findings;
    const lines = text.split(/\r?\n/);
    const declarationRe = /(?:\b(?:private|public|protected|internal|val|var|let|const|final|readonly)\s+(?:[\w<>[\]?,]+\s+)?(\w+)\s*[:=;]|^\s*(\w+)\s*[?!]?\s*:\s*[\w[\]<>|]+|^\s*(\w+)\s*=\s*(?:models|fields|db|sa|Column|mapped_column|Field)\b|^\s*["`]?(\w+)["`]?\s+(?:VARCHAR|TEXT|CHAR|INT|INTEGER|BIGINT|DATE|TIMESTAMP|BOOLEAN|UUID|JSONB?|NUMERIC|DECIMAL|BLOB|BYTEA)\b|\b(?:String|Integer|Long|LocalDate|Date|int|boolean|double|Instant|UUID|BigDecimal)\s+(\w+)\s*[;=])/i;

    const push = (i, col, len, rule) => findings.push(Object.assign({ line: i, column: Math.max(0, col), endColumn: Math.max(0, col) + Math.max(1, len), references: [] }, rule));

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.length > 3000) continue; // minified
      if (lineIgnored(lines, i)) continue;
      const comment = isCommentLine(line);
      let m;

      // 1) URLs to third parties / trackers
      const urlRe = /(?:https?:)?\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)(\/[^\s"'`)<>,;]*)?/gi;
      const seen = new Set();
      while ((m = urlRe.exec(line))) {
        if (comment) break;
        const url = (m[0].startsWith('//') ? 'https:' : '') + m[0];
        const t = lookupTracker(url);
        if (!t || seen.has(t.id)) continue;
        seen.add(t.id);
        if (t.id === 'google-fonts') {
          push(i, m.index, m[0].length, { ruleId: 'google-fonts', severity: 'high', message: 'Google Fonts loaded from Google servers — visitor IP addresses are sent to Google.', recommendation: 'Self-host the font (e.g. npm i @fontsource/<font>) instead of fonts.googleapis.com.', references: REFS.fonts });
        } else if (t.id === 'youtube' && /youtube\.com\/embed\//i.test(m[0])) {
          const hostStart = m.index + m[0].indexOf(m[1]);
          push(i, m.index, m[0].length, { ruleId: 'youtube-nocookie', severity: 'medium', message: 'YouTube embed without privacy-enhanced mode.', recommendation: 'Use youtube-nocookie.com and load the iframe only after a user click (2-click solution).', references: REFS.consent, fix: { title: 'Switch to youtube-nocookie.com', line: i, start: hostStart, end: hostStart + m[1].length, replacement: 'www.youtube-nocookie.com' } });
        } else if (t.id === 'vimeo' && /player\.vimeo\.com\/video/i.test(m[0]) && !/dnt=1/.test(m[0])) {
          push(i, m.index, m[0].length, { ruleId: 'vimeo-dnt', severity: 'low', message: 'Vimeo player without dnt=1.', recommendation: 'Append ?dnt=1 to the player URL.', references: REFS.consent });
        } else if (['analytics', 'marketing', 'session-replay', 'ab-testing', 'tag-manager'].includes(t.category) && !t.lowRisk) {
          push(i, m.index, m[0].length, { ruleId: 'tracker-endpoint', severity: 'medium', message: t.name + ' (' + t.category + ', ' + t.country + ') — must only load after opt-in consent.', recommendation: 'Gate this behind your consent manager (e.g. <script type="text/plain" data-consent="' + (t.category === 'marketing' ? 'marketing' : 'analytics') + '">).', references: REFS.consent });
        } else if (['social', 'maps', 'captcha', 'chat', 'video', 'push'].includes(t.category) && !t.lowRisk) {
          push(i, m.index, m[0].length, { ruleId: 'third-party-embed', severity: 'medium', message: t.name + ' transfers visitor data to ' + t.vendor + ' (' + t.country + ').', recommendation: 'Load only after consent / user action and list it in your privacy policy.', references: REFS.consent.concat(REFS.transfer) });
        } else if (t.category === 'fonts' || t.category === 'cdn') {
          push(i, m.index, m[0].length, { ruleId: 'public-cdn', severity: 'low', message: t.name + ' receives visitor IP addresses.', recommendation: 'Self-host this asset.', references: REFS.minimisation });
        }
        if (transferRisk(t.country) === 'third-country') {
          push(i, m.index, m[0].length, { ruleId: 'high-risk-transfer', severity: 'high', message: t.name + ' sends data to ' + t.country + ' (no EU adequacy decision).', recommendation: 'Remove or put SCCs + transfer impact assessment in place.', references: REFS.transfer });
        }
      }

      if (comment) continue;

      // 2) tracking SDK imports & inline calls
      if ((m = line.match(TRACKING_PACKAGES)) || (m = line.match(TRACKING_PACKAGES_OTHER))) {
        const fp = /fingerprint|clientjs/i.test(m[1] || m[0]);
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: fp ? 'fingerprinting' : 'tracking-sdk', severity: 'medium', message: fp ? 'Device fingerprinting library — accessing device information requires consent.' : 'Tracking/analytics SDK "' + (m[1] || m[0]) + '" — initialise only after consent.', recommendation: 'Initialise lazily inside your consent callback; document it in the privacy policy and RoPA.', references: REFS.consent });
      }
      if ((m = line.match(INLINE_TRACKER_CALL)) && !/function\s+(gtag|fbq)/.test(line) && !/\b(gtag|fbq)\s*\(\s*['"]consent['"]/.test(line)) {
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'tracking-call', severity: 'low', message: 'Tracking call ' + m[1] + '(...) — make sure it only runs after consent.', recommendation: 'Wrap in a consent check or use Consent Mode with default "denied".', references: REFS.consent });
      }

      // 3) PII in logs
      if (LOG_CALL_RE.test(line) && (m = line.slice(line.search(LOG_CALL_RE)).match(LOG_PII_RE))) {
        const credM = line.slice(line.search(LOG_CALL_RE)).match(/\b\w*(password|passwd|pwd|secret|token|apikey|api_key|cvv|cardnumber|card_number|creditcard|credit_card)\w*/i);
        const cred = !!credM; if (credM) m = credM;
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'pii-in-logs', severity: cred ? 'high' : 'medium', message: (cred ? 'Credentials/secret' : 'Personal data') + ' ("' + m[0] + '") written to logs.', recommendation: 'Do not log personal data; mask or hash it, and define log retention.', references: REFS.minimisation.concat(REFS.security) });
      }

      // 4) weak password hashing
      if (/password|passwd|pwd/i.test(line) && (m = line.match(/\b(md5|sha1|sha-1|sha256|base64)\b|createHash\(\s*['"](md5|sha1|sha256)['"]|MessageDigest\.getInstance\(\s*"(MD5|SHA-?1|SHA-256)"|hashlib\.(md5|sha1|sha256)/i))) { // gdpr-ignore
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'weak-password-hash', severity: 'high', message: 'Passwords hashed with a fast/unsuitable algorithm (' + m[0] + ').', recommendation: 'Use Argon2id, bcrypt or scrypt with a per-user salt.', references: REFS.security });
      }

      // 5) TLS verification disabled
      if ((m = line.match(/rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0|verify\s*=\s*False|InsecureSkipVerify\s*:\s*true|TrustAllCerts|trustAllCerts|NoopHostnameVerifier|ALLOW_ALL_HOSTNAME_VERIFIER|CURLOPT_SSL_VERIFYPEER\s*,\s*(?:false|0)|ServerCertificateValidationCallback\s*=.*=>\s*true|setHostnameVerifier\s*\(\s*\(.*\)\s*->\s*true/))) { // gdpr-ignore
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'tls-disabled', severity: 'high', message: 'TLS certificate verification disabled — personal data exposed to interception.', recommendation: 'Never disable certificate validation outside local tests.', references: REFS.security });
      }

      // 6) plain HTTP endpoints
      if ((m = line.match(/["'`](http:\/\/(?!localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|[\w.-]*\.local\b|[\w.-]*\.test\b|[\w.-]*\.internal\b|www\.w3\.org|schemas\.|xmlns|json-schema\.org|example\.(?:com|org|net)|purl\.org|ns\.adobe\.com|www\.sitemaps\.org|ogp\.me|www\.google\.com\/schemas|rdfs\.org|schema\.org)[^"'`\s]+)/))) {
        const start = line.indexOf(m[1]);
        push(i, start, m[1].length, { ruleId: 'plain-http', severity: 'medium', message: 'Unencrypted HTTP URL.', recommendation: 'Use HTTPS for every request that may carry personal data.', references: REFS.security, fix: { title: 'Change to https://', line: i, start, end: start + 7, replacement: 'https://' } });
      }

      // 7) Cookies
      if ((m = line.match(/document\.cookie\s*=(?!=)/))) {
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'client-cookie', severity: 'low', message: 'Client-side cookie write — needs consent unless strictly necessary.', recommendation: 'Classify the cookie; if not strictly necessary, set it only after consent. Add Secure; SameSite=Lax.', references: REFS.consent });
      }
      if ((m = line.match(/\bres(?:ponse)?\.cookie\s*\(|\.setCookie\s*\(|\.addCookie\s*\(|\bset_cookie\s*\(|\bsetcookie\s*\(|\bcookies\(\)\.set\s*\(|\bcookies\.set\s*\(|\bResponseCookie\.from\s*\(|new\s+Cookie\s*\(/))) {
        const lower = line.toLowerCase(); const ctx = lines.slice(i, i + 6).join(' ').toLowerCase();
        const missing = ['secure', 'httponly', 'samesite'].filter((f) => !ctx.includes(f) && !(f === 'httponly' && ctx.includes('http_only')));
        if (missing.length) push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'cookie-flags', severity: 'low', message: 'Cookie set without ' + missing.join(', ') + ' flag(s) (checked this line + next 5).', recommendation: 'Set Secure, HttpOnly and SameSite=Lax/Strict; keep lifetime minimal.', references: REFS.security });
        void lower;
      }

      // 8) PII in web storage
      if ((m = line.match(/(localStorage|sessionStorage|AsyncStorage|SharedPreferences|UserDefaults)\b[^;]*?(?:setItem|putString|set)\s*\(\s*['"`]?([\w.-]+)/))) {
        const c = classifyIdentifier(m[2]) || (LOG_PII_RE.test(line) ? { category: 'personal data' } : null);
        if (c) push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'pii-in-storage', severity: c.category === 'credentials' || c.category === 'special-category' ? 'high' : 'medium', message: 'Personal data (' + c.category + ') stored unencrypted in client storage.', recommendation: 'Avoid storing personal data on the client; if necessary, store minimal data and clear it on logout.', references: REFS.security.concat(REFS.minimisation.slice(0, 1)) });
      }

      // 9) Pre-checked consent / default opt-in
      if ((m = line.match(/<input\b[^>]*type\s*=\s*["']checkbox["'][^>]*>/i)) || (m = line.match(/<(?:Checkbox|input|FormControlLabel|Switch|Toggle)\b[^>]*(?:defaultChecked|checked)\b[^>]*/))) {
        const tag = m[0];
        if (/\b(defaultChecked|checked)(?:\s*=\s*(?:\{\s*true\s*\}|["']?checked["']?|["']?true["']?))?(?=[\s/>]|$)/.test(tag) && !/checked\s*=\s*\{(?!\s*true)/.test(tag) && CONSENT_CHECKBOX_RE.test(stripTags(line).trim() ? line : line + ' ' + (lines[i + 1] || '') + ' ' + (lines[i - 1] || ''))) {
          const cm = tag.match(/\s(defaultChecked|checked)(?:\s*=\s*(?:\{\s*true\s*\}|"[^"]*"|'[^']*'))?/);
          const start = line.indexOf(tag) + (cm ? tag.indexOf(cm[0]) : 0);
          push(i, start, cm ? cm[0].length : tag.length, { ruleId: 'prechecked-consent', severity: 'high', message: 'Consent checkbox is pre-ticked — consent must be an active opt-in.', recommendation: 'Remove the checked/defaultChecked attribute.', references: REFS.planet49, fix: cm ? { title: 'Remove pre-ticked state', line: i, start, end: start + cm[0].length, replacement: '' } : undefined });
        }
      }
      if ((m = line.match(/\b(?:let|const|var|val|boolean|bool|private\s+\w+|public\s+\w+)\s+(\w*(?:consent|optIn|opt_in|newsletter|marketing|tracking|analytics)\w*)\s*(?::\s*\w+\s*)?=\s*true\b/i)) || (m = line.match(/\[\s*(\w*(?:consent|optIn|newsletter|marketing|tracking|analytics)\w*)\s*,\s*\w+\s*\]\s*=\s*(?:React\.)?useState\s*\(\s*true\s*\)/i)) || (m = line.match(/\b(\w*(?:consent|optIn|newsletter|marketing|tracking)\w*)\s*:\s*\{[^}]*default\s*:\s*true/i))) {
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'default-opt-in', severity: 'medium', message: '"' + m[1] + '" defaults to true — consent must not be assumed.', recommendation: 'Default consent / marketing / tracking flags to false.', references: REFS.planet49 });
      }

      // 10) IP addresses
      if ((m = line.match(/\breq\.ip\b|\brequest\.ip\b|x-forwarded-for|\bremoteAddress\b|getRemoteAddr\s*\(|\bREMOTE_ADDR\b|request\.remote_addr|HttpContext\.Connection\.RemoteIpAddress|\$_SERVER\[['"]REMOTE_ADDR/i))) { // gdpr-ignore
        push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'ip-address', severity: 'info', message: 'IP addresses are personal data.', recommendation: 'Only store when necessary, truncate/anonymise (e.g. zero the last octet), and set a short retention.', references: REFS.ip });
      }

      // 11) misc config
      if ((m = line.match(/sendDefaultPii\s*[:=]\s*true|send_default_pii\s*=\s*True/))) push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'error-tracking-pii', severity: 'medium', message: 'Error tracking configured to send PII (IP, cookies, user data).', recommendation: 'Set sendDefaultPii: false and scrub data in beforeSend.', references: REFS.minimisation });
      if ((m = line.match(/mask(?:All)?Inputs?\s*:\s*false|maskAllText\s*:\s*false|maskTextSelector\s*:\s*null|blockAllMedia\s*:\s*false/))) push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'session-replay-unmasked', severity: 'high', message: 'Session replay records unmasked inputs/text.', recommendation: 'Mask all inputs and text by default.', references: REFS.security.concat(REFS.minimisation) });
      if ((m = line.match(/anonymi[sz]e_?ip['"]?\s*[:=,]\s*['"]?false/i))) push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'ip-anonymization-off', severity: 'medium', message: 'IP anonymisation explicitly disabled.', recommendation: 'Enable IP anonymisation / truncation.', references: REFS.minimisation });
      if ((m = line.match(/navigator\.geolocation\.(getCurrentPosition|watchPosition)/))) push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'geolocation', severity: 'low', message: 'Precise location access.', recommendation: 'Request only when needed for a user-initiated feature, explain the purpose, and avoid storing precise coordinates.', references: REFS.minimisation });
      if ((m = line.match(/\b(ad_storage|analytics_storage|ad_user_data|ad_personalization)['"]?\s*:\s*['"]granted['"]/)) && /default/.test(lines.slice(Math.max(0, i - 3), i + 1).join(' '))) push(i, line.indexOf(m[0]), m[0].length, { ruleId: 'consent-mode-default-granted', severity: 'high', message: 'Google Consent Mode default is "granted".', recommendation: 'Default all storage types to "denied" and update only after consent.', references: REFS.consent });

      // 12) hard-coded personal data
      const emailRe = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.([A-Za-z]{2,}))\b/g;
      while ((m = emailRe.exec(line))) {
        if (/^(example|test|localhost|domain|email|mail|your-?domain|company)\./i.test(m[1]) || /^(png|jpe?g|gif|svg|webp|avif|ico|js|ts|css|map)$/i.test(m[2]) || /noreply|no-reply|donotreply/i.test(m[0])) continue;
        push(i, m.index, m[0].length, { ruleId: 'hardcoded-email', severity: 'info', message: 'Hard-coded email address (' + m[0] + ').', recommendation: 'If this is a personal address, move it to configuration; prefer role addresses (privacy@, dpo@).', references: REFS.minimisation });
      }
      const ibanRe = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g;
      while ((m = ibanRe.exec(line))) {
        if (ibanValid(m[0]) && !/DE89 ?3704 ?0044 ?0532 ?0130 ?00/.test(m[0])) push(i, m.index, m[0].length, { ruleId: 'hardcoded-iban', severity: 'medium', message: 'Valid IBAN hard-coded in source.', recommendation: 'Remove real bank data from source code and test fixtures.', references: REFS.security });
      }

      // 13) declarations of personal / special-category data (data inventory signal)
      if ((m = line.match(declarationRe))) {
        const id = m[1] || m[2] || m[3] || m[4] || m[5];
        const c = classifyIdentifier(id);
        if (c && c.category === 'special-category') push(i, line.indexOf(id), id.length, { ruleId: 'special-category-data', severity: 'medium', message: 'Field "' + id + '" looks like Art. 9 special-category data (' + c.term + ').', recommendation: 'Requires an Art. 9(2) condition (usually explicit consent), a DPIA, encryption and strict access control.', references: REFS.special });
        else if (c && c.category === 'government-id') push(i, line.indexOf(id), id.length, { ruleId: 'national-id-data', severity: 'low', message: 'Field "' + id + '" looks like a national identifier.', recommendation: 'Check national rules (Art. 87), encrypt at rest and minimise.', references: ['GDPR Art. 87'].concat(REFS.security) });
      }
    }

    let min = SEVERITIES.indexOf(String(options.minSeverity || 'info').toLowerCase());
    if (min < 0) min = SEVERITIES.length - 1;
    return findings.filter((f) => SEVERITIES.indexOf(f.severity) <= min).map((f) => Object.assign(f, { file: filename || '' }));
  }

  /** Personal-data inventory for Art. 30 Records of Processing. */
  function collectDataInventory(text, filename) {
    const out = new Map();
    if (!text) return [];
    const lines = text.split(/\r?\n/);
    const idRe = /\b[A-Za-z_][A-Za-z0-9_]{1,40}\b/g;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.length > 3000 || lineIgnored(lines, i)) continue;
      let m;
      while ((m = idRe.exec(line))) {
        const c = classifyIdentifier(m[0]);
        if (!c) continue;
        const key = m[0];
        const e = out.get(key) || { field: key, category: c.category, term: c.term, file: filename || '', lines: [] };
        if (e.lines.length < 5) e.lines.push(i + 1);
        out.set(key, e);
      }
    }
    return [...out.values()];
  }

  const CODE_EXTENSIONS = ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'vue', 'svelte', 'astro', 'html', 'htm', 'php', 'py', 'rb', 'java', 'kt', 'kts', 'scala', 'go', 'rs', 'cs', 'swift', 'm', 'dart', 'css', 'scss', 'sass', 'less', 'sql', 'prisma', 'graphql', 'gql', 'yml', 'yaml', 'json', 'xml', 'properties', 'env', 'twig', 'blade', 'erb', 'ejs', 'hbs', 'liquid', 'gradle', 'tf'];
  const IGNORE_DIRS = ['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', 'coverage', 'vendor', 'target', '.gradle', '.idea', '.vscode', '__pycache__', '.venv', 'venv', 'bower_components', '.turbo', '.cache', 'Pods'];

  /* ------------------------------------------------------------------ */
  /* Reports                                                             */
  /* ------------------------------------------------------------------ */

  function pageReportMarkdown(r) {
    const L = [];
    L.push('# GDPR Compliance Report', '', '- **URL:** ' + r.url, '- **Scanned:** ' + r.scannedAt, '- **Score:** ' + r.score + '/100 (grade ' + r.grade + ')', '- **Scan mode:** ' + (r.consentContext === 'fresh' ? 'fresh visit (no prior consent)' : 'existing session'), '');
    L.push('| Critical | High | Medium | Low | Info |', '|---|---|---|---|---|', '| ' + ['critical', 'high', 'medium', 'low', 'info'].map((s) => r.summary[s]).join(' | ') + ' |', '');
    L.push('## Findings', '');
    if (!r.findings.length) L.push('No issues detected.', '');
    r.findings.forEach((f, i) => {
      L.push('### ' + (i + 1) + '. [' + f.severity.toUpperCase() + '] ' + f.title, '', f.description, '', '**Fix:** ' + f.recommendation, '');
      if (f.references.length) L.push('**References:** ' + f.references.join('; '), '');
      if (f.evidence.length) { L.push('<details><summary>Evidence</summary>', ''); f.evidence.forEach((e) => L.push('- `' + String(e).replace(/`/g, "'") + '`')); L.push('', '</details>', ''); }
    });
    if (r.passed.length) { L.push('## Passed checks', ''); r.passed.forEach((p) => L.push('- ✅ ' + p)); L.push(''); }
    if (r.trackers.length) { L.push('## Third-party services', '', '| Service | Category | Vendor | Country | Transfer |', '|---|---|---|---|---|'); r.trackers.forEach((t) => L.push('| ' + [t.name, t.category, t.vendor, t.country, t.transfer].join(' | ') + ' |')); L.push(''); }
    if (r.cookies.length) { L.push('## Cookies', '', '| Name | Domain | Category | Vendor | Lifetime |', '|---|---|---|---|---|'); r.cookies.forEach((c) => L.push('| `' + c.name + '` | ' + c.domain + ' | ' + c.category + ' | ' + c.vendor + ' | ' + (c.lifetimeDays == null ? 'session' : c.lifetimeDays + ' d') + ' |')); L.push(''); }
    L.push('---', '_' + r.disclaimer + ' Generated by GDPR Compliance Suite ' + r.version + '._');
    return L.join('\n');
  }

  function codeReportMarkdown(findings, meta) {
    meta = meta || {};
    const L = ['# GDPR Code Scan Report', '', '- **Scanned:** ' + new Date().toISOString(), '- **Files scanned:** ' + (meta.files || 'n/a'), '- **Findings:** ' + findings.length, ''];
    const counts = {}; SEVERITIES.forEach((s) => (counts[s] = 0)); findings.forEach((f) => counts[f.severity]++);
    L.push('| Critical | High | Medium | Low | Info |', '|---|---|---|---|---|', '| ' + SEVERITIES.map((s) => counts[s]).join(' | ') + ' |', '');
    const byRule = {};
    findings.forEach((f) => { (byRule[f.ruleId] = byRule[f.ruleId] || []).push(f); });
    Object.keys(byRule).sort((a, b) => SEVERITIES.indexOf(byRule[a][0].severity) - SEVERITIES.indexOf(byRule[b][0].severity)).forEach((id) => {
      const list = byRule[id]; const f0 = list[0];
      L.push('## [' + f0.severity.toUpperCase() + '] ' + id + ' (' + list.length + ')', '', f0.recommendation, '');
      if (f0.references.length) L.push('_' + f0.references.join('; ') + '_', '');
      list.slice(0, 50).forEach((f) => L.push('- `' + f.file + ':' + (f.line + 1) + '` — ' + f.message));
      if (list.length > 50) L.push('- … and ' + (list.length - 50) + ' more');
      L.push('');
    });
    L.push('---', '_Automated technical check — not legal advice. Suppress a line with `gdpr-ignore` or `gdpr-ignore-next-line`._');
    return L.join('\n');
  }

  /* ------------------------------------------------------------------ */
  /* Generators                                                          */
  /* ------------------------------------------------------------------ */

  const CATEGORY_LABEL = { 'online-identifier': 'Online identifiers (IP, device IDs)', contact: 'Contact data', identity: 'Identity data', 'government-id': 'Government identifiers', financial: 'Financial data', location: 'Location data', credentials: 'Login credentials', 'special-category': 'Special categories (Art. 9)' };

  function ropaMarkdown(inventory, opts) {
    opts = opts || {};
    const byCat = {};
    inventory.forEach((e) => { (byCat[e.category] = byCat[e.category] || new Map()).set(e.field, e); });
    const L = ['# Record of Processing Activities (Art. 30 GDPR) — DRAFT', '', '> Auto-generated from source code by GDPR Compliance Suite on ' + new Date().toISOString().slice(0, 10) + '. Review and complete every _TODO_.', ''];
    L.push('## Controller', '', '| Field | Value |', '|---|---|', '| Controller | ' + (opts.controller || '_TODO: company name, address_') + ' |', '| Representative (Art. 27) | _TODO if established outside the EU_ |', '| Data Protection Officer | ' + (opts.dpo || '_TODO_') + ' |', '| System / application | ' + (opts.system || '_TODO_') + ' |', '');
    L.push('## Processing activity', '', '| Art. 30(1) item | Value |', '|---|---|', '| (b) Purposes | _TODO (e.g. account management, order fulfilment, analytics)_ |', '| Legal basis (Art. 6) | _TODO (contract / consent / legal obligation / legitimate interest)_ |', '| (c) Categories of data subjects | _TODO (customers, employees, website visitors…)_ |', '| (c) Categories of personal data | ' + Object.keys(byCat).map((c) => CATEGORY_LABEL[c] || c).join(', ') + ' |', '| (d) Recipients | _TODO (processors, hosting, payment, analytics…)_ |', '| (e) Third-country transfers + safeguards | _TODO_ |', '| (f) Erasure periods | _TODO per category_ |', '| (g) TOMs (Art. 32) | _TODO: encryption at rest/in transit, access control, backups, logging…_ |', '');
    L.push('## Personal-data fields found in code', '');
    Object.keys(byCat).sort().forEach((cat) => {
      L.push('### ' + (CATEGORY_LABEL[cat] || cat) + (cat === 'special-category' ? ' ⚠️ DPIA likely required' : ''), '', '| Field | Locations | Purpose | Legal basis | Retention |', '|---|---|---|---|---|');
      [...byCat[cat].values()].slice(0, 200).forEach((e) => L.push('| `' + e.field + '` | ' + (e.locations || [e.file + ':' + e.lines.join(',')]).slice(0, 3).join('<br>') + ' | _TODO_ | _TODO_ | _TODO_ |'));
      L.push('');
    });
    return L.join('\n');
  }

  function privacyPolicyMarkdown(o) {
    o = Object.assign({ company: '[Company name]', address: '[Street, ZIP City, Country]', email: '[privacy@example.com]', dpo: '', website: '[https://example.com]', hosting: '[Hosting provider, location]', authority: '[Competent supervisory authority]', services: [], trackers: [] }, clean(o));
    const has = (s) => o.services.includes(s);
    const date = new Date().toISOString().slice(0, 10);
    const L = ['# Privacy Policy', '', '_Last updated: ' + date + '_', '', '> TEMPLATE — generated by GDPR Compliance Suite. Adapt to your actual processing and have it reviewed by a lawyer/DPO.', ''];
    L.push('## 1. Controller', '', o.company + '  ', o.address + '  ', 'Email: ' + o.email, '');
    if (o.dpo) L.push('**Data Protection Officer:** ' + o.dpo, '');
    L.push('## 2. Your rights', '', 'You have the right to: access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20), object to processing based on legitimate interests or for direct marketing (Art. 21), and to withdraw consent at any time with effect for the future (Art. 7(3)). You may lodge a complaint with a supervisory authority (Art. 77), e.g. ' + o.authority + '.', '', 'To exercise your rights, contact ' + o.email + '. We respond within one month (Art. 12(3)).', '');
    L.push('## 3. Hosting and server log files', '', 'Our website is hosted by ' + o.hosting + '. When you visit, the server automatically stores: IP address, date/time, requested URL, referrer, browser and operating system. Purpose: delivering the website and ensuring security. Legal basis: Art. 6(1)(f) GDPR (legitimate interest in secure operation). Logs are deleted after [7–30] days.', '');
    L.push('## 4. Cookies and similar technologies', '', 'We use strictly necessary cookies to operate the website (§25(2) TDDDG / Art. 5(3) ePrivacy Directive). All other cookies and similar technologies are only used with your consent (Art. 6(1)(a) GDPR, §25(1) TDDDG). You can change or withdraw your consent at any time via [link "Cookie settings"].', '');
    let n = 5;
    if (has('contact-form')) L.push('## ' + (n++) + '. Contact form and email', '', 'When you contact us, we process the data you provide (e.g. name, email, message) to handle your enquiry. Legal basis: Art. 6(1)(b) GDPR (pre-contractual) or Art. 6(1)(f) (legitimate interest in answering enquiries). Data is deleted once the enquiry is resolved, unless statutory retention periods apply.', '');
    if (has('newsletter')) L.push('## ' + (n++) + '. Newsletter', '', 'With your consent (Art. 6(1)(a) GDPR) we send you our newsletter. We use the double opt-in procedure and log subscription and confirmation time and IP address as proof. You can unsubscribe at any time via the link in each email. Provider: [Newsletter provider, location].', '');
    if (has('accounts')) L.push('## ' + (n++) + '. Customer account', '', 'To provide your account we process your account data (Art. 6(1)(b) GDPR). You can delete your account at any time; data subject to retention duties (e.g. §147 AO, §257 HGB: 6–10 years) is restricted rather than deleted.', '');
    if (has('payments')) L.push('## ' + (n++) + '. Payments', '', 'Payments are processed by [payment provider(s)]. We pass on the data required for payment (Art. 6(1)(b) GDPR). The provider may perform fraud checks (Art. 6(1)(f)).', '');
    if (has('analytics') || o.trackers.length) {
      L.push('## ' + (n++) + '. Analytics, marketing and third-party services', '', 'The following services are only activated after your consent (Art. 6(1)(a) GDPR, §25(1) TDDDG):', '');
      const list = o.trackers.length ? o.trackers : [{ name: '[Service]', vendor: '[Provider]', country: '[Country]', category: 'analytics' }];
      list.forEach((t) => L.push('- **' + t.name + '** (' + t.category + ') — provider: ' + t.vendor + ', ' + t.country + '.' + (t.country === 'US' ? ' Transfers to the US are based on the EU-US Data Privacy Framework (Art. 45 GDPR) where the provider is certified, otherwise on Standard Contractual Clauses (Art. 46(2)(c)).' : '')));
      L.push('');
    }
    if (has('cdn')) L.push('## ' + (n++) + '. Content delivery network', '', 'We use [CDN provider] to deliver content quickly and securely (Art. 6(1)(f) GDPR). The CDN processes your IP address.', '');
    if (has('social')) L.push('## ' + (n++) + '. Social media', '', 'We operate profiles on [platforms]. For page insights we are joint controllers with the platform (Art. 26 GDPR). Embedded content is only loaded after you click on it.', '');
    L.push('## ' + (n++) + '. Recipients and processors', '', 'We use processors bound by contract under Art. 28 GDPR (e.g. hosting, email, IT support). We do not sell your data.', '');
    L.push('## ' + (n++) + '. Retention', '', 'We store personal data only as long as necessary for the respective purpose or required by law.', '');
    L.push('## ' + (n++) + '. Security', '', 'We use TLS encryption and appropriate technical and organisational measures (Art. 32 GDPR).', '');
    L.push('## ' + (n++) + '. Changes', '', 'We may update this policy to reflect changes in law or our services.', '');
    return L.join('\n');
  }

  function impressumMarkdown(o) {
    o = Object.assign({ company: '[Firmenname]', legalForm: '', representative: '[Vertretungsberechtigte Person]', address: '[Straße Nr., PLZ Ort]', email: '[kontakt@example.de]', phone: '[+49 …]', register: '', registerNumber: '', vatId: '', responsible: '' }, clean(o));
    const L = ['# Impressum', '', '_Angaben gemäß § 5 DDG_', '', o.company + (o.legalForm ? ' ' + o.legalForm : ''), o.address, '', '**Vertreten durch:** ' + o.representative, '', '**Kontakt**  ', 'Telefon: ' + o.phone + '  ', 'E-Mail: ' + o.email, ''];
    if (o.register) L.push('**Registereintrag**  ', 'Registergericht: ' + o.register + '  ', 'Registernummer: ' + (o.registerNumber || '[HRB …]'), '');
    if (o.vatId) L.push('**Umsatzsteuer-ID** gemäß § 27a UStG: ' + o.vatId, '');
    if (o.responsible) L.push('**Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV:** ' + o.responsible, '');
    L.push('**Verbraucherstreitbeilegung:** Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.', '', '> Vorlage — bitte rechtlich prüfen lassen. (Hinweis: Die EU-OS-Plattform wurde am 20.07.2025 eingestellt; einen Link darauf nicht mehr verwenden.)');
    return L.join('\n');
  }

  function dsarTemplate(o) {
    o = Object.assign({ type: 'access', side: 'subject', name: '[Your name]', controller: '[Company name]', controllerAddress: '[Company address]', email: '[your@email]', reference: '', date: new Date().toISOString().slice(0, 10) }, clean(o));
    const RIGHTS = {
      access: ['Art. 15', 'access to my personal data', 'Please confirm whether you process personal data concerning me and, if so, provide: a copy of the data (Art. 15(3)); the purposes; the categories of data; the recipients (in particular in third countries); the storage period; the source of the data; and whether automated decision-making including profiling takes place (Art. 22), with meaningful information about the logic involved.'],
      erasure: ['Art. 17', 'erasure of my personal data', 'Please erase all personal data concerning me without undue delay and inform any recipients of the erasure (Art. 19). If you refuse, please state the legal grounds.'],
      rectification: ['Art. 16', 'rectification of my personal data', 'The following data is inaccurate: [details]. Please correct it to: [correct data].'],
      portability: ['Art. 20', 'data portability', 'Please provide the personal data I have provided to you in a structured, commonly used and machine-readable format (e.g. JSON or CSV)' + ' [and transmit it directly to: recipient].'],
      objection: ['Art. 21', 'objection to processing', 'I object to the processing of my personal data [for direct marketing purposes / based on Art. 6(1)(f)]. Please stop this processing.'],
      restriction: ['Art. 18', 'restriction of processing', 'Please restrict the processing of my personal data because [reason under Art. 18(1)(a)–(d)].']
    };
    const [art, label, body] = RIGHTS[o.type] || RIGHTS.access;
    if (o.side === 'controller') {
      return ['**Subject:** Your request for ' + label + ' (' + art + ' GDPR)' + (o.reference ? ' — Ref. ' + o.reference : ''), '', 'Dear ' + o.name + ',', '', 'Thank you for your request dated [date], received on [date]. We confirm receipt and will respond within one month, i.e. by [date] (Art. 12(3) GDPR). If the request is complex we may extend this period by two further months and will inform you of the reasons.', '', 'To protect your data, we need to verify your identity. Please [verification step proportionate to the data — e.g. reply from the email address registered with us].', '', '[Once fulfilled:] Please find enclosed [the requested information / confirmation of erasure / …]. This is free of charge (Art. 12(5)).', '', 'You have the right to lodge a complaint with a supervisory authority.', '', 'Kind regards,', o.controller].join('\n');
    }
    return [o.name, o.email, '', o.controller, o.controllerAddress, '', o.date, '', '**Request for ' + label + ' under ' + art + ' GDPR**', '', 'Dear Sir or Madam,', '', 'I hereby exercise my right to ' + label + ' under ' + art + ' of the General Data Protection Regulation.', '', body, '', 'Please respond within one month of receipt (Art. 12(3) GDPR). This request is free of charge (Art. 12(5)). To identify me you can use: [email / customer number].', '', 'If I do not receive a response in time, I reserve the right to lodge a complaint with the competent supervisory authority.', '', 'Kind regards,', o.name].join('\n');
  }

  /**
   * Self-contained, accessible cookie consent banner.
   * Equal-weight Accept/Reject, granular categories, withdrawal via window.GDPRConsent.open().
   * Blocks scripts declared as <script type="text/plain" data-consent="analytics" src="...">.
   */
  function cookieBanner(o) {
    o = Object.assign({}, clean(o));
    // The snippet is pasted into other people's sites: accept only safe values for anything that lands in CSS, URLs or script
    if (o.color != null && !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(o.color)) delete o.color;
    ['policyUrl', 'imprintUrl'].forEach((k) => { if (o[k] != null && !/^(?:https?:\/\/[^\s"'<>]+|\/(?!\/)[^\s"'<>]*)$/i.test(o[k])) delete o[k]; });
    if (o.storageKey != null && !/^[\w-]{1,64}$/.test(o.storageKey)) delete o.storageKey;
    if (o.version != null) o.version = Math.max(1, Math.floor(+o.version) || 1);
    if (o.position != null && !['top', 'bottom'].includes(o.position)) delete o.position;
    if (o.categories != null) o.categories = [].concat(o.categories).filter((c) => /^[a-z-]{1,24}$/.test(c));
    o = Object.assign({ consentMode: true, color: '#0e4a55', position: 'bottom', policyUrl: '/privacy', imprintUrl: '', categories: ['analytics', 'marketing'], lang: 'en', storageKey: 'gdpr_consent', version: 1 }, clean(o));
    const T = {
      en: { title: 'We value your privacy', text: 'We use cookies that are necessary for this site to work. With your consent we also use cookies for the purposes below. You can change your choice at any time via "Cookie settings".', accept: 'Accept all', reject: 'Reject all', settings: 'Settings', save: 'Save choices', policy: 'Privacy policy', imprint: 'Imprint', necessary: 'Strictly necessary', analytics: 'Analytics', marketing: 'Marketing', functional: 'Functional', media: 'External media', always: 'always on' },
      de: { title: 'Ihre Privatsphäre ist uns wichtig', text: 'Wir verwenden Cookies, die für den Betrieb der Website erforderlich sind. Mit Ihrer Einwilligung nutzen wir zusätzlich Cookies für die unten genannten Zwecke. Ihre Auswahl können Sie jederzeit unter „Cookie-Einstellungen“ ändern.', accept: 'Alle akzeptieren', reject: 'Alle ablehnen', settings: 'Einstellungen', save: 'Auswahl speichern', policy: 'Datenschutzerklärung', imprint: 'Impressum', necessary: 'Notwendig', analytics: 'Statistik', marketing: 'Marketing', functional: 'Funktional', media: 'Externe Medien', always: 'immer aktiv' }
    }[o.lang] || null;
    const t = T || { title: 'We value your privacy' };
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const cats = o.categories.filter((c) => c !== 'necessary');
    const html = `<!-- GDPR consent banner (generated by GDPR Compliance Suite) -->
<div id="gdpr-consent-banner" role="dialog" aria-modal="false" aria-labelledby="gdpr-cb-title" aria-describedby="gdpr-cb-text" hidden>
  <div class="gdpr-cb-inner">
    <h2 id="gdpr-cb-title">${esc(t.title)}</h2>
    <p id="gdpr-cb-text">${esc(t.text)} <a href="${esc(o.policyUrl)}">${esc(t.policy)}</a>${o.imprintUrl ? ` · <a href="${esc(o.imprintUrl)}">${esc(t.imprint)}</a>` : ''}</p>
    <form id="gdpr-cb-prefs" hidden>
      <label><input type="checkbox" checked disabled> ${esc(t.necessary)} <small>(${esc(t.always)})</small></label>
${cats.map((c) => `      <label><input type="checkbox" name="${esc(c)}"> ${esc(t[c] || c)}</label>`).join('\n')}
    </form>
    <div class="gdpr-cb-actions">
      <button type="button" data-gdpr="reject">${esc(t.reject)}</button>
      <button type="button" data-gdpr="settings">${esc(t.settings)}</button>
      <button type="button" data-gdpr="save" hidden>${esc(t.save)}</button>
      <button type="button" data-gdpr="accept">${esc(t.accept)}</button>
    </div>
  </div>
</div>
<!-- Add anywhere (e.g. footer) so users can withdraw consent as easily as they gave it: -->
<!-- <a href="#" onclick="GDPRConsent.open();return false;">Cookie settings</a> -->`;
    const css = `#gdpr-consent-banner{position:fixed;left:16px;right:16px;${o.position === 'top' ? 'top:16px' : 'bottom:16px'};z-index:2147483000;display:flex;justify-content:center;font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
#gdpr-consent-banner[hidden]{display:none}
#gdpr-consent-banner .gdpr-cb-inner{max-width:720px;width:100%;background:#fff;color:#1b1f24;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.18);padding:20px 22px}
#gdpr-consent-banner h2{margin:0 0 6px;font-size:18px}
#gdpr-consent-banner p{margin:0 0 12px}
#gdpr-consent-banner a{color:${o.color}}
#gdpr-consent-banner form{display:grid;gap:6px;margin:0 0 12px}
#gdpr-consent-banner .gdpr-cb-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
#gdpr-consent-banner button{flex:1 1 140px;padding:10px 14px;border-radius:8px;border:2px solid ${o.color};font:inherit;font-weight:600;cursor:pointer}
/* Accept and Reject intentionally share identical styling (no dark patterns) */
#gdpr-consent-banner button[data-gdpr=accept],#gdpr-consent-banner button[data-gdpr=reject]{background:${o.color};color:#fff}
#gdpr-consent-banner button[data-gdpr=settings],#gdpr-consent-banner button[data-gdpr=save]{background:#fff;color:${o.color}}
#gdpr-consent-banner button:focus-visible{outline:3px solid #000;outline-offset:2px}
@media (prefers-color-scheme:dark){#gdpr-consent-banner .gdpr-cb-inner{background:#1c2128;color:#e6edf3}#gdpr-consent-banner a{color:#9db8ff}#gdpr-consent-banner button[data-gdpr=settings],#gdpr-consent-banner button[data-gdpr=save]{background:transparent;color:#e6edf3}}`;
    const js = `(function(){
  var KEY=${JSON.stringify(o.storageKey)}, VERSION=${o.version}, CATS=${JSON.stringify(cats)};
  var el=document.getElementById('gdpr-consent-banner'); if(!el) return;
  var prefs=el.querySelector('#gdpr-cb-prefs'), listeners=[];
  function read(){try{var v=JSON.parse(localStorage.getItem(KEY));return v&&v.v===VERSION?v:null}catch(e){return null}}
  function write(c){var v={v:VERSION,ts:new Date().toISOString(),c:c};try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){} return v}
  function activate(c){
    document.querySelectorAll('script[type="text/plain"][data-consent]').forEach(function(s){
      if(!c[s.getAttribute('data-consent')]||s.dataset.gdprLoaded) return;
      var n=document.createElement('script'); for(var i=0;i<s.attributes.length;i++){var a=s.attributes[i]; if(a.name!=='type') n.setAttribute(a.name,a.value)}
      if(!s.src) n.textContent=s.textContent; s.dataset.gdprLoaded='1'; s.parentNode.insertBefore(n,s.nextSibling);
    });
    document.querySelectorAll('iframe[data-consent][data-src]').forEach(function(f){ if(c[f.getAttribute('data-consent')]&&!f.src) f.src=f.getAttribute('data-src') });
    if(typeof window.gtag==='function'){ window.gtag('consent','update',{analytics_storage:c.analytics?'granted':'denied',ad_storage:c.marketing?'granted':'denied',ad_user_data:c.marketing?'granted':'denied',ad_personalization:c.marketing?'granted':'denied'}) }
    listeners.forEach(function(fn){try{fn(c)}catch(e){}});
  }
  function decide(all){var prev=read(), c={necessary:true};
    CATS.forEach(function(k){c[k]=all===true?true:all===false?false:!!(prefs.elements[k]&&prefs.elements[k].checked)});
    write(c); el.hidden=true;
    // scripts that already run cannot be unloaded: reload when consent was withdrawn
    if(prev&&CATS.some(function(k){return prev.c[k]&&!c[k]})){location.reload();return}
    activate(c)}
  function open(focus){var cur=read(); CATS.forEach(function(k){if(prefs.elements[k]) prefs.elements[k].checked=!!(cur&&cur.c[k])}); el.hidden=false; if(focus!==false){var b=el.querySelector('button'); b&&b.focus()}}
  el.addEventListener('click',function(e){var a=e.target.getAttribute&&e.target.getAttribute('data-gdpr'); if(!a) return;
    if(a==='accept') decide(true); else if(a==='reject') decide(false); else if(a==='save') decide(null);
    else if(a==='settings'){prefs.hidden=false; e.target.hidden=true; el.querySelector('[data-gdpr=save]').hidden=false}});
  window.GDPRConsent={open:open,get:function(){var r=read();return r?r.c:null},onChange:function(fn){listeners.push(fn)},reset:function(){try{localStorage.removeItem(KEY)}catch(e){} open()}};
  var cur=read(); if(cur) activate(cur.c); else open(false);
})();`;
    const head = o.consentMode ? `<!-- Google Consent Mode v2: put this in <head>, BEFORE the Google tag (gtag.js or GTM). -->
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
(function(){ try { var v = JSON.parse(localStorage.getItem(${JSON.stringify(o.storageKey)})); if (v && v.v === ${o.version}) gtag('consent', 'update', { analytics_storage: v.c.analytics ? 'granted' : 'denied', ad_storage: v.c.marketing ? 'granted' : 'denied', ad_user_data: v.c.marketing ? 'granted' : 'denied', ad_personalization: v.c.marketing ? 'granted' : 'denied' }); } catch (e) {} })();
</script>
<!-- End of the <head> part. The banner below goes before </body>. -->
` : '';
    return { html, css, js, head, snippet: head + '<style>\n' + css + '\n</style>\n' + html + '\n<script>\n' + js + '\n</script>' };
  }

  /* ------------------------------------------------------------------ */
  /* Utils                                                               */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* Cookie list, records of processing, processing agreement, monitor  */
  /* ------------------------------------------------------------------ */

  // Cookies a service usually sets once it runs. Used when a scan saw the service but not its cookies
  // (server scans see no JavaScript cookies). Lifetimes from the vendors' documentation.
  const TYPICAL_COOKIES = {
    'google-analytics': [['_ga', '2y', 'Distinguishes visitors', 'Unterscheidet Besucher'], ['_ga_<ID>', '2y', 'Keeps the session state', 'Speichert den Sitzungsstatus']],
    'google-ads': [['_gcl_au', '90d', 'Links ad clicks to conversions', 'Verknüpft Anzeigenklicks mit Conversions'], ['IDE', '13mo', 'Personalised ads (doubleclick.net)', 'Personalisierte Werbung (doubleclick.net)']],
    'meta-pixel': [['_fbp', '90d', 'Identifies the browser for ads', 'Erkennt den Browser für Werbung'], ['fr', '90d', 'Ad delivery and measurement (facebook.com)', 'Auslieferung und Messung von Werbung (facebook.com)']],
    'linkedin-insight': [['li_sugr', '90d', 'Probabilistic visitor ID', 'Wahrscheinlichkeitsbasierte Besucher-ID'], ['bcookie', '1y', 'Browser ID (linkedin.com)', 'Browser-ID (linkedin.com)']],
    'tiktok-pixel': [['_ttp', '13mo', 'Measures ad performance', 'Misst den Werbeerfolg']],
    'pinterest': [['_pin_unauth', '1y', 'Groups actions of visitors who are not logged in', 'Fasst Aktionen nicht angemeldeter Besucher zusammen']],
    'bing-ads': [['_uetsid', '1d', 'Joins page views into a session', 'Fasst Seitenaufrufe zu einer Sitzung zusammen'], ['_uetvid', '13mo', 'Recognises the visitor', 'Erkennt den Besucher wieder']],
    'hotjar': [['_hjSessionUser_<ID>', '1y', 'Recognises the visitor across visits', 'Erkennt den Besucher bei späteren Besuchen'], ['_hjSession_<ID>', '30min', 'Holds the current session', 'Hält die aktuelle Sitzung']],
    'clarity': [['_clck', '1y', 'Recognises the visitor', 'Erkennt den Besucher wieder'], ['_clsk', '1d', 'Joins page views into a recording', 'Fasst Seitenaufrufe zu einer Aufzeichnung zusammen']],
    'hubspot': [['hubspotutk', '6mo', 'Visitor identity for forms', 'Besucher-ID für Formulare'], ['__hstc', '6mo', 'Tracks visits', 'Verfolgt Besuche'], ['__hssc', '30min', 'Counts page views in a session', 'Zählt Seitenaufrufe einer Sitzung']],
    'matomo-cloud': [['_pk_id.*', '13mo', 'Visitor ID', 'Besucher-ID'], ['_pk_ses.*', '30min', 'Session', 'Sitzung']],
    'youtube': [['YSC', 'session', 'Counts video views (youtube.com)', 'Zählt Videoaufrufe (youtube.com)'], ['VISITOR_INFO1_LIVE', '6mo', 'Player settings and recommendations', 'Player-Einstellungen und Empfehlungen']],
    'vimeo': [['vuid', '2y', 'Player analytics (vimeo.com)', 'Player-Statistik (vimeo.com)']],
    'recaptcha': [['_GRECAPTCHA', '6mo', 'Bot protection (google.com)', 'Schutz vor Bots (google.com)']],
    'stripe': [['__stripe_mid', '1y', 'Fraud prevention', 'Betrugsprävention'], ['__stripe_sid', '30min', 'Fraud prevention', 'Betrugsprävention']]
  };
  const LIFE = { '2y': ['2 years', '2 Jahre'], '1y': ['1 year', '1 Jahr'], '13mo': ['13 months', '13 Monate'], '6mo': ['6 months', '6 Monate'], '90d': ['90 days', '90 Tage'], '1d': ['1 day', '1 Tag'], '30min': ['30 minutes', '30 Minuten'], session: ['End of session', 'Ende der Sitzung'] };
  const CAT_TEXT = {
    necessary: ['Necessary', 'Notwendig', 'Needed for the site to work. No consent needed.', 'Für den Betrieb der Website nötig. Keine Einwilligung nötig.'],
    functional: ['Functional', 'Funktional', 'Remember choices and power optional features. Set after consent.', 'Merken Einstellungen und ermöglichen Zusatzfunktionen. Erst nach Einwilligung.'],
    analytics: ['Statistics', 'Statistik', 'Measure how the site is used. Set only after consent.', 'Messen, wie die Website genutzt wird. Erst nach Einwilligung.'],
    marketing: ['Marketing', 'Marketing', 'Measure ads and build audiences. Set only after consent.', 'Messen Werbung und bilden Zielgruppen. Erst nach Einwilligung.'],
    'session-replay': ['Session recording', 'Sitzungsaufzeichnung', 'Record clicks, scrolling and typing. Set only after consent.', 'Zeichnen Klicks, Scrollen und Eingaben auf. Erst nach Einwilligung.'],
    media: ['External media', 'Externe Medien', 'Set by embedded videos, maps and social posts once they load. Load them only after a click or consent.', 'Werden von eingebetteten Videos, Karten und Social-Media-Beiträgen gesetzt. Erst nach Klick oder Einwilligung laden.'],
    unknown: ['Not yet classified', 'Noch nicht zugeordnet', 'Check what these do and move them to a category.', 'Prüfen, wofür sie dienen, und einer Kategorie zuordnen.']
  };
  const CAT_GROUP = { analytics: 'analytics', 'ab-testing': 'analytics', marketing: 'marketing', social: 'media', video: 'media', maps: 'media', 'session-replay': 'session-replay', functional: 'functional', chat: 'functional', necessary: 'necessary', captcha: 'necessary', payment: 'necessary', consent: 'necessary' };
  const fmtDays = (d, de) => (d == null ? (de ? 'Sitzung' : 'Session') : d <= 0 ? (de ? 'Sitzung' : 'Session') : d >= 365 ? (Math.round(d / 36.5) / 10) + (de ? ' Jahr(e)' : ' year(s)') : d >= 60 ? Math.round(d / 30) + (de ? ' Monate' : ' months') : d + (de ? ' Tag(e)' : ' day(s)'));
  const where = (country) => !country ? '—' : country === 'EU' ? 'EU' : country === 'US' ? 'USA' : EEA.includes(country) ? country + ' (EU)' : country;
  const cell = (x) => String(x == null ? '' : x).replace(/\|/g, '\\|').replace(/\n/g, ' ');

  /** Cookie list (cookie declaration) for the privacy policy, built from a scan report. */
  function cookieDeclarationMarkdown(r, o) {
    o = Object.assign({ lang: 'en', company: '', settingsHint: true }, clean(o));
    const de = o.lang === 'de';
    const rows = {};
    const push = (group, row) => { (rows[group] = rows[group] || []).push(row); };
    const seen = new Set();
    ((r && r.cookies) || []).forEach((c) => {
      const t = (r.trackers || []).find((x) => x.vendor && c.vendor && x.vendor.indexOf(c.vendor.split(' ')[0]) === 0);
      let purpose = '';
      Object.values(TYPICAL_COOKIES).forEach((list) => list.forEach(([n, , en, deP]) => { const re = new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\.\\\*|<ID>/g, '.*') + '$'); if (!purpose && re.test(c.name)) purpose = de ? deP : en; }));
      if (!purpose && c.category === 'necessary') purpose = de ? 'Technisch notwendig (Sitzung, Sicherheit oder Einwilligung)' : 'Technically necessary (session, security or consent)';
      push(CAT_GROUP[c.category] || (c.category === 'unknown' ? 'unknown' : 'functional'), [c.name, c.vendor === 'Unknown' ? c.domain : c.vendor, purpose, fmtDays(c.lifetimeDays, de), where(t && t.country, de), true]);
      seen.add(c.name);
    });
    ((r && r.trackers) || []).forEach((t) => {
      (TYPICAL_COOKIES[t.id] || []).forEach(([name, life, en, deP]) => {
        const re = new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\.\\\*|<ID>/g, '.*') + '$');
        if (seen.has(name) || [...seen].some((x) => re.test(x))) return; seen.add(name);
        push(CAT_GROUP[t.category] || 'functional', [name, t.vendor || t.name, de ? deP : en, LIFE[life][de ? 1 : 0], where(t.country, de), false]);
      });
    });
    const noCookie = ((r && r.trackers) || []).filter((t) => !TYPICAL_COOKIES[t.id] && !['consent'].includes(t.category));
    const date = new Date().toLocaleDateString(de ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const L = [];
    L.push(de ? '# Cookie-Richtlinie' : '# Cookie policy', '');
    L.push(de
      ? (o.company ? o.company + ' verwendet' : 'Wir verwenden') + ' auf dieser Website Cookies und ähnliche Technologien. Notwendige Cookies setzen wir, weil die Website ohne sie nicht funktioniert (§ 25 Abs. 2 TDDDG). Alle anderen setzen wir nur mit Ihrer Einwilligung (§ 25 Abs. 1 TDDDG, Art. 6 Abs. 1 lit. a DSGVO).'
      : (o.company || 'We') + ' use' + (o.company ? 's' : '') + ' cookies and similar technologies on this website. Necessary cookies are set because the site cannot work without them. All others are set only with your consent (Art. 6(1)(a) GDPR, Art. 5(3) ePrivacy Directive).', '');
    if (o.settingsHint) L.push(de ? 'Sie können Ihre Auswahl jederzeit über den Link „Cookie-Einstellungen“ im Fußbereich jeder Seite ändern oder widerrufen.' : 'You can change or withdraw your choice at any time with the "Cookie settings" link at the bottom of every page.', '');
    if (!r) L.push(de ? '> Noch keine Website geprüft. Prüfen Sie zuerst Ihre Website, dann füllt sich diese Liste mit den gefundenen Diensten.' : '> No website checked yet. Check your website first and this list fills in with the services found.', '');
    const order = ['necessary', 'functional', 'analytics', 'marketing', 'session-replay', 'media', 'unknown'];
    order.forEach((g) => {
      if (!rows[g] || !rows[g].length) return;
      const ct = CAT_TEXT[g];
      L.push('## ' + ct[de ? 1 : 0], '', ct[de ? 3 : 2], '');
      L.push(de ? '| Cookie | Anbieter | Zweck | Speicherdauer | Datenübermittlung |' : '| Cookie | Provider | Purpose | Lifetime | Data goes to |', '|---|---|---|---|---|');
      rows[g].forEach(([n, v, pur, life, w, seenIt]) => L.push('| `' + cell(n) + '` | ' + cell(v) + ' | ' + cell(pur || (de ? '_Zweck ergänzen_' : '_Add the purpose_')) + ' | ' + cell(life) + ' | ' + cell(w) + (seenIt ? '' : ' ¹') + ' |'));
      L.push('');
    });
    if (noCookie.length) {
      L.push(de ? '## Dienste, die ohne Cookies Daten erhalten' : '## Services that receive data without cookies', '', de ? 'Diese Dienste setzen keine Cookies, erhalten beim Laden aber Ihre IP-Adresse und technische Daten Ihres Browsers.' : 'These services set no cookies, but receive your IP address and technical browser data when they load.', '');
      L.push(de ? '| Dienst | Anbieter | Art | Datenübermittlung |' : '| Service | Provider | Type | Data goes to |', '|---|---|---|---|');
      noCookie.forEach((t) => L.push('| ' + cell(t.name) + ' | ' + cell(t.vendor || '') + ' | ' + cell(t.category) + ' | ' + cell(where(t.country, de)) + ' |'));
      L.push('');
    }
    if (Object.values(rows).some((a) => a.some((x) => !x[5]))) L.push(de ? '¹ Übliche Cookies dieses Dienstes laut Anbieter. Mit der Chrome-Erweiterung prüfen Sie, welche Cookies Ihre Seite tatsächlich setzt.' : '¹ Cookies this service usually sets, according to the provider. Use the Chrome extension to see which cookies your site really sets.', '');
    L.push((de ? 'Stand: ' : 'Last updated: ') + date);
    return L.join('\n');
  }

  /** Records of processing activities (Art. 30) for a website, drafted from a scan report. */
  function websiteRopaMarkdown(r, o) {
    o = Object.assign({ lang: 'en', controller: '', dpo: '', contact: '' }, clean(o));
    const de = o.lang === 'de';
    const T = (en, d) => (de ? d : en);
    const trackers = (r && r.trackers) || [];
    const by = (cats) => trackers.filter((t) => cats.includes(t.category));
    const recip = (list) => list.length ? uniq(list.map((t) => (t.vendor || t.name) + ' (' + where(t.country, de) + ')')).join(', ') : T('_none found_', '_keine gefunden_');
    const transfer = (list) => { const out = uniq(list.filter((t) => t.country && !['EU', 'DE'].includes(t.country)).map((t) => where(t.country, de))); return out.length ? out.join(', ') + T(' – check Data Privacy Framework certification or SCCs', ' – DPF-Zertifizierung oder Standardvertragsklauseln prüfen') : T('No', 'Nein'); };
    const acts = [];
    acts.push({ name: T('Website hosting and server logs', 'Bereitstellung der Website und Server-Logs'), purpose: T('Deliver the website, keep it secure, find errors', 'Website ausliefern, Sicherheit gewährleisten, Fehler finden'), basis: T('Art. 6(1)(f) GDPR (legitimate interest in a secure site)', 'Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer sicheren Website)'), subjects: T('Website visitors', 'Besucher der Website'), data: T('IP address, date and time, page, browser, referrer', 'IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser, Referrer'), recipients: T('_Hosting provider_', '_Hosting-Anbieter_'), transfer: T('_Check where your host stores data_', '_Speicherort des Hosters prüfen_'), retention: T('_e.g. 7–14 days_', '_z. B. 7–14 Tage_') });
    if (!r || r.forms) acts.push({ name: T('Contact form and email enquiries', 'Kontaktformular und E-Mail-Anfragen'), purpose: T('Answer enquiries', 'Anfragen beantworten'), basis: T('Art. 6(1)(b) GDPR (pre-contract) or (f)', 'Art. 6 Abs. 1 lit. b DSGVO (vorvertraglich) oder lit. f'), subjects: T('People who contact you', 'Anfragende Personen'), data: T('Name, email, message, optional phone', 'Name, E-Mail, Nachricht, optional Telefon'), recipients: T('_Email provider, CRM_', '_E-Mail-Anbieter, CRM_'), transfer: T('_Check_', '_Prüfen_'), retention: T('_Until the enquiry is closed, then statutory periods_', '_Bis zur Erledigung, danach gesetzliche Fristen_') });
    const groups = [
      [['analytics', 'ab-testing'], T('Website statistics', 'Website-Statistik'), T('Understand how the site is used', 'Nutzung der Website auswerten'), T('Art. 6(1)(a) GDPR, consent (§ 25(1) TDDDG in Germany)', 'Art. 6 Abs. 1 lit. a DSGVO, Einwilligung (§ 25 Abs. 1 TDDDG)'), T('Pseudonymous IDs, IP address, pages viewed, device data', 'Pseudonyme IDs, IP-Adresse, aufgerufene Seiten, Gerätedaten')],
      [['marketing', 'tag-manager'], T('Advertising and conversion tracking', 'Werbung und Conversion-Messung'), T('Measure and target ads', 'Werbung messen und ausspielen'), T('Art. 6(1)(a) GDPR, consent', 'Art. 6 Abs. 1 lit. a DSGVO, Einwilligung'), T('Online IDs, IP address, clicks, conversions', 'Online-Kennungen, IP-Adresse, Klicks, Conversions')],
      [['session-replay'], T('Session recording and heatmaps', 'Sitzungsaufzeichnung und Heatmaps'), T('Improve usability', 'Bedienbarkeit verbessern'), T('Art. 6(1)(a) GDPR, consent', 'Art. 6 Abs. 1 lit. a DSGVO, Einwilligung'), T('Clicks, mouse movement, scrolling, form input (masked), device data', 'Klicks, Mausbewegungen, Scrollen, Formulareingaben (maskiert), Gerätedaten')],
      [['video', 'maps', 'social'], T('Embedded videos, maps and social media', 'Eingebettete Videos, Karten und Social Media'), T('Show third-party content', 'Inhalte Dritter anzeigen'), T('Art. 6(1)(a) GDPR, consent (load after a click)', 'Art. 6 Abs. 1 lit. a DSGVO, Einwilligung (Laden erst nach Klick)'), T('IP address, device data, cookies of the provider', 'IP-Adresse, Gerätedaten, Cookies des Anbieters')],
      [['fonts', 'cdn'], T('Fonts and content delivery', 'Schriftarten und Content Delivery'), T('Load fonts, scripts and images quickly', 'Schriften, Skripte und Bilder schnell laden'), T('Art. 6(1)(f) GDPR; self-hosting avoids the transfer', 'Art. 6 Abs. 1 lit. f DSGVO; Selbst-Hosting vermeidet die Übermittlung'), T('IP address, device data', 'IP-Adresse, Gerätedaten')],
      [['captcha'], T('Spam and bot protection', 'Schutz vor Spam und Bots'), T('Keep forms free of spam', 'Formulare vor Spam schützen'), T('Art. 6(1)(f) GDPR or consent, depending on the tool', 'Art. 6 Abs. 1 lit. f DSGVO oder Einwilligung, je nach Dienst'), T('IP address, device and behaviour data', 'IP-Adresse, Geräte- und Verhaltensdaten')],
      [['payment'], T('Payments', 'Zahlungsabwicklung'), T('Take payments', 'Zahlungen abwickeln'), T('Art. 6(1)(b) GDPR (contract)', 'Art. 6 Abs. 1 lit. b DSGVO (Vertrag)'), T('Name, payment data, order data', 'Name, Zahlungsdaten, Bestelldaten')],
      [['chat'], T('Live chat and support', 'Live-Chat und Support'), T('Answer questions', 'Fragen beantworten'), T('Art. 6(1)(b) or (f) GDPR; consent if it loads before a click', 'Art. 6 Abs. 1 lit. b oder f DSGVO; Einwilligung, falls vor Klick geladen'), T('Messages, name, email, device data', 'Nachrichten, Name, E-Mail, Gerätedaten')]
    ];
    groups.forEach(([cats, name, purpose, basis, data]) => { const list = by(cats); if (list.length) acts.push({ name, purpose, basis, subjects: T('Website visitors', 'Besucher der Website'), data, recipients: recip(list), transfer: transfer(list), retention: T('_Per provider settings, e.g. 14 months_', '_Laut Einstellungen des Anbieters, z. B. 14 Monate_') }); });
    const date = new Date().toISOString().slice(0, 10);
    const L = [T('# Records of processing activities (Art. 30 GDPR)', '# Verzeichnis von Verarbeitungstätigkeiten (Art. 30 DSGVO)'), '',
      T('> Draft from a website check' + (r && r.url ? ' of ' + r.url : '') + ' on ' + date + '. Suggested legal bases need checking; fill in every _italic_ field. Add processing that a website check cannot see (HR, accounting, CRM).', '> Entwurf aus einer Website-Prüfung' + (r && r.url ? ' von ' + r.url : '') + ' vom ' + date + '. Vorgeschlagene Rechtsgrundlagen prüfen; alle _kursiven_ Felder ausfüllen. Verarbeitungen ergänzen, die eine Website-Prüfung nicht sieht (Personal, Buchhaltung, CRM).'), '',
      T('## Controller', '## Verantwortlicher'), '',
      '| | |', '|---|---|',
      '| ' + T('Controller', 'Verantwortlicher') + ' | ' + cell(o.controller || T('_Name, address_', '_Name, Anschrift_')) + ' |',
      '| ' + T('Contact', 'Kontakt') + ' | ' + cell(o.contact || T('_Email, phone_', '_E-Mail, Telefon_')) + ' |',
      '| ' + T('Data protection officer', 'Datenschutzbeauftragter') + ' | ' + cell(o.dpo || T('_If appointed_', '_Falls benannt_')) + ' |', ''];
    acts.forEach((a, i) => {
      L.push('## ' + (i + 1) + '. ' + a.name, '', '| | |', '|---|---|',
        '| ' + T('Purpose', 'Zweck') + ' | ' + cell(a.purpose) + ' |',
        '| ' + T('Legal basis (suggested)', 'Rechtsgrundlage (Vorschlag)') + ' | ' + cell(a.basis) + ' |',
        '| ' + T('Data subjects', 'Betroffene Personen') + ' | ' + cell(a.subjects) + ' |',
        '| ' + T('Personal data', 'Datenkategorien') + ' | ' + cell(a.data) + ' |',
        '| ' + T('Recipients', 'Empfänger') + ' | ' + cell(a.recipients) + ' |',
        '| ' + T('Transfer outside the EU', 'Übermittlung in Drittländer') + ' | ' + cell(a.transfer) + ' |',
        '| ' + T('Erasure period', 'Löschfrist') + ' | ' + cell(a.retention) + ' |',
        '| ' + T('Security measures (Art. 32)', 'Technische und organisatorische Maßnahmen') + ' | ' + T('_See the TOM document_', '_Siehe TOM-Dokument_') + ' |', '');
    });
    return L.join('\n');
  }

  /** Data processing agreement (Art. 28(3) GDPR) – a starting point, not legal advice. */
  function dpaMarkdown(o) {
    o = Object.assign({ lang: 'en', controller: '', processor: '', service: '', data: '', subjects: '', subprocessors: [] }, clean(o));
    const de = o.lang === 'de';
    const T = (en, d) => (de ? d : en);
    const C = o.controller || T('[Controller: name, address]', '[Verantwortlicher: Name, Anschrift]');
    const P = o.processor || T('[Processor: name, address]', '[Auftragsverarbeiter: Name, Anschrift]');
    const subs = (Array.isArray(o.subprocessors) ? o.subprocessors : String(o.subprocessors).split(/\n/)).map((x) => x.trim()).filter(Boolean);
    const L = [];
    L.push(T('# Data processing agreement (Art. 28 GDPR)', '# Vertrag über die Auftragsverarbeitung (Art. 28 DSGVO)'), '');
    L.push(T('> Template covering the content Art. 28(3) GDPR requires. Adapt it to the service and have it reviewed before signing. Many providers offer their own agreement: if so, check it against this list instead.', '> Vorlage mit den Inhalten, die Art. 28 Abs. 3 DSGVO verlangt. An den Dienst anpassen und vor der Unterschrift prüfen lassen. Viele Anbieter stellen einen eigenen Vertrag bereit: Dann diesen anhand dieser Liste prüfen.'), '');
    L.push(T('between', 'zwischen'), '', '**' + cell(C) + '**  ', T('(the "Controller")', '(„Verantwortlicher“)'), '', T('and', 'und'), '', '**' + cell(P) + '**  ', T('(the "Processor")', '(„Auftragsverarbeiter“)'), '');
    const sec = [
      [T('Subject matter and duration', 'Gegenstand und Dauer'), T('The Processor provides ' + (o.service || '[service, e.g. web hosting]') + ' to the Controller and in doing so processes personal data on the Controller\'s behalf. This agreement runs for as long as the main contract does.', 'Der Auftragsverarbeiter erbringt für den Verantwortlichen ' + (o.service || '[Leistung, z. B. Webhosting]') + ' und verarbeitet dabei personenbezogene Daten in dessen Auftrag. Dieser Vertrag gilt so lange wie der Hauptvertrag.')],
      [T('Nature, purpose, data and data subjects', 'Art, Zweck, Daten und Betroffene'), T('Personal data: ' + (o.data || '[e.g. contact data, usage data, IP addresses]') + '. Data subjects: ' + (o.subjects || '[e.g. customers, website visitors]') + '. Purpose: providing the service described in section 1 only.', 'Datenkategorien: ' + (o.data || '[z. B. Kontaktdaten, Nutzungsdaten, IP-Adressen]') + '. Betroffene: ' + (o.subjects || '[z. B. Kunden, Website-Besucher]') + '. Zweck: ausschließlich die Erbringung der Leistung nach Ziffer 1.')],
      [T('Instructions (Art. 28(3)(a))', 'Weisungen (Art. 28 Abs. 3 lit. a)'), T('The Processor processes personal data only on documented instructions from the Controller, including for transfers to third countries, unless EU or member-state law requires otherwise; it then informs the Controller first unless that law forbids it. The Processor tells the Controller immediately if it believes an instruction breaks data protection law.', 'Der Auftragsverarbeiter verarbeitet personenbezogene Daten nur auf dokumentierte Weisung des Verantwortlichen, auch bei Übermittlungen in Drittländer, sofern nicht Unionsrecht oder Recht eines Mitgliedstaats etwas anderes verlangt; dann informiert er den Verantwortlichen vorher, soweit das Recht dies nicht verbietet. Hält er eine Weisung für rechtswidrig, teilt er dies unverzüglich mit.')],
      [T('Confidentiality (Art. 28(3)(b))', 'Vertraulichkeit (Art. 28 Abs. 3 lit. b)'), T('Everyone authorised to process the data is bound to confidentiality by contract or by law.', 'Alle Personen, die Zugang zu den Daten haben, sind vertraglich oder gesetzlich zur Vertraulichkeit verpflichtet.')],
      [T('Security (Art. 28(3)(c), Art. 32)', 'Sicherheit (Art. 28 Abs. 3 lit. c, Art. 32)'), T('The Processor takes the technical and organisational measures in Annex 2 and keeps them up to date. It may replace them only with measures that are at least as effective.', 'Der Auftragsverarbeiter trifft die technischen und organisatorischen Maßnahmen nach Anlage 2 und hält sie aktuell. Er darf sie nur durch mindestens gleichwertige Maßnahmen ersetzen.')],
      [T('Sub-processors (Art. 28(2), (4))', 'Unterauftragsverarbeiter (Art. 28 Abs. 2, 4)'), T('The Controller approves the sub-processors in Annex 3. The Processor informs the Controller in writing before adding or replacing one, so the Controller can object. Each sub-processor must accept the same data protection obligations as in this agreement; the Processor remains liable for them.', 'Der Verantwortliche genehmigt die Unterauftragsverarbeiter nach Anlage 3. Vor dem Hinzufügen oder Ersetzen informiert der Auftragsverarbeiter schriftlich, damit der Verantwortliche widersprechen kann. Jeder Unterauftragsverarbeiter übernimmt dieselben Datenschutzpflichten; der Auftragsverarbeiter haftet für ihn.')],
      [T('Data subjects\' rights (Art. 28(3)(e))', 'Rechte der Betroffenen (Art. 28 Abs. 3 lit. e)'), T('The Processor helps the Controller, with suitable technical and organisational measures, to answer requests to exercise rights under Art. 12–22 GDPR, and forwards any request it receives directly without delay.', 'Der Auftragsverarbeiter unterstützt den Verantwortlichen mit geeigneten Maßnahmen bei der Beantwortung von Anträgen nach Art. 12–22 DSGVO und leitet direkt eingehende Anträge unverzüglich weiter.')],
      [T('Support with security, breaches and DPIAs (Art. 28(3)(f))', 'Unterstützung bei Sicherheit, Datenpannen und DSFA (Art. 28 Abs. 3 lit. f)'), T('The Processor helps the Controller meet Art. 32–36 GDPR. It reports any personal data breach to the Controller without undue delay, at the latest within [24] hours of becoming aware of it, with the information listed in Art. 33(3).', 'Der Auftragsverarbeiter unterstützt den Verantwortlichen bei den Pflichten nach Art. 32–36 DSGVO. Verletzungen des Schutzes personenbezogener Daten meldet er unverzüglich, spätestens innerhalb von [24] Stunden nach Kenntnis, mit den Angaben nach Art. 33 Abs. 3.')],
      [T('Deletion and return (Art. 28(3)(g))', 'Löschung und Rückgabe (Art. 28 Abs. 3 lit. g)'), T('When the service ends, the Processor deletes or returns all personal data, as the Controller chooses, and deletes existing copies unless the law requires storing them. It confirms the deletion in writing.', 'Nach Ende der Leistung löscht der Auftragsverarbeiter nach Wahl des Verantwortlichen alle personenbezogenen Daten oder gibt sie zurück und löscht vorhandene Kopien, sofern keine gesetzliche Aufbewahrungspflicht besteht. Er bestätigt die Löschung schriftlich.')],
      [T('Information and audits (Art. 28(3)(h))', 'Nachweise und Kontrollen (Art. 28 Abs. 3 lit. h)'), T('The Processor provides all information needed to show compliance with Art. 28 and allows audits and inspections by the Controller or an auditor it appoints, after reasonable notice. Current certifications (e.g. ISO 27001) may be used as evidence.', 'Der Auftragsverarbeiter stellt alle Informationen zum Nachweis der Pflichten aus Art. 28 bereit und ermöglicht Überprüfungen durch den Verantwortlichen oder einen beauftragten Prüfer nach angemessener Vorankündigung. Aktuelle Zertifikate (z. B. ISO 27001) können als Nachweis dienen.')],
      [T('Transfers outside the EU', 'Übermittlung in Drittländer'), T('Personal data is processed in the EU/EEA. Processing elsewhere needs the Controller\'s prior written consent and a safeguard under Art. 44–49 GDPR (e.g. adequacy decision, EU–US Data Privacy Framework, standard contractual clauses).', 'Die Verarbeitung erfolgt in der EU bzw. im EWR. Eine Verarbeitung außerhalb erfordert die vorherige schriftliche Zustimmung des Verantwortlichen und eine Garantie nach Art. 44–49 DSGVO (z. B. Angemessenheitsbeschluss, EU-US Data Privacy Framework, Standardvertragsklauseln).')],
      [T('Final provisions', 'Schlussbestimmungen'), T('If this agreement and the main contract conflict, this agreement prevails on data protection. Changes need text form. The law of [country] applies.', 'Bei Widersprüchen zum Hauptvertrag geht dieser Vertrag in Datenschutzfragen vor. Änderungen bedürfen der Textform. Es gilt das Recht der Bundesrepublik Deutschland.')]
    ];
    sec.forEach(([h, t], i) => L.push('## ' + (i + 1) + '. ' + h, '', t, ''));
    L.push(T('## Annex 1: Details of processing', '## Anlage 1: Einzelheiten der Verarbeitung'), '', '| | |', '|---|---|', '| ' + T('Service', 'Leistung') + ' | ' + cell(o.service || '_…_') + ' |', '| ' + T('Personal data', 'Datenkategorien') + ' | ' + cell(o.data || '_…_') + ' |', '| ' + T('Data subjects', 'Betroffene') + ' | ' + cell(o.subjects || '_…_') + ' |', '| ' + T('Place of processing', 'Ort der Verarbeitung') + ' | _…_ |', '');
    L.push(T('## Annex 2: Technical and organisational measures', '## Anlage 2: Technische und organisatorische Maßnahmen'), '');
    [[T('Access control to premises and systems', 'Zutritts- und Zugangskontrolle'), T('_Locked data centre, personal accounts, multi-factor login_', '_Gesichertes Rechenzentrum, persönliche Konten, Mehr-Faktor-Anmeldung_')],
      [T('Access rights', 'Zugriffskontrolle'), T('_Roles, least privilege, regular review_', '_Rollen, minimale Rechte, regelmäßige Überprüfung_')],
      [T('Transfer security', 'Weitergabekontrolle'), T('_TLS 1.2+ for all connections, encrypted backups_', '_TLS 1.2+ für alle Verbindungen, verschlüsselte Backups_')],
      [T('Input logging', 'Eingabekontrolle'), T('_Audit logs for changes to personal data_', '_Protokolle über Änderungen an personenbezogenen Daten_')],
      [T('Availability', 'Verfügbarkeitskontrolle'), T('_Daily backups, tested restore, redundant power_', '_Tägliche Backups, getestete Wiederherstellung, redundante Stromversorgung_')],
      [T('Separation', 'Trennungsgebot'), T('_Separate customers and environments_', '_Trennung nach Kunden und Umgebungen_')],
      [T('Regular review', 'Regelmäßige Überprüfung'), T('_Yearly review of these measures_', '_Jährliche Überprüfung dieser Maßnahmen_')]].forEach(([a, b]) => L.push('- **' + a + ':** ' + b));
    L.push('', T('## Annex 3: Approved sub-processors', '## Anlage 3: Genehmigte Unterauftragsverarbeiter'), '', T('| Company | Service | Location |', '| Unternehmen | Leistung | Ort |'), '|---|---|---|');
    (subs.length ? subs : [T('_Name_ | _Service_ | _Country_', '_Name_ | _Leistung_ | _Land_')]).forEach((x) => L.push('| ' + (x.includes('|') ? x : cell(x) + ' | _…_ | _…_') + ' |'));
    L.push('', '---', '', T('Place, date, signature (Controller)', 'Ort, Datum, Unterschrift (Verantwortlicher)') + '  ', '', T('Place, date, signature (Processor)', 'Ort, Datum, Unterschrift (Auftragsverarbeiter)'));
    return L.join('\n');
  }

  /** Processors a scan found that usually need a data processing agreement. */
  function processorsFrom(r) {
    return uniq(((r && r.trackers) || []).filter((t) => !['social'].includes(t.category)).map((t) => (t.vendor || t.name) + (t.country ? ' (' + t.country + ')' : '')));
  }

  /** GitHub Actions workflow that re-checks a site on a schedule and fails on new problems. */
  function monitorWorkflow(o) {
    o = Object.assign({ url: 'https://example.com', schedule: 'weekly', pages: 25, failOn: 'new', repo: 'YOUR-ORG/gdpr-compliance-suite', region: 'EU' }, clean(o));
    const cron = { daily: '17 6 * * *', weekly: '17 6 * * 1', monthly: '17 6 1 * *' }[o.schedule] || '17 6 * * 1';
    // Every value lands in a YAML file that runs shell commands: allow only strictly validated values
    const url = normalizeUrl(o.url) || 'https://example.com/';
    const safeUrlArg = /^https?:\/\/[\w.:[\]%/?=&+,;~@!-]*$/.test(url) && !/\$\{\{|['"`$\\]/.test(url) ? url : 'https://example.com/';
    const repo = /^[\w.-]{1,100}\/[\w.-]{1,100}$/.test(o.repo) ? o.repo : 'YOUR-ORG/gdpr-compliance-suite';
    const ref = /^[\w./-]{1,100}$/.test(o.ref || '') ? o.ref : 'main';
    const pages = Math.max(1, Math.min(500, Math.floor(+o.pages) || 25));
    const region = o.region === 'DE' ? 'DE' : 'EU';
    const failOn = ['new', 'critical', 'high', 'medium', 'low'].includes(o.failOn) ? o.failOn : 'new';
    const fail = failOn === 'new' ? '--baseline baseline/gdpr-baseline.json --fail-on-new' : '--fail-on ' + failOn;
    o = Object.assign({}, o, { url: safeUrlArg, repo, ref, pages, region, failOn });
    return `# GDPR monitoring: re-checks ${o.url} on a schedule.
# The run fails when ${o.failOn === 'new' ? 'a new problem appears' : 'a problem of severity ' + o.failOn + ' or worse exists'}; GitHub then emails you.
# Put this file in .github/workflows/ of any repository. Free on GitHub for public and private repos (within the free minutes).
name: GDPR monitoring
on:
  schedule:
    - cron: '${cron}'
  workflow_dispatch:
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    env:
      SITE_URL: '${o.url}'
    steps:
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - name: Get the checker
        # pin "ref" to a release tag or commit you have reviewed, so later changes cannot run unseen
        run: git clone --depth 1 --branch ${o.ref} https://github.com/${o.repo}.git checker
      - name: Restore last result
        uses: actions/cache/restore@v4
        with:
          path: baseline
          key: gdpr-baseline-\${{ github.run_id }}
          restore-keys: gdpr-baseline-
      - name: Check the site (up to ${o.pages} pages)
        run: node checker/cli/gdpr-check.js site "$SITE_URL" --max ${o.pages} --region ${o.region} ${fail} --report gdpr-report.md
      - name: Save result for next time
        if: always()
        uses: actions/cache/save@v4
        with:
          path: baseline
          key: gdpr-baseline-\${{ github.run_id }}
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: gdpr-report, path: gdpr-report.md }
`;
  }

  /** Merge several page reports into one whole-site report. */
  function mergeReports(reports, opts) {
    opts = opts || {};
    reports = (reports || []).filter(Boolean);
    if (!reports.length) return null;
    const findings = new Map(); const trackers = new Map(); const cookies = new Map(); const third = new Map(); const passed = new Set();
    reports.forEach((r) => {
      const path = (safeUrl(r.url) || {}).pathname || r.url;
      r.findings.forEach((f) => {
        const m = findings.get(f.id);
        if (m) { m.pages.push(path); f.evidence.forEach((e) => { if (m.evidence.length < 12 && !m.evidence.includes(e)) m.evidence.push(e); }); if (SEVERITIES.indexOf(f.severity) < SEVERITIES.indexOf(m.severity)) m.severity = f.severity; }
        else findings.set(f.id, Object.assign({}, f, { evidence: f.evidence.slice(0, 12), pages: [path] }));
      });
      r.trackers.forEach((t) => { if (!trackers.has(t.id)) trackers.set(t.id, Object.assign({}, t, { pages: [] })); trackers.get(t.id).pages.push(path); });
      // gdpr-ignore-next-line: merging report data, no cookie is set
      (r.cookies || []).forEach((c) => { if (!cookies.has(c.name)) cookies.set(c.name, c); });
      (r.thirdParties || []).forEach((t) => { const m = third.get(t.host); if (m) m.count += t.count; else third.set(t.host, Object.assign({}, t)); });
      r.passed.forEach((p) => passed.add(p));
    });
    const list = [...findings.values()].sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || b.pages.length - a.pages.length);
    const de = reports[0].lang === 'de';
    list.forEach((f) => { if (reports.length > 1) f.evidence = [(de ? 'Auf ' : 'On ') + f.pages.length + (de ? ' von ' : ' of ') + reports.length + (de ? ' Seiten: ' : ' pages: ') + f.pages.slice(0, 4).join(', ') + (f.pages.length > 4 ? ' …' : '')].concat(f.evidence); });
    const summary = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    let penalty = 0;
    list.forEach((f) => { summary[f.severity]++; penalty += SEVERITY_PENALTY[f.severity]; });
    const score = Math.max(0, 100 - penalty);
    const first = reports[0];
    const host = (safeUrl(first.url) || {}).hostname || first.url;
    return Object.assign({}, first, {
      url: opts.startUrl || first.url, title: (de ? 'Ganze Website: ' : 'Whole site: ') + host, site: true,
      score, grade: gradeFor(score, summary), summary, findings: list, passed: [...passed],
      trackers: [...trackers.values()], cookies: [...cookies.values()], thirdParties: [...third.values()].sort((a, b) => b.count - a.count),
      forms: reports.reduce((n, r) => n + (r.forms || 0), 0),
      pages: reports.map((r) => ({ url: r.url, title: r.title, score: r.score, grade: r.grade, summary: r.summary })),
      note: opts.note || first.note
    });
  }

  /** Compare a new report with an older one: which problems are new, which are fixed. */
  function diffReports(prev, next) {
    const a = new Set(((prev && prev.findings) || []).map((f) => f.id));
    const b = new Set(((next && next.findings) || []).map((f) => f.id));
    return { added: next.findings.filter((f) => !a.has(f.id)), fixed: ((prev && prev.findings) || []).filter((f) => !b.has(f.id)) };
  }

  function uniq(a) { return [...new Set(a)]; }
  /** "example.com" → "https://example.com/"; returns '' for unusable input. */
  function normalizeUrl(u) {
    u = String(u || '').trim();
    if (!u || /\s/.test(u)) return '';
    // "host:port" (localhost:3000, shop.de:8080) is an address, not a scheme
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(u) && !/^[a-z0-9.-]+:\d+(\/|$)/i.test(u);
    if (!hasScheme) u = (/^(localhost|127\.|\[?::1)/i.test(u) ? 'http://' : 'https://') + u.replace(/^\/+/, '');
    const p = safeUrl(u);
    if (!p || !/^https?:$/.test(p.protocol)) return '';
    const host = p.hostname.replace(/^\[|\]$/g, '');
    const ok = host === 'localhost' || /^[\d.]+$/.test(host) || host.includes(':') || /^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(\.(?!-)[a-z0-9-]{1,63})*\.[a-z0-9-]{2,63}$/i.test(host);
    return ok ? p.href : '';
  }
  /** Drop undefined/empty-string options so template defaults apply. */
  function clean(o) {
    const r = {};
    Object.keys(o || {}).forEach((k) => { const v = o[k]; if (v !== undefined && v !== null && !(typeof v === 'string' && !v.trim())) r[k] = v; });
    return r;
  }
  /** Glob → RegExp for ignore lists: *, **, ?, trailing "/" = folder. Matches relative paths with "/" separators. */
  /**
   * .gdprignore glob → matcher with .test(path). Patterns come from untrusted repositories, so this
   * uses a linear set-of-positions matcher instead of a regular expression (no catastrophic backtracking).
   * Supports *, ** and ?. Unanchored patterns (no "/") match at any directory level; a match also
   * covers everything below a matched directory.
   */
  function globToRegExp(glob) {
    let g = String(glob || '').trim().slice(0, 256).replace(/\\/g, '/').replace(/^\.\//, '');
    if (g.endsWith('/')) g = g.slice(0, -1);
    const anchored = g.includes('/');
    const toks = [];
    for (let i = 0; i < g.length; i++) {
      if (g[i] === '*' && g[i + 1] === '*') { while (g[i + 1] === '*') i++; if (g[i + 1] === '/') i++; if (toks[toks.length - 1] !== '**') toks.push('**'); }
      else if (g[i] === '*') { if (toks[toks.length - 1] !== '*' && toks[toks.length - 1] !== '**') toks.push('*'); }
      else toks.push(g[i] === '?' ? '?' : { c: g[i] });
    }
    function test(path) {
      const str = String(path || ''); const n = str.length;
      let cur = new Uint8Array(n + 1);
      cur[0] = 1; if (!anchored) for (let p = 0; p < n; p++) if (str[p] === '/') cur[p + 1] = 1;
      for (const t of toks) {
        const nx = new Uint8Array(n + 1); let any = false;
        if (t === '**') { let on = 0; for (let p = 0; p <= n; p++) { on = on || cur[p]; if (on) { nx[p] = 1; any = true; } } }
        else if (t === '*') { let on = 0; for (let p = 0; p <= n; p++) { if (cur[p]) on = 1; if (on) { nx[p] = 1; any = true; } if (str[p] === '/') on = 0; } }
        else for (let p = 0; p < n; p++) { if (cur[p] && (t === '?' ? str[p] !== '/' : str[p] === t.c)) { nx[p + 1] = 1; any = true; } }
        if (!any) return false;
        cur = nx;
      }
      for (let p = 0; p <= n; p++) if (cur[p] && (p === n || str[p] === '/')) return true;
      return false;
    }
    return { test, source: g };
  }
  function trim(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function lowerKeys(o) { const r = {}; Object.keys(o || {}).forEach((k) => (r[k.toLowerCase()] = o[k])); return r; }

  return {
    VERSION, SEVERITIES, TRACKERS, CMPS, CODE_EXTENSIONS, IGNORE_DIRS, CATEGORY_LABEL,
    classifyCookie, lookupTracker, registrableDomain, transferRisk, classifyIdentifier,
    extractFromDocument, extractFromHtml, analyzePage, parseSetCookie,
    analyzeCode, collectDataInventory, ibanValid,
    normalizeUrl, globToRegExp,
    pageReportMarkdown, codeReportMarkdown, ropaMarkdown, privacyPolicyMarkdown, impressumMarkdown, dsarTemplate, cookieBanner,
    cookieDeclarationMarkdown, websiteRopaMarkdown, dpaMarkdown, processorsFrom, monitorWorkflow, mergeReports, diffReports, TYPICAL_COOKIES
  };
});
