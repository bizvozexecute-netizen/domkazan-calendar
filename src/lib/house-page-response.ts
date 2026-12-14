import { housePagesEnabled, readHouseCatalog } from "./house-pages";
import { housePageHtml } from "./house-page-html";
import { privacyPolicyUrl } from "./request-security";

export async function housePageResponse(slug?: string) {
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" };
  if (!housePagesEnabled()) return new Response("Not found", { status: 404, headers });
  try {
    const products = await readHouseCatalog();
    const selected = products.find(product => product.pagePath === `/dom/${slug}`);
    if (slug && !selected) return new Response('<!doctype html><html lang="ru"><head><meta name="robots" content="noindex"><title>Дом не найден — DomKazan</title></head><body><h1>Дом не найден</h1><a href="/dom">Все дома</a></body></html>', { status: 404, headers });
    const policy = privacyPolicyUrl() || "";
    return new Response(housePageHtml({
      products, selected, privacyUrl: policy, consentUrl: process.env.CONSENT_DOCUMENT_URL || "",
      testEnvironment: process.env.TEST_CATALOG_ENABLED === "true" || process.env.VERCEL_ENV === "preview",
      indexable: process.env.HOUSE_PAGES_INDEXABLE === "true",
      metrikaCounter: process.env.PUBLIC_METRIKA_COUNTER,
    }), { headers });
  } catch {
    return new Response('<!doctype html><html lang="ru"><head><meta name="robots" content="noindex"><title>Каталог временно недоступен</title></head><body><h1>Не удалось загрузить каталог</h1><p>Обновите страницу через несколько минут.</p></body></html>', {
      status: 503, headers: { ...headers, "Retry-After": "60" },
    });
  }
}
