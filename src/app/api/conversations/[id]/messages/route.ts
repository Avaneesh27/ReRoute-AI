import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { maskPii } from "@/lib/pii";
import { processCustomerMessage } from "@/lib/agent/orchestrator";
import { RecoveryService } from "@/services/recovery.service";
import { addDaysIst } from "@/lib/agent/validators";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        shipment: {
          select: {
            id: true,
            awb: true,
            brand: true,
            reasonCode: true,
            status: true,
            recoveryStatus: true,
            isDemo: true,
            city: true,
            state: true,
            customerNameMasked: true,
            phoneMasked: true,
            codAmount: true,
            paymentMode: true,
            courierRemark: true,
            timeline: { orderBy: { createdAt: "desc" }, take: 25 },
            actions: { orderBy: { createdAt: "desc" }, take: 10 },
          },
        },
        messages: { orderBy: { createdAt: "asc" } },
        humanAssignments: { orderBy: { assignedAt: "desc" } },
        agentExecutions: { orderBy: { createdAt: "desc" }, take: 10 },
      },
    });
    if (!conversation || (auth.user.isDemo && !conversation.isDemo)) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }
    if (conversation.unreadCount > 0) {
      await prisma.conversation.update({ where: { id }, data: { unreadCount: 0 } }).catch(() => null);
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
  z.object({ type: z.literal("internal_note"), text: z.string().min(1).max(2000), operatorName: z.string().min(1).max(100) }),
  z.object({ type: z.literal("takeover"), operatorName: z.string().min(1).max(100), reason: z.string().max(300).optional() }),
  z.object({ type: z.literal("assign"), operatorName: z.string().min(1).max(100), reason: z.string().max(300).optional() }),
  z.object({ type: z.literal("resume_ai"), operatorName: z.string().min(1).max(100) }),
  z.object({ type: z.literal("resolve"), operatorName: z.string().min(1).max(100), notes: z.string().max(500).optional() }),
  z.object({ type: z.literal("close"), operatorName: z.string().min(1).max(100) }),
  z.object({
    type: z.literal("trigger_action"),
    actionType: z.enum(["reattempt", "prepaid", "rto"]),
    operatorName: z.string().min(1).max(100),
    slot: z.enum(["morning", "afternoon", "evening"]).optional(),
  }),
]);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const conv = await prisma.conversation.findUnique({
      where: { id },
      include: { shipment: true },
    });
    if (!conv || (auth.user.isDemo && !conv.isDemo)) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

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
        prisma.conversation.update({
          where: { id },
          data: { lastMessageAt: new Date() },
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

    if (data.type === "internal_note") {
      await prisma.$transaction([
        prisma.message.create({
          data: {
            conversationId: id,
            sender: "operator",
            textMasked: maskPii(data.text),
            language: conv.language,
            deliveryStatus: "sent",
            isInternalNote: true,
          },
        }),
        prisma.shipmentTimeline.create({
          data: {
            shipmentId: conv.shipmentId,
            eventType: "internal_note_added",
            actor: data.operatorName,
            metadata: { conversationId: id },
          },
        }),
      ]);
      return NextResponse.json({ ok: true });
    }

    if (data.type === "takeover" || data.type === "assign") {
      await prisma.$transaction([
        prisma.conversation.update({
          where: { id },
          data: { humanTakeover: true, state: "human_takeover" },
        }),
        prisma.humanAssignment.updateMany({
          where: { conversationId: id, status: "assigned" },
          data: { status: "reassigned" },
        }),
        prisma.humanAssignment.create({
          data: {
            conversationId: id,
            operatorName: data.operatorName,
            status: "assigned",
            reason: data.reason ?? (data.type === "takeover" ? "Manual operator takeover" : "Reassigned to operator"),
          },
        }),
        prisma.shipmentTimeline.create({
          data: {
            shipmentId: conv.shipmentId,
            eventType: data.type === "takeover" ? "human_takeover" : "operator_assigned",
            actor: data.operatorName,
            metadata: { conversationId: id },
          },
        }),
      ]);
      return NextResponse.json({ ok: true, humanTakeover: true });
    }

    if (data.type === "resolve" || data.type === "close") {
      const nextState = data.type === "resolve" ? "resolved" : "closed_politely";
      await prisma.$transaction([
        prisma.conversation.update({
          where: { id },
          data: { status: "closed", state: nextState, resolvedAt: new Date() },
        }),
        prisma.humanAssignment.updateMany({
          where: { conversationId: id, status: "assigned" },
          data: { status: "resolved", resolvedAt: new Date(), notes: data.type === "resolve" ? data.notes ?? null : null },
        }),
        prisma.shipmentTimeline.create({
          data: {
            shipmentId: conv.shipmentId,
            eventType: data.type === "resolve" ? "conversation_resolved" : "conversation_closed",
            actor: data.operatorName,
            metadata: { conversationId: id },
          },
        }),
      ]);
      return NextResponse.json({ ok: true });
    }

    if (data.type === "trigger_action") {
      const recovery = new RecoveryService();
      if (data.actionType === "reattempt") {
        const date = addDaysIst(1);
        const slot = data.slot ?? "morning";
        if (conv.shipment.isDemo) {
          await prisma.$transaction([
            prisma.shipment.update({ where: { id: conv.shipmentId }, data: { status: "reattempt_scheduled", recoveryStatus: "rescheduled" } }),
            prisma.shipmentTimeline.create({ data: { shipmentId: conv.shipmentId, eventType: "reattempt_scheduled", actor: data.operatorName, metadata: { date, slot, demo: true } } }),
          ]);
        } else {
          await recovery.executeReattempt(conv.shipmentId, conv.shipment.awb, { date, slot }, data.operatorName);
        }
      } else if (data.actionType === "prepaid") {
        if (conv.shipment.isDemo) {
          await prisma.$transaction([
            prisma.shipment.update({ where: { id: conv.shipmentId }, data: { status: "prepaid", paymentMode: "PREPAID", recoveryStatus: "prepaid_completed" } }),
            prisma.shipmentTimeline.create({ data: { shipmentId: conv.shipmentId, eventType: "switched_to_prepaid", actor: data.operatorName, metadata: { demo: true } } }),
          ]);
        } else {
          await recovery.executeSwitchPrepaid(conv.shipmentId, conv.shipment.awb, data.operatorName);
        }
      } else if (data.actionType === "rto") {
        if (conv.shipment.isDemo) {
          await prisma.$transaction([
            prisma.shipment.update({ where: { id: conv.shipmentId }, data: { status: "rto_confirmed", recoveryStatus: "rto_confirmed" } }),
            prisma.shipmentTimeline.create({ data: { shipmentId: conv.shipmentId, eventType: "rto_confirmed", actor: data.operatorName, metadata: { demo: true } } }),
          ]);
        } else {
          await recovery.executeConfirmRto(conv.shipmentId, conv.shipment.awb, "Operator confirmed RTO", data.operatorName);
        }
      }
      return NextResponse.json({ ok: true });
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
