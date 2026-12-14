import { legacyHouseResponse } from "@/lib/legacy-house-response";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ product: string }> }) {
  return legacyHouseResponse(request, (await params).product);
}
