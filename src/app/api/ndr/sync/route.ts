import { NextRequest, NextResponse } from "next/server";
import { isInternalAuthorized, safeApiError } from "@/lib/security";
import { runNdrIngestion } from "@/services/ingestion.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!isInternalAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const startPage = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const maxPages = Math.min(10, Math.max(1, Number(url.searchParams.get("max_pages") ?? 5)));

  try {
    const summary = await runNdrIngestion({ startPage, maxPages });
    return NextResponse.json(summary);
  } catch (error) {
    return safeApiError("ndr_sync", error, "NDR sync failed.", 502);
  }
}
