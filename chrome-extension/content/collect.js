// Injected into the active tab (after lib/gdpr-core.js). The completion value is returned to the popup.
(() => {
  try {
    return globalThis.GDPRCore.extractFromDocument(document, location.href);
  } catch (e) {
    return { error: String(e && e.message || e) };
  }
})();
