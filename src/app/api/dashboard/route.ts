import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const sp = new URL(request.url).searchParams;
  const days = Math.min(90, Math.max(1, Number(sp.get("days") ?? 30)));
  const brand = sp.get("brand")?.trim();
  const city = sp.get("city")?.trim();
  const reason = sp.get("reason")?.trim();
  const status = sp.get("status")?.trim();
  const lang = sp.get("lang")?.trim();
  const source = auth.user.isDemo ? "demo" : (sp.get("source")?.trim() ?? "all");

  const since = new Date(Date.now() - days * 86_400_000);
  const shipmentWhere: Record<string, unknown> = {
    createdAt: { gte: since },
  };
  if (brand && brand !== "all") shipmentWhere.brand = brand;
  if (city && city !== "all") shipmentWhere.city = city;
  if (reason && reason !== "all") shipmentWhere.reasonCode = reason;
  if (status && status !== "all") shipmentWhere.status = status;
  if (lang && lang !== "all") shipmentWhere.preferredLang = lang;
  if (source === "demo") shipmentWhere.isDemo = true;
  if (source === "real") shipmentWhere.isDemo = false;

  const isDemoUser = auth.user.isDemo;
  const scopeWhere: Record<string, unknown> = isDemoUser ? { isDemo: true } : {};

  try {
    const [
      shipments,
      distinctBrands,
      distinctCities,
      latestIngestion,
      allRunsAgg,
      demoCount,
      realCount,
    ] = await Promise.all([
      prisma.shipment.findMany({
        where: shipmentWhere,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          awb: true,
          brand: true,
          city: true,
          reasonCode: true,
          status: true,
          preferredLang: true,
          isDemo: true,
          createdAt: true,
          updatedAt: true,
          conversations: {
            where: isDemoUser ? { isDemo: true } : undefined,
            select: {
              id: true,
              status: true,
              language: true,
              createdAt: true,
              resolvedAt: true,
              agentExecutions: { select: { estimatedCostInr: true } },
            },
          },
        },
      }),
      prisma.shipment.findMany({ where: scopeWhere, distinct: ["brand"], select: { brand: true }, orderBy: { brand: "asc" } }),
      prisma.shipment.findMany({
        where: { ...scopeWhere, city: { not: null } },
        distinct: ["city"],
        select: { city: true },
        orderBy: { city: "asc" },
      }),
      isDemoUser ? Promise.resolve(null) : prisma.ingestionRun.findFirst({ orderBy: { startedAt: "desc" } }),
      isDemoUser
        ? Promise.resolve({ _sum: { totalRetrieved: 0, newEvents: 0, duplicateEvents: 0, failedEvents: 0 } })
        : prisma.ingestionRun.aggregate({
            _sum: { totalRetrieved: true, newEvents: true, duplicateEvents: true, failedEvents: true },
          }),
      prisma.shipment.count({ where: { isDemo: true } }),
      isDemoUser ? Promise.resolve(0) : prisma.shipment.count({ where: { isDemo: false } }),
    ]);

    const totalNdrs = shipments.length;
    const rescuedStatuses = new Set(["reattempt_scheduled", "address_updated", "prepaid"]);
    const rescuedCount = shipments.filter((s) => rescuedStatuses.has(s.status)).length;
    const rtoConfirmed = shipments.filter((s) => s.status === "rto_confirmed").length;
    const reattemptScheduled = shipments.filter((s) => s.status === "reattempt_scheduled").length;

    const allConvs = shipments.flatMap((s) => s.conversations);
    const pendingConversations = allConvs.filter((c) => c.status === "open").length;
    const contactedCount = shipments.filter((s) => s.conversations.length > 0).length;

    const resolutionMinutes = allConvs
      .filter((c) => c.resolvedAt)
      .map((c) => Math.max(1, (c.resolvedAt!.getTime() - c.createdAt.getTime()) / 60_000))
      .sort((a, b) => a - b);
    const medianResolutionMinutes = resolutionMinutes.length
      ? Math.round(resolutionMinutes[Math.floor(resolutionMinutes.length / 2)])
      : 0;

    const totalAiCost = allConvs
      .flatMap((c) => c.agentExecutions)
      .reduce((sum, ex) => sum + (ex.estimatedCostInr ?? 0), 0);

    const rescuePct = totalNdrs > 0 ? Number(((rescuedCount / totalNdrs) * 100).toFixed(1)) : 0;
    const reattemptActionedPct =
      reattemptScheduled + rtoConfirmed > 0
        ? Number(((reattemptScheduled / (reattemptScheduled + rtoConfirmed)) * 100).toFixed(1))
        : 0;
    const estimatedRtoSavingsInr = rescuedCount * 175;
    const costPerRescuedInr = rescuedCount > 0 ? Number((totalAiCost / rescuedCount).toFixed(2)) : 0;

    // Distributions
    const reasonMap = new Map<string, number>();
    const langMap = new Map<string, number>();
    const dailyMap = new Map<string, { date: string; total: number; rescued: number; rto: number }>();
    const brandMap = new Map<string, { brand: string; rescued: number; rto: number; open: number }>();

    for (const s of shipments) {
      reasonMap.set(s.reasonCode, (reasonMap.get(s.reasonCode) ?? 0) + 1);
      const l = s.preferredLang ?? "en";
      langMap.set(l, (langMap.get(l) ?? 0) + 1);

      const dayKey = s.createdAt.toISOString().slice(0, 10);
      const dayEntry = dailyMap.get(dayKey) ?? { date: dayKey, total: 0, rescued: 0, rto: 0 };
      dayEntry.total += 1;
      if (rescuedStatuses.has(s.status)) dayEntry.rescued += 1;
      if (s.status === "rto_confirmed") dayEntry.rto += 1;
      dailyMap.set(dayKey, dayEntry);

      const bEntry = brandMap.get(s.brand) ?? { brand: s.brand, rescued: 0, rto: 0, open: 0 };
      if (rescuedStatuses.has(s.status)) bEntry.rescued += 1;
      else if (s.status === "rto_confirmed") bEntry.rto += 1;
      else bEntry.open += 1;
      brandMap.set(s.brand, bEntry);
    }

    const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json({
      counts: { demoShipments: demoCount, realShipments: realCount },
      filterOptions: {
        brands: distinctBrands.map((b) => b.brand),
        cities: distinctCities.map((c) => c.city!).filter(Boolean),
      },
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
      reasonDistribution: Array.from(reasonMap.entries()).map(([reason, count]) => ({ reason, count })),
      languageDistribution: Array.from(langMap.entries()).map(([language, count]) => ({ language, count })),
      dailyNdrVolume: dailySeries,
      recoveryVsRto: [
        { name: "Rescued", value: rescuedCount },
        { name: "RTO Confirmed", value: rtoConfirmed },
        { name: "Open / In Progress", value: Math.max(0, totalNdrs - rescuedCount - rtoConfirmed) },
      ],
      brandOutcomes: Array.from(brandMap.values()),
      recentActivity: shipments.slice(0, 10).map((s) => ({
        awb: s.awb,
        brand: s.brand,
        city: s.city,
        reasonCode: s.reasonCode,
        status: s.status,
        isDemo: s.isDemo,
        preferredLang: s.preferredLang,
        updatedAt: s.updatedAt,
      })),
      ingestion: {
        lastSyncAt: isDemoUser ? null : (latestIngestion?.completedAt ?? latestIngestion?.startedAt ?? null),
        lastStatus: isDemoUser ? "demo_isolated" : (latestIngestion?.status ?? "never_run"),
        totalRetrieved: allRunsAgg._sum.totalRetrieved ?? 0,
        newEvents: allRunsAgg._sum.newEvents ?? 0,
        duplicateEvents: allRunsAgg._sum.duplicateEvents ?? 0,
        failedEvents: allRunsAgg._sum.failedEvents ?? 0,
        backlog: shipments.filter((s) => s.status === "ndr_open").length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load dashboard data", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
