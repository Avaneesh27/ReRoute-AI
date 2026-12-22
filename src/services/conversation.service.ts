import { prisma } from "@/lib/prisma";
import { encryptPii } from "@/lib/pii";
import { TmsClient } from "@/lib/tms/client";
import type { TmsNdr } from "@/lib/tms/types";
import { upsertNdrEvent } from "./ingestion.service";
import { processCustomerMessage, startConversationForShipment } from "@/lib/agent/orchestrator";

export async function startEvalConversation(awb: string, tmsApiKey: string) {
  const tms = new TmsClient(process.env.TMS_BASE_URL, tmsApiKey);
  const page = await tms.getNdrByAwb(awb);
  const rows = (page.data ?? page.items ?? page.ndrs ?? []) as TmsNdr[];
  const matched = rows.find((r) => r.awb === awb) ?? rows[0];

  if (!matched) {
    throw new Error(`No NDR found in TMS for AWB ${awb}`);
  }

  const { shipmentId } = await upsertNdrEvent(matched);
  const encryptedKey = encryptPii(tmsApiKey);
  const { conversation, messages } = await startConversationForShipment(shipmentId, encryptedKey);

  return {
    conversation_id: conversation.id,
    messages,
  };
}

export async function handleCustomerConversationTurn(conversationId: string, text: string) {
  const result = await processCustomerMessage(conversationId, text);
  return {
    messages: result.messages,
  };
}

export async function sendSingleReminder(conversationId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: { shipment: true },
  });
  if (!conversation || conversation.optedOut || conversation.humanTakeover || conversation.status === "closed") {
    return null;
  }
  if (conversation.reminderSent) {
    // One reminder rule: after 1 reminder with no reply, hand over to ops
    await prisma.$transaction([
      prisma.conversation.update({
        where: { id: conversationId },
        data: { humanTakeover: true, state: "human_takeover" },
      }),
      prisma.humanAssignment.create({
        data: {
          conversationId,
          operatorName: "NDR Desk Queue",
          status: "assigned",
          reason: "No response after single reminder",
        },
      }),
      prisma.shipmentTimeline.create({
        data: {
          shipmentId: conversation.shipmentId,
          eventType: "human_takeover",
          actor: "reminder_worker",
          metadata: { reason: "no_reply_after_reminder" },
        },
      }),
    ]);
    return { escalated: true };
  }

  const { renderTemplate } = await import("@/lib/agent/messages");
  const lang = (conversation.language as "en" | "hi" | "hinglish" | "ta") || "en";
  const text = renderTemplate(lang, "reminder", {
    brand: conversation.shipment.brand,
    awb: conversation.shipment.awb,
  });

  await prisma.$transaction([
    prisma.message.create({
      data: {
        conversationId,
        sender: "ai",
        textMasked: text,
        language: lang,
        deliveryStatus: "sent",
      },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { reminderSent: true },
    }),
  ]);

  return { escalated: false, reminderText: text };
}
