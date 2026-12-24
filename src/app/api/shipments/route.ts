import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { decryptPii, maskPhone } from "@/lib/pii";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const sp = new URL(request.url).searchParams;
  const q = sp.get("q")?.trim();
  const reason = sp.get("reason")?.trim();
  const status = sp.get("status")?.trim();
  const recoveryStatus = sp.get("recoveryStatus")?.trim();
  const brand = sp.get("brand")?.trim();
  const lang = sp.get("lang")?.trim();
  const source = auth.user.isDemo ? "demo" : (sp.get("source")?.trim() ?? "all");
  const sortBy = sp.get("sortBy") ?? "updatedAt";
  const sortOrder = sp.get("sortOrder") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const perPage = Math.min(50, Math.max(1, Number(sp.get("perPage") ?? 20)));

  const where: Record<string, unknown> = {};
  if (reason && reason !== "all") where.reasonCode = reason;
  if (status && status !== "all") where.status = status;
  if (recoveryStatus && recoveryStatus !== "all") where.recoveryStatus = recoveryStatus;
  if (brand && brand !== "all") where.brand = brand;
  if (lang && lang !== "all") where.preferredLang = lang;
  if (source === "demo") where.isDemo = true;
  if (source === "real") where.isDemo = false;

  if (q) {
    where.OR = [
      { awb: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
      { state: { contains: q, mode: "insensitive" } },
      { customerNameMasked: { contains: q, mode: "insensitive" } },
    ];
  }

  const allowedSorts = new Set(["updatedAt", "createdAt", "awb", "brand", "status", "codAmount"]);
  const orderField = allowedSorts.has(sortBy) ? sortBy : "updatedAt";

  try {
    const [total, rows] = await Promise.all([
      prisma.shipment.count({ where }),
      prisma.shipment.findMany({
        where,
        orderBy: { [orderField]: sortOrder },
        skip: (page - 1) * perPage,
        take: perPage,
        include: {
          conversations: {
            where: auth.user.isDemo ? { isDemo: true } : undefined,
            orderBy: { updatedAt: "desc" },
            take: 1,
            include: {
              humanAssignments: { where: { status: "assigned" }, take: 1 },
            },
          },
        },
      }),
    ]);

    const items = rows.map((s) => {
      let customerName = s.customerNameMasked ?? "Customer";
      let maskedPhone = s.phoneMasked ?? "******";
      if (!s.customerNameMasked || !s.phoneMasked) {
        try {
          const decName = decryptPii(s.customerNameEncrypted);
          if (decName) customerName = `${decName.slice(0, 2)}***`;
          const decPhone = decryptPii(s.phoneEncrypted);
          if (decPhone) maskedPhone = maskPhone(decPhone);
        } catch {
          // ignore if key missing
        }
      }
      const latestConv = s.conversations[0];
      return {
        id: s.id,
        awb: s.awb,
        brand: s.brand,
        customerName,
        maskedPhone,
        city: s.city,
        state: s.state,
        reasonCode: s.reasonCode,
        status: s.status,
        recoveryStatus: s.recoveryStatus,
        isDemo: s.isDemo,
        preferredLang: latestConv?.language ?? s.preferredLang ?? "en",
        conversationId: latestConv?.id ?? null,
        conversationStatus: latestConv?.state ?? "not_started",
        assignedOperator: latestConv?.humanAssignments[0]?.operatorName ?? null,
        codAmount: s.codAmount ? Number(s.codAmount) : null,
        updatedAt: s.updatedAt,
      };
    });

    return NextResponse.json({
      items,
      total,
      page,
      perPage,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load shipments", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
