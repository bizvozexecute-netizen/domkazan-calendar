import { escapeHtml, housePagesEnabled, publicSiteOrigin, readHouseCatalog } from "@/lib/house-pages";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!housePagesEnabled()) return new Response("Not found", { status: 404 });
  try {
    const origin = publicSiteOrigin();
    const products = await readHouseCatalog();
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeHtml(origin)}/dom</loc></url>${products.map(product => `<url><loc>${escapeHtml(origin + product.pagePath)}</loc></url>`).join("")}</urlset>`, { headers: {
      "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store",
      ...(process.env.HOUSE_PAGES_INDEXABLE !== "true" ? { "X-Robots-Tag": "noindex" } : {}),
    } });
  } catch { return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "60" } }); }
}
