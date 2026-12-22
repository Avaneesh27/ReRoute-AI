import { prisma } from "@/lib/prisma";
import { decryptPii, hashPhone, maskPii } from "@/lib/pii";
import { processCustomerMessage } from "@/lib/agent/orchestrator";
import { MetaWhatsAppProvider, parseMetaWebhookPayload } from "@/lib/whatsapp/meta-provider";

export async function getWhatsAppProvider(): Promise<{
  provider: MetaWhatsAppProvider;
  sandboxTestPhone: string | null;
  webhookVerified: boolean;
}> {
  const cfg = await prisma.integrationConfig
    .findUnique({ where: { provider: "whatsapp" } })
    .catch(() => null);

  let accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  let verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (cfg?.accessTokenEncrypted) {
    try {
      accessToken = decryptPii(cfg.accessTokenEncrypted) ?? accessToken;
    } catch {
      // ignore
    }
  }
  if (cfg?.verifyTokenEncrypted) {
    try {
      verifyToken = decryptPii(cfg.verifyTokenEncrypted) ?? verifyToken;
    } catch {
      // ignore
    }
  }

  const provider = new MetaWhatsAppProvider({
    accessToken,
    phoneNumberId: cfg?.phoneNumberId ?? process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
    businessAccountId: cfg?.businessAccountId ?? process.env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim(),
    verifyToken,
    appSecret: process.env.WHATSAPP_APP_SECRET?.trim(),
  });

  return {
    provider,
    sandboxTestPhone: cfg?.sandboxTestPhone ?? null,
    webhookVerified: cfg?.webhookVerified ?? false,
  };
}

export async function sendWhatsAppReplyForConversation(
  conversationId: string,
  text: string,
  options?: { templateName?: string; langCode?: string; params?: string[] }
) {
  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: { shipment: true },
  });
  if (!conv) throw new Error("Conversation not found");
  if (conv.optedOut || conv.shipment.status === "opted_out") {
    return { ok: false, error: "Customer opted out (STOP)", mode: "sandbox_blocked" as const };
  }

  const { provider, sandboxTestPhone } = await getWhatsAppProvider();
  if (!provider.isConfigured()) {
    return { ok: false, error: "WhatsApp Cloud API not configured", mode: "not_configured" as const };
  }

  // Never send real WhatsApp messages for demo shipments unless sandboxTestPhone is explicitly set
  let targetPhone = conv.shipment.phoneEncrypted ? decryptPii(conv.shipment.phoneEncrypted) : null;
  if (conv.isDemo || conv.shipment.isDemo) {
    if (!sandboxTestPhone) {
      return {
        ok: false,
        error: "Demo shipment blocked from real WhatsApp delivery (configure sandbox test phone to test).",
        mode: "sandbox_blocked" as const,
      };
    }
    targetPhone = sandboxTestPhone;
  }
  if (!targetPhone) {
    return { ok: false, error: "No customer phone available", mode: "not_configured" as const };
  }

  const sendResult = options?.templateName
    ? await provider.sendTemplate(targetPhone, options.templateName, options.langCode ?? "en", options.params ?? [])
    : await provider.sendText(targetPhone, text);

  await prisma.message.create({
    data: {
      conversationId: conv.id,
      sender: "ai",
      textMasked: maskPii(text),
      language: conv.language,
      deliveryStatus: sendResult.ok ? "sent" : "failed",
      channel: "whatsapp",
      externalMessageId: sendResult.externalMessageId ?? null,
      templateName: options?.templateName ?? null,
      errorReason: sendResult.error ?? null,
    },
  });

  await prisma.conversation.update({
    where: { id: conv.id },
    data: { lastMessageAt: new Date(), channel: "whatsapp" },
  });

  return sendResult;
}

export async function processMetaWebhookEvents(payload: unknown) {
  const { messages, statuses } = parseMetaWebhookPayload(payload);
  let processedMessages = 0;
  let duplicateEvents = 0;
  let processedStatuses = 0;

  for (const statusUpdate of statuses) {
    const dedupeKey = `wa_status:${statusUpdate.externalMessageId}:${statusUpdate.status}`;
    const existing = await prisma.whatsAppWebhookEvent.findUnique({ where: { dedupeKey } });
    if (existing) {
      duplicateEvents++;
      continue;
    }

    await prisma.whatsAppWebhookEvent.create({
      data: {
        dedupeKey,
        eventType: "status",
        externalId: statusUpdate.externalMessageId,
      },
    });

    await prisma.message.updateMany({
      where: { externalMessageId: statusUpdate.externalMessageId },
      data: {
        deliveryStatus: statusUpdate.status,
        errorReason: statusUpdate.errorReason ?? null,
      },
    });
    processedStatuses++;
  }

  const { provider } = await getWhatsAppProvider();

  for (const msg of messages) {
    const dedupeKey = `wa_msg:${msg.externalMessageId}`;
    const existing = await prisma.whatsAppWebhookEvent.findUnique({ where: { dedupeKey } });
    if (existing) {
      duplicateEvents++;
      continue;
    }

    await prisma.whatsAppWebhookEvent.create({
      data: {
        dedupeKey,
        eventType: "message",
        externalId: msg.externalMessageId,
        payloadRedacted: { textMasked: maskPii(msg.text), timestamp: msg.timestamp },
      },
    });

    const pHash = hashPhone(msg.fromPhone);
    if (!pHash) continue;

    const shipment = await prisma.shipment.findFirst({
      where: { phoneHash: pHash },
      orderBy: { updatedAt: "desc" },
      include: { conversations: { orderBy: { updatedAt: "desc" }, take: 1 } },
    });

    if (!shipment || !shipment.conversations[0]) continue;
    const conv = shipment.conversations[0];

    await prisma.conversation.update({
      where: { id: conv.id },
      data: { unreadCount: { increment: 1 }, lastMessageAt: new Date(), channel: "whatsapp" },
    });

    const result = await processCustomerMessage(conv.id, msg.text);
    processedMessages++;

    if (provider.isConfigured() && result.messages.length > 0 && !conv.isDemo) {
      for (const reply of result.messages) {
        await provider.sendText(msg.fromPhone, reply.text);
      }
    }
  }

  return { processedMessages, processedStatuses, duplicateEvents };
}
