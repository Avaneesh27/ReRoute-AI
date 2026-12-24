import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { decryptPii, maskPhone } from "@/lib/pii";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ awb: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { awb } = await context.params;
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { awb },
      include: {
        ndrEvents: { orderBy: { createdAt: "desc" } },
        timeline: { orderBy: { createdAt: "desc" } },
        actions: { orderBy: { createdAt: "desc" } },
        conversations: {
          orderBy: { createdAt: "desc" },
          include: {
            messages: { orderBy: { createdAt: "asc" } },
            humanAssignments: { orderBy: { assignedAt: "desc" } },
          },
        },
      },
    });

    if (!shipment || (auth.user.isDemo && !shipment.isDemo)) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }

    let maskedPhone = "******";
    let maskedAddress = shipment.city ?? "Masked";
    let customerName = "Customer";
    try {
      const decPhone = decryptPii(shipment.phoneEncrypted);
      if (decPhone) maskedPhone = maskPhone(decPhone);
      const decName = decryptPii(shipment.customerNameEncrypted);
      if (decName) customerName = `${decName.slice(0, 2)}***`;
      const decAddr = decryptPii(shipment.addressLine1Encrypted);
      if (decAddr) maskedAddress = `${decAddr.slice(0, 8)}***, ${shipment.city ?? ""}`;
    } catch {
      // ignore if encryption key not set
    }

    return NextResponse.json({
      awb: shipment.awb,
      brand: shipment.brand,
      reasonCode: shipment.reasonCode,
      courierRemark: shipment.courierRemark,
      attemptNo: shipment.attemptNo,
      attemptedAt: shipment.attemptedAt,
      paymentMode: shipment.paymentMode,
      codAmount: shipment.codAmount ? Number(shipment.codAmount) : null,
      status: shipment.status,
      city: shipment.city,
      preferredLang: shipment.preferredLang,
      customerName,
      maskedPhone,
      maskedAddress,
      timeline: shipment.timeline,
      actions: shipment.actions,
      conversations: shipment.conversations,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load shipment", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
