import { escapeHtml as html, housePagePath, publicSiteOrigin, type CatalogProduct } from "./house-pages";

type PageOptions = {
  products: CatalogProduct[];
  selected?: CatalogProduct;
  privacyUrl: string;
  consentUrl: string;
  testEnvironment?: boolean;
  indexable?: boolean;
  metrikaCounter?: string;
};

function safeJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function housePageHtml({ products, selected, privacyUrl, consentUrl, testEnvironment = false, indexable = false, metrikaCounter = "" }: PageOptions) {
  const origin = publicSiteOrigin();
  const path = selected ? housePagePath(selected) : "/dom";
  const title = selected ? `${selected.name} — аренда дома в Казани | DomKazan` : "Дома посуточно в Казани — каталог | DomKazan";
  const description = selected
    ? `${selected.name}. ${selected.facts.replace(/\s+/g, " ").slice(0, 130)}. Фото, видео, календарь и расчёт стоимости проживания.`
    : "Каталог загородных домов в Казани. Фотографии, описание, поиск по датам и количеству гостей, расчёт стоимости и заявка.";
  const card = (product: CatalogProduct) => `<article class="house-card"><a href="${html(housePagePath(product))}">${product.images[0] ? `<img src="${html(product.images[0])}" alt="${html(product.name)}" width="640" height="420" loading="lazy">` : ""}<h2>${html(product.name)}</h2></a><p>${html(product.maxGuests ? `До ${product.maxGuests} гостей` : "Условия размещения в карточке")}</p><a class="detail-link" href="${html(housePagePath(product))}">Подробнее о доме</a></article>`;
  const body = selected
    ? `<a class="back" href="/dom">← К результатам поиска</a><h1>${html(selected.name)}</h1>
      <p class="facts">${html([selected.maxGuests && `До ${selected.maxGuests} гостей`, selected.bedrooms && `${selected.bedrooms} спальни`, selected.beds && `${selected.beds} спальных мест`].filter(Boolean).join(" · "))}</p>
      <div class="photos" aria-label="Фотографии дома">${selected.images.slice(0, 5).map((src, index) => `<img src="${html(src)}" alt="${html(selected.name)} — фото ${index + 1}" width="960" height="640"${index ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join("")}</div>
      ${selected.rutubeUrl ? `<p><a class="button" href="${html(selected.rutubeUrl)}" target="_blank" rel="noopener noreferrer">Смотреть видео</a></p>` : ""}
      <div class="info-layout"><section class="house-copy"><h2>Описание дома</h2><p class="description">${html(selected.description)}</p></section>
      <aside class="booking"><h2>Проверить даты и стоимость</h2><p>Календарь и форма заявки загружаются автоматически. Для расчёта выберите даты и количество гостей.</p><noscript><p>Включите JavaScript для проверки дат и отправки заявки.</p></noscript></aside></div>
      <nav class="other-houses" aria-label="Другие дома"><h2>Другие дома</h2><ul>${products.filter(product => product.productUid !== selected.productUid).map(product => `<li><a href="${html(housePagePath(product))}">${html(product.name)}</a></li>`).join("")}</ul></nav>`
    : `<h1>Дома посуточно в Казани</h1><p class="facts">Выберите дом, чтобы посмотреть фотографии, проверить даты и стоимость.</p><div class="house-grid">${products.map(card).join("")}</div>`;
  const structured = selected ? {
    "@context": "https://schema.org", "@type": "LodgingBusiness",
    name: selected.name, description: selected.description, image: selected.images, url: origin + path,
  } : {
    "@context": "https://schema.org", "@type": "ItemList",
    itemListElement: products.map((product, index) => ({ "@type": "ListItem", position: index + 1, name: product.name, url: origin + housePagePath(product) })),
  };
  const config = { products: products.map(product => ({ ...product, pagePath: housePagePath(product) })), selectedHouseUid: selected?.productUid, privacyUrl, consentUrl, testEnvironment };
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${html(title)}</title><meta name="description" content="${html(description)}"><link rel="canonical" href="${html(origin + path)}">
    <meta name="robots" content="${indexable && !testEnvironment ? "index,follow" : "noindex,nofollow"}"><meta property="og:type" content="website"><meta property="og:title" content="${html(title)}"><meta property="og:description" content="${html(description)}"><meta property="og:url" content="${html(origin + path)}">
    ${selected?.images[0] ? `<meta property="og:image" content="${html(selected.images[0])}">` : ""}
    <link rel="stylesheet" href="/embed/domkazan-page.css"><script type="application/ld+json">${safeJson(structured)}</script>
    </head><body><header class="site-header"><a class="brand" href="/">DOM<span>KAZAN</span></a><nav aria-label="Основное меню"><a href="/#catalog">Каталог</a><a href="/info">Информация</a><a href="/contacts">Контакты</a></nav></header>
    ${testEnvironment ? '<p class="test-notice">Тестовый стенд. Цены и занятость тестовые.</p>' : ""}
    <main id="house-page-content">${body}</main><div id="house-page-widget" hidden></div>
    <footer><a href="/dom">Все дома</a>${privacyUrl ? `<a href="${html(privacyUrl)}">Политика обработки персональных данных</a>` : ""}</footer>
    <script type="application/json" id="house-page-config">${safeJson(config)}</script>
    <script defer src="/embed/domkazan-search.js"></script><script defer src="/embed/domkazan-catalog.js"></script><script defer src="/embed/domkazan-page.js"></script>
    ${!testEnvironment && /^\d{1,12}$/.test(metrikaCounter) ? `<script defer src="/embed/domkazan-analytics.js" data-counter="${metrikaCounter}"></script>` : ""}</body></html>`;
}
