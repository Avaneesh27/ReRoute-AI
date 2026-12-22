import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runNdrIngestion } from "@/services/ingestion.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  try {
    const [latest, runs, config] = await Promise.all([
      prisma.ingestionRun.findFirst({ orderBy: { startedAt: "desc" } }),
      prisma.ingestionRun.findMany({ orderBy: { startedAt: "desc" }, take: 10 }),
      prisma.integrationConfig.findUnique({ where: { provider: "tms" } }),
    ]);
    return NextResponse.json({
      latest,
      runs,
      autoSyncEnabled: config?.autoSyncEnabled ?? false,
      autoSyncIntervalMins: config?.autoSyncIntervalMins ?? 15,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load TMS sync state", detail: error instanceof Error ? error.message : "Unknown" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const maxPages = Math.min(5, Math.max(1, Number(body?.maxPages ?? 2)));

  try {
    const summary = await runNdrIngestion({ startPage: 1, maxPages });
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    return NextResponse.json(
      { error: "TMS sync failed", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 502 }
    );
  }
}
