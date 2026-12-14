import { housePageResponse } from "@/lib/house-page-response";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET() { return housePageResponse(); }
