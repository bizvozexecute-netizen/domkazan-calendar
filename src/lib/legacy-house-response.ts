import { housePagesEnabled, legacyHouseUid, preservedSearch, publicSiteOrigin, readHouseCatalog } from "./house-pages";

export async function legacyHouseResponse(request: Request, value: string) {
  if (!housePagesEnabled()) return new Response("Not found", { status: 404 });
  const uid = legacyHouseUid(value);
  if (!uid) return new Response("Not found", { status: 404 });
  try {
    const product = (await readHouseCatalog()).find(product => product.productUid === uid);
    if (!product) return new Response("Not found", { status: 404 });
    return new Response(null, { status: 301, headers: {
      Location: publicSiteOrigin() + product.pagePath + preservedSearch(new URL(request.url).searchParams),
      "Cache-Control": "no-store",
    } });
  } catch { return new Response("Temporarily unavailable", { status: 503, headers: { "Retry-After": "60" } }); }
}
