import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { startConversationForShipment } from "@/lib/agent/orchestrator";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const sp = new URL(request.url).searchParams;
  const filter = sp.get("filter") ?? "all";

  const where: Record<string, unknown> = {};
  if (auth.user.isDemo) where.isDemo = true;
  if (filter === "escalated") where.humanTakeover = true;
  if (filter === "open") where.status = "open";
  if (filter === "opted_out") where.optedOut = true;
  if (filter === "whatsapp") where.channel = "whatsapp";

  try {
    const conversations = await prisma.conversation.findMany({
      where,
      orderBy: { lastMessageAt: "desc" },
      take: 100,
      include: {
        shipment: {
          select: {
            awb: true,
            brand: true,
            reasonCode: true,
            status: true,
            city: true,
            codAmount: true,
            customerNameMasked: true,
            phoneMasked: true,
            isDemo: true,
          },
        },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
        humanAssignments: { where: { status: "assigned" }, take: 1 },
      },
    });
    return NextResponse.json({ items: conversations });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to list conversations", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

const createSchema = z.object({ awb: z.string().min(3) });

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const shipment = await prisma.shipment.findUnique({ where: { awb: parsed.data.awb } });
    if (!shipment || (auth.user.isDemo && !shipment.isDemo)) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }
    const { conversation, messages } = await startConversationForShipment(shipment.id);
    return NextResponse.json({ conversationId: conversation.id, messages });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to start conversation", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
