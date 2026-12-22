import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptPii, maskPhone } from "@/lib/pii";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const sp = new URL(request.url).searchParams;
  const q = sp.get("q")?.trim();
  const reason = sp.get("reason")?.trim();
  const status = sp.get("status")?.trim();
  const brand = sp.get("brand")?.trim();
  const lang = sp.get("lang")?.trim();
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const perPage = Math.min(50, Math.max(1, Number(sp.get("perPage") ?? 20)));

  const where: Record<string, unknown> = {};
  if (reason && reason !== "all") where.reasonCode = reason;
  if (status && status !== "all") where.status = status;
  if (brand && brand !== "all") where.brand = brand;
  if (lang && lang !== "all") where.preferredLang = lang;
  if (q) {
    where.OR = [
      { awb: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }

  try {
    const [total, rows] = await Promise.all([
      prisma.shipment.count({ where }),
      prisma.shipment.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
        include: {
          conversations: {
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
      let customerName = "Customer";
      let maskedPhone = "******";
      try {
        const decName = decryptPii(s.customerNameEncrypted);
        if (decName) customerName = `${decName.slice(0, 2)}***`;
        const decPhone = decryptPii(s.phoneEncrypted);
        if (decPhone) maskedPhone = maskPhone(decPhone);
      } catch {
        // Key may not be configured in local preview
      }
      const latestConv = s.conversations[0];
      return {
        id: s.id,
        awb: s.awb,
        brand: s.brand,
        customerName,
        maskedPhone,
        city: s.city,
        reasonCode: s.reasonCode,
        status: s.status,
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
