import { escapeHtml, housePagesEnabled, publicSiteOrigin } from "@/lib/house-pages";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!housePagesEnabled()) return new Response("Not found", { status: 404 });
  const origin = escapeHtml(publicSiteOrigin());
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${origin}/sitemap-tilda.xml</loc></sitemap><sitemap><loc>${origin}/dom/sitemap.xml</loc></sitemap></sitemapindex>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" },
  });
}
