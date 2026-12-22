import { NextRequest, NextResponse } from "next/server";
import { runNdrIngestion } from "@/services/ingestion.service";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorized(request: NextRequest) {
  const secret = process.env.INTERNAL_API_SECRET;
  return Boolean(secret && request.headers.get("authorization") === `Bearer ${secret}`);
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const startPage = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const maxPages = Math.min(10, Math.max(1, Number(url.searchParams.get("max_pages") ?? 5)));

  try {
    const summary = await runNdrIngestion({ startPage, maxPages });
    return NextResponse.json(summary);
  } catch (error) {
    console.error("NDR sync failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json(
      { error: "NDR sync failed", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 502 }
    );
  }
}
