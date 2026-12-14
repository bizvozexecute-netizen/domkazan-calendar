import { loadCatalog } from "../../ops/tilda-test-gateway/lib/catalog.js";
import slugs from "../../data/house-page-slugs.json" with { type: "json" };

export type CatalogProduct = {
  productUid: string;
  slug: string;
  name: string;
  description: string;
  facts: string;
  images: string[];
  amenities: string[];
  rutubeUrl: string | null;
  maxGuests: number | null;
  bedrooms: number | null;
  beds: number | null;
};

export function housePagesEnabled() {
  return process.env.HOUSE_PAGES_ENABLED === "true";
}

export function publicSiteOrigin() {
  const url = new URL(process.env.PUBLIC_SITE_ORIGIN || "https://domkazan116.ru");
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Invalid PUBLIC_SITE_ORIGIN");
  }
  return url.origin;
}

export function housePagePath(product: Pick<CatalogProduct, "productUid">) {
  const slug = (slugs as Record<string, string>)[product.productUid] || `dom-${product.productUid}`;
  if (!/^\d{12}$/.test(product.productUid) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Invalid house URL");
  return `/dom/${slug}`;
}

export async function readHouseCatalog() {
  // Retry one failed public read, while preserving 503 for a persistent outage.
  const data: { products: CatalogProduct[] } = await loadCatalog().catch(() => loadCatalog());
  return data.products.map(product => ({ ...product, pagePath: housePagePath(product) }));
}

export function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export function preservedSearch(params: URLSearchParams) {
  const result = new URLSearchParams();
  for (const key of ["checkIn", "checkOut", "guests", "amenities", "sort", "yclid", "gclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const value = params.get(key);
    if (value && value.length <= 240) result.set(key, value);
  }
  return result.size ? `?${result}` : "";
}

export function legacyHouseUid(value: string) {
  return value.match(/^(\d{12})(?:-[a-z0-9-]+)?$/)?.[1];
}
