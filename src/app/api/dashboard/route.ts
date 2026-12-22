import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const demoMode = new URL(request.url).searchParams.get("demo") === "true";

  try {
    const [
      totalNdrs,
      pendingConversations,
      contactedCount,
      rescuedCount,
      rtoConfirmed,
      reattemptScheduled,
      shipmentsByReason,
      convsByLang,
      recentShipments,
      resolvedConvs,
      agentCosts,
      latestIngestion,
      allRunsAgg,
    ] = await Promise.all([
      prisma.shipment.count(),
      prisma.conversation.count({ where: { status: "open" } }),
      prisma.conversation.count(),
      prisma.shipment.count({ where: { status: { in: ["reattempt_scheduled", "address_updated", "prepaid"] } } }),
      prisma.shipment.count({ where: { status: "rto_confirmed" } }),
      prisma.shipment.count({ where: { status: "reattempt_scheduled" } }),
      prisma.shipment.groupBy({ by: ["reasonCode"], _count: { _all: true } }),
      prisma.conversation.groupBy({ by: ["language"], _count: { _all: true } }),
      prisma.shipment.findMany({
        orderBy: { updatedAt: "desc" },
        take: 10,
        select: { awb: true, brand: true, reasonCode: true, status: true, preferredLang: true, updatedAt: true },
      }),
      prisma.conversation.findMany({
        where: { resolvedAt: { not: null } },
        select: { createdAt: true, resolvedAt: true },
        take: 500,
      }),
      prisma.agentExecution.aggregate({ _sum: { estimatedCostInr: true } }),
      prisma.ingestionRun.findFirst({ orderBy: { startedAt: "desc" } }),
      prisma.ingestionRun.aggregate({
        _sum: { totalRetrieved: true, newEvents: true, duplicateEvents: true, failedEvents: true },
      }),
    ]);

    const resolutionMinutes = resolvedConvs
      .map((c) => (c.resolvedAt!.getTime() - c.createdAt.getTime()) / 60000)
      .sort((a, b) => a - b);
    const medianResolutionMinutes = resolutionMinutes.length
      ? Math.round(resolutionMinutes[Math.floor(resolutionMinutes.length / 2)])
      : 0;

    const totalAiCost = agentCosts._sum.estimatedCostInr ?? 0;
    const rescuePct = totalNdrs > 0 ? Number(((rescuedCount / totalNdrs) * 100).toFixed(1)) : 0;
    const reattemptActionedPct =
      reattemptScheduled + rtoConfirmed > 0
        ? Number(((reattemptScheduled / (reattemptScheduled + rtoConfirmed)) * 100).toFixed(1))
        : 0;
    const estimatedRtoSavingsInr = rescuedCount * 175;
    const costPerRescuedInr = rescuedCount > 0 ? Number((totalAiCost / rescuedCount).toFixed(2)) : 0;

    return NextResponse.json({
      demoMode: false,
      kpis: {
        totalNdrs,
        pendingConversations,
        contactedCount,
        rescuedCount,
        rtoConfirmed,
        rescuePct,
        reattemptActionedPct,
        medianResolutionMinutes,
        estimatedRtoSavingsInr,
        costPerRescuedInr,
      },
      reasonDistribution: shipmentsByReason.map((r) => ({
        reason: r.reasonCode,
        count: r._count._all,
      })),
      languageDistribution: convsByLang.map((l) => ({
        language: l.language,
        count: l._count._all,
      })),
      recentActivity: recentShipments,
      ingestion: {
        lastSyncAt: latestIngestion?.completedAt ?? latestIngestion?.startedAt ?? null,
        lastStatus: latestIngestion?.status ?? "never_run",
        totalRetrieved: allRunsAgg._sum.totalRetrieved ?? 0,
        newEvents: allRunsAgg._sum.newEvents ?? 0,
        duplicateEvents: allRunsAgg._sum.duplicateEvents ?? 0,
        failedEvents: allRunsAgg._sum.failedEvents ?? 0,
        backlog: await prisma.shipment.count({ where: { status: "ndr_open" } }),
      },
    });
  } catch (error) {
    if (demoMode) {
      return NextResponse.json({
        demoMode: true,
        kpis: {
          totalNdrs: 248,
          pendingConversations: 34,
          contactedCount: 214,
          rescuedCount: 152,
          rtoConfirmed: 28,
          rescuePct: 61.3,
          reattemptActionedPct: 84.4,
          medianResolutionMinutes: 18,
          estimatedRtoSavingsInr: 26600,
          costPerRescuedInr: 1.45,
        },
        reasonDistribution: [
          { reason: "CUSTOMER_NOT_REACHABLE", count: 96 },
          { reason: "ADDRESS_ISSUE", count: 58 },
          { reason: "FUTURE_DELIVERY_REQUESTED", count: 42 },
          { reason: "COD_NOT_READY", count: 31 },
          { reason: "CUSTOMER_REFUSED", count: 21 },
        ],
        languageDistribution: [
          { language: "en", count: 78 },
          { language: "hinglish", count: 69 },
          { language: "hi", count: 41 },
          { language: "ta", count: 26 },
        ],
        recentActivity: [],
        ingestion: {
          lastSyncAt: null,
          lastStatus: "demo_mode",
          totalRetrieved: 0,
          newEvents: 0,
          duplicateEvents: 0,
          failedEvents: 0,
          backlog: 0,
        },
      });
    }
    return NextResponse.json(
      { error: "Database unavailable", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 503 }
    );
  }
}
