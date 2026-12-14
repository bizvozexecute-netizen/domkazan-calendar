import { housePageResponse } from "@/lib/house-page-response";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  return housePageResponse((await params).slug);
}
