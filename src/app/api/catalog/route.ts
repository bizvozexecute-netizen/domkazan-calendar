import { NextRequest, NextResponse } from "next/server";
import { loadCatalog } from "../../../../ops/tilda-test-gateway/lib/catalog.js";
import { housePagePath, housePagesEnabled, type CatalogProduct } from "@/lib/house-pages";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const origin = request.headers.get("origin");
  const headers = { "Cache-Control": "no-store", "Vary": "Origin",
    ...(origin && origin === process.env.TILDA_ORIGIN ? { "Access-Control-Allow-Origin": origin } : {}) };
  try {
    const data = await loadCatalog();
    return NextResponse.json(housePagesEnabled() && process.env.HOUSE_PAGE_LINKS_ENABLED === "true" ? {
      products: data.products.map((product: CatalogProduct) => ({ ...product, pagePath: housePagePath(product) })),
    } : data, { headers });
  }
  catch { return NextResponse.json({ error: "Не удалось загрузить каталог Tilda." }, { status: 503, headers }); }
}
