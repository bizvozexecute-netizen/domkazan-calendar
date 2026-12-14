(() => {
  'use strict';
  const root = document.getElementById('house-page-widget');
  const content = document.getElementById('house-page-content');
  const configNode = document.getElementById('house-page-config');
  if (!root || !content || !configNode || !window.DomKazanCatalog) return;
  root.addEventListener('domkazan:error', () => {
    root.hidden = true;
    content.hidden = false;
  });
  try {
    const config = JSON.parse(configNode.textContent);
    root.addEventListener('domkazan:ready', () => {
      content.hidden = true;
      root.hidden = false;
    }, { once: true });
    window.DomKazanCatalog.mount({
      root, apiOrigin: location.origin, pagePath: location.pathname, catalogPagePath: '/dom',
      selectedHouseUid: config.selectedHouseUid, serverPage: true,
      catalogData: { products: config.products }, testMode: config.testEnvironment,
      privacyUrl: config.privacyUrl, consentUrl: config.consentUrl, embedded: true,
    });
  } catch {
    root.hidden = true;
    content.hidden = false;
  }
})();
