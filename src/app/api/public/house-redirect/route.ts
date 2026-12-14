import { legacyHouseResponse } from "@/lib/legacy-house-response";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  return legacyHouseResponse(request, new URL(request.url).searchParams.get("house") || "");
}
