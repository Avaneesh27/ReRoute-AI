import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { maskPii } from "@/lib/pii";
import { processCustomerMessage } from "@/lib/agent/orchestrator";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        shipment: {
          select: {
            awb: true,
            brand: true,
            reasonCode: true,
            status: true,
            city: true,
            codAmount: true,
            paymentMode: true,
            courierRemark: true,
            timeline: { orderBy: { createdAt: "desc" }, take: 20 },
          },
        },
        messages: { orderBy: { createdAt: "asc" } },
        humanAssignments: { orderBy: { assignedAt: "desc" } },
        agentExecutions: { orderBy: { createdAt: "desc" }, take: 10 },
      },
    });
    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }
    return NextResponse.json({ conversation });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load conversation", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("customer_message"), text: z.string().min(1).max(2000) }),
  z.object({ type: z.literal("operator_message"), text: z.string().min(1).max(2000), operatorName: z.string().min(1).max(100) }),
  z.object({ type: z.literal("takeover"), operatorName: z.string().min(1).max(100), reason: z.string().max(300).optional() }),
  z.object({ type: z.literal("resume_ai"), operatorName: z.string().min(1).max(100) }),
]);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const conv = await prisma.conversation.findUnique({ where: { id } });
    if (!conv) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const data = parsed.data;
    if (data.type === "customer_message") {
      const result = await processCustomerMessage(id, data.text);
      return NextResponse.json(result);
    }

    if (data.type === "operator_message") {
      if (conv.optedOut) {
        return NextResponse.json({ error: "Customer has opted out (STOP). Cannot send outbound message." }, { status: 422 });
      }
      await prisma.$transaction([
        prisma.message.create({
          data: {
            conversationId: id,
            sender: "operator",
            textMasked: maskPii(data.text),
            language: conv.language,
            deliveryStatus: "sent",
          },
        }),
        prisma.shipmentTimeline.create({
          data: {
            shipmentId: conv.shipmentId,
            eventType: "operator_reply_sent",
            actor: data.operatorName,
            metadata: { conversationId: id },
          },
        }),
      ]);
      return NextResponse.json({ ok: true });
    }

    if (data.type === "takeover") {
      await prisma.$transaction([
        prisma.conversation.update({
          where: { id },
          data: { humanTakeover: true, state: "human_takeover" },
        }),
        prisma.humanAssignment.create({
          data: {
            conversationId: id,
            operatorName: data.operatorName,
            status: "assigned",
            reason: data.reason ?? "Manual operator takeover",
          },
        }),
        prisma.shipmentTimeline.create({
          data: {
            shipmentId: conv.shipmentId,
            eventType: "human_takeover",
            actor: data.operatorName,
            metadata: { conversationId: id },
          },
        }),
      ]);
      return NextResponse.json({ ok: true, humanTakeover: true });
    }

    // resume_ai
    await prisma.$transaction([
      prisma.conversation.update({
        where: { id },
        data: { humanTakeover: false, state: "awaiting_customer" },
      }),
      prisma.humanAssignment.updateMany({
        where: { conversationId: id, status: "assigned" },
        data: { status: "resolved", resolvedAt: new Date() },
      }),
      prisma.shipmentTimeline.create({
        data: {
          shipmentId: conv.shipmentId,
          eventType: "ai_resumed",
          actor: data.operatorName,
          metadata: { conversationId: id },
        },
      }),
    ]);
    return NextResponse.json({ ok: true, humanTakeover: false });
  } catch (error) {
    return NextResponse.json(
      { error: "Action failed", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
