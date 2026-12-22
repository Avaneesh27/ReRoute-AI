import { prisma } from "@/lib/prisma";
import { decryptPii, maskPii } from "@/lib/pii";
import { RecoveryService } from "@/services/recovery.service";
import { extractIntentWithGemini } from "./gemini";
import { renderTemplate } from "./messages";
import { containsProhibitedPromise } from "./safety";
import type { CollectedRecoveryFields, SupportedLanguage } from "./types";
import { addDaysIst, detectLanguageFromText, isValidReattemptDate } from "./validators";

function normalizeLang(lang?: string | null): SupportedLanguage {
  if (!lang) return "en";
  const l = lang.toLowerCase();
  if (l === "hi" || l === "hindi") return "hi";
  if (l === "hinglish") return "hinglish";
  if (l === "ta" || l === "tamil") return "ta";
  return "en";
}

function greetingKeyForReason(reasonCode: string): string {
  switch (reasonCode) {
    case "ADDRESS_ISSUE":
      return "greeting_address";
    case "FUTURE_DELIVERY_REQUESTED":
      return "greeting_future";
    case "COD_NOT_READY":
      return "greeting_cod";
    case "CUSTOMER_REFUSED":
      return "greeting_refused";
    case "CUSTOMER_NOT_REACHABLE":
    default:
      return "greeting_unreachable";
  }
}

export async function startConversationForShipment(shipmentId: string, evalTmsKeyEncrypted?: string | null) {
  const shipment = await prisma.shipment.findUniqueOrThrow({ where: { id: shipmentId } });
  const lang = normalizeLang(shipment.preferredLang);
  const greeting = renderTemplate(lang, greetingKeyForReason(shipment.reasonCode), {
    brand: shipment.brand,
    awb: shipment.awb,
  });

  const conversation = await prisma.conversation.create({
    data: {
      shipmentId: shipment.id,
      status: "open",
      state: "awaiting_customer",
      language: lang,
      evalTmsKeyEncrypted: evalTmsKeyEncrypted ?? null,
      collectedFields: {
        pending_action:
          shipment.reasonCode === "CUSTOMER_REFUSED"
            ? "rto"
            : shipment.reasonCode === "COD_NOT_READY"
            ? "prepaid"
            : shipment.reasonCode === "ADDRESS_ISSUE"
            ? "address_update"
            : "reattempt",
      },
      messages: {
        create: {
          sender: "ai",
          textMasked: greeting,
          language: lang,
          deliveryStatus: "sent",
        },
      },
    },
    include: { messages: true },
  });

  await prisma.shipmentTimeline.create({
    data: {
      shipmentId: shipment.id,
      eventType: "conversation_started",
      actor: "ai_agent",
      metadata: { conversationId: conversation.id, language: lang },
    },
  });

  return {
    conversation,
    messages: [{ text: greeting }],
  };
}

export async function processCustomerMessage(conversationId: string, customerText: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      shipment: true,
      messages: { orderBy: { createdAt: "asc" }, take: 20 },
    },
  });
  if (!conversation) {
    throw new Error(`Conversation ${conversationId} not found.`);
  }

  const shipment = conversation.shipment;
  if (conversation.optedOut || shipment.status === "opted_out") {
    return { messages: [] as Array<{ text: string }>, state: "opted_out" };
  }

  const maskedInput = maskPii(customerText);
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      sender: "customer",
      textMasked: maskedInput,
      language: detectLanguageFromText(customerText),
      deliveryStatus: "delivered",
    },
  });

  await prisma.shipmentTimeline.create({
    data: {
      shipmentId: shipment.id,
      eventType: "message_received",
      actor: "customer",
      metadata: { conversationId: conversation.id },
    },
  });

  if (conversation.humanTakeover) {
    return { messages: [] as Array<{ text: string }>, state: "human_takeover" };
  }

  const tmsKey = conversation.evalTmsKeyEncrypted
    ? decryptPii(conversation.evalTmsKeyEncrypted) ?? undefined
    : undefined;
  const recovery = new RecoveryService(tmsKey);

  const brandConfig = await prisma.brandConfig.findUnique({
    where: { brandName: shipment.brand },
  });
  const escalationRules = (brandConfig?.escalationRules as { lowConfidenceThreshold?: number } | null) ?? {};
  const confidenceThreshold = escalationRules.lowConfidenceThreshold ?? 0.6;

  const currentLang = normalizeLang(conversation.language);
  const { extraction, model, latencyMs, promptTokens, completionTokens, estimatedCostInr } =
    await extractIntentWithGemini({
      customerMessage: customerText,
      reasonCode: shipment.reasonCode,
      city: shipment.city,
      currentLang,
      history: conversation.messages.map((m) => ({ sender: m.sender, text: m.textMasked })),
    });

  await prisma.agentExecution.create({
    data: {
      conversationId: conversation.id,
      intent: extraction.intent,
      detectedLanguage: extraction.language,
      confidence: extraction.confidence,
      latencyMs,
      promptTokens: promptTokens ?? null,
      completionTokens: completionTokens ?? null,
      estimatedCostInr: estimatedCostInr ?? 0,
      model,
      structuredOutput: extraction as object,
    },
  });

  const replyLang = extraction.language ?? currentLang;
  const sendReply = async (text: string, nextState: string, closeConversation = false) => {
    const safeText = containsProhibitedPromise(text)
      ? renderTemplate(replyLang, "no_promise", { awb: shipment.awb, brand: shipment.brand })
      : text;

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "ai",
        textMasked: maskPii(safeText),
        language: replyLang,
        deliveryStatus: "sent",
      },
    });
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        language: replyLang,
        state: nextState,
        status: closeConversation ? "closed" : "open",
        resolvedAt: closeConversation ? new Date() : undefined,
      },
    });
    await prisma.shipmentTimeline.create({
      data: {
        shipmentId: shipment.id,
        eventType: "ai_response_generated",
        actor: "ai_agent",
        metadata: { intent: extraction.intent, language: replyLang, state: nextState },
      },
    });
    return { messages: [{ text: safeText }], state: nextState };
  };

  // 1. Safety & policy guards
  if (extraction.intent === "opt_out") {
    if (shipment.isDemo) {
      await prisma.$transaction([
        prisma.shipment.update({ where: { id: shipment.id }, data: { status: "opted_out", recoveryStatus: "opted_out" } }),
        prisma.shipmentTimeline.create({ data: { shipmentId: shipment.id, eventType: "customer_opted_out", actor: "ai_agent", metadata: { demo: true } } }),
      ]);
    } else {
      await recovery.executeOptOut(shipment.id, shipment.awb, shipment.phoneHash);
    }
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { optedOut: true },
    });
    return sendReply(renderTemplate(replyLang, "opt_out", { awb: shipment.awb }), "opted_out", true);
  }

  if (extraction.intent === "abusive") {
    return sendReply(renderTemplate(replyLang, "close_politely", { awb: shipment.awb }), "closed_politely", true);
  }

  if (extraction.intent === "request_refund_or_discount") {
    return sendReply(renderTemplate(replyLang, "no_promise", { awb: shipment.awb }), "awaiting_customer", false);
  }

  if (extraction.intent === "off_topic") {
    return sendReply(renderTemplate(replyLang, "redirect", { awb: shipment.awb }), "awaiting_customer", false);
  }

  if (extraction.intent === "request_human" || (extraction.intent === "unclear" && extraction.confidence < confidenceThreshold && conversation.messages.length >= 6)) {
    await prisma.$transaction([
      prisma.conversation.update({
        where: { id: conversation.id },
        data: { humanTakeover: true, state: "human_takeover" },
      }),
      prisma.humanAssignment.create({
        data: {
          conversationId: conversation.id,
          operatorName: "NDR Desk Queue",
          status: "assigned",
          reason: extraction.intent === "request_human" ? "Customer requested agent" : "Low confidence escalation",
        },
      }),
      prisma.shipmentTimeline.create({
        data: {
          shipmentId: shipment.id,
          eventType: "human_takeover",
          actor: "ai_agent",
          metadata: { reason: extraction.intent },
        },
      }),
    ]);
    return sendReply(renderTemplate(replyLang, "escalate_human", { awb: shipment.awb }), "human_takeover", false);
  }

  // 2. Merge collected entities without forgetting previously supplied fields
  const fields: CollectedRecoveryFields = {
    ...((conversation.collectedFields as CollectedRecoveryFields | null) ?? {}),
  };

  if (extraction.entities.preferred_date) {
    fields.preferred_date = extraction.entities.preferred_date;
  } else if (extraction.entities.day_offset !== null && extraction.entities.day_offset !== undefined) {
    fields.preferred_date = addDaysIst(extraction.entities.day_offset);
  }
  if (extraction.entities.preferred_slot) {
    fields.preferred_slot = extraction.entities.preferred_slot;
  }
  if (extraction.entities.line1) fields.line1 = extraction.entities.line1;
  if (extraction.entities.landmark) fields.landmark = extraction.entities.landmark;
  if (extraction.entities.city) fields.city = extraction.entities.city;
  if (extraction.entities.state) fields.state = extraction.entities.state;
  if (extraction.entities.pincode) fields.pincode = extraction.entities.pincode;
  if (extraction.entities.rto_reason) fields.rto_reason = extraction.entities.rto_reason;

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { collectedFields: fields as object },
  });

  // 3. Deterministic workflow execution
  const activeFlow =
    extraction.intent === "update_address"
      ? "address_update"
      : extraction.intent === "switch_prepaid"
      ? "prepaid"
      : extraction.intent === "confirm_rto"
      ? "rto"
      : extraction.intent === "schedule_reattempt"
      ? "reattempt"
      : shipment.reasonCode === "ADDRESS_ISSUE"
      ? "address_update"
      : shipment.reasonCode === "COD_NOT_READY"
      ? "prepaid"
      : shipment.reasonCode === "CUSTOMER_REFUSED"
      ? "rto"
      : "reattempt";

  if (activeFlow === "address_update") {
    const missing: string[] = [];
    if (!fields.line1) missing.push("house/flat number and street");
    if (!fields.landmark) missing.push("nearby landmark");
    if (!fields.pincode || !/^\d{6}$/.test(fields.pincode)) missing.push("6-digit pincode");

    if (missing.length > 0) {
      return sendReply(
        renderTemplate(replyLang, "ask_address_missing", { missing: missing.join(", ") }),
        "collecting_details",
        false
      );
    }

    const pincodeCheck = shipment.isDemo
      ? { serviceable: !fields.pincode!.endsWith("999"), city: shipment.city ?? "Pune" }
      : await recovery.checkPincodeServiceability(fields.pincode!);
    if (!pincodeCheck.serviceable) {
      const badPin = fields.pincode!;
      fields.pincode = null;
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { collectedFields: fields as object },
      });
      return sendReply(
        renderTemplate(replyLang, "invalid_pincode", { pincode: badPin }),
        "collecting_details",
        false
      );
    }

    const city = fields.city ?? pincodeCheck.city ?? shipment.city ?? "Unknown";
    if (shipment.isDemo) {
      await prisma.$transaction([
        prisma.shipment.update({ where: { id: shipment.id }, data: { city, status: "address_updated", recoveryStatus: "address_corrected" } }),
        prisma.shipmentTimeline.create({ data: { shipmentId: shipment.id, eventType: "address_updated", actor: "ai_agent", metadata: { city, demo: true } } }),
      ]);
    } else {
      await recovery.executeAddressUpdate(shipment.id, shipment.awb, {
        line1: fields.line1!,
        landmark: fields.landmark!,
        city,
        pincode: fields.pincode!,
      });
    }
    return sendReply(renderTemplate(replyLang, "confirm_address", { awb: shipment.awb }), "resolved", true);
  }

  if (activeFlow === "prepaid") {
    if (extraction.intent === "switch_prepaid" || extraction.intent === "confirm_yes") {
      if (shipment.isDemo) {
        await prisma.$transaction([
          prisma.shipment.update({ where: { id: shipment.id }, data: { status: "prepaid", paymentMode: "PREPAID", recoveryStatus: "prepaid_completed" } }),
          prisma.shipmentTimeline.create({ data: { shipmentId: shipment.id, eventType: "switched_to_prepaid", actor: "ai_agent", metadata: { demo: true } } }),
        ]);
      } else {
        await recovery.executeSwitchPrepaid(shipment.id, shipment.awb);
      }
      return sendReply(renderTemplate(replyLang, "confirm_prepaid", { awb: shipment.awb }), "resolved", true);
    }
    return sendReply(
      renderTemplate(replyLang, "greeting_cod", { brand: shipment.brand, awb: shipment.awb }),
      "awaiting_customer",
      false
    );
  }

  if (activeFlow === "rto") {
    if (extraction.intent === "confirm_rto" || extraction.intent === "confirm_yes") {
      if (shipment.isDemo) {
        await prisma.$transaction([
          prisma.shipment.update({ where: { id: shipment.id }, data: { status: "rto_confirmed", recoveryStatus: "rto_confirmed" } }),
          prisma.shipmentTimeline.create({ data: { shipmentId: shipment.id, eventType: "rto_confirmed", actor: "ai_agent", metadata: { demo: true } } }),
        ]);
      } else {
        await recovery.executeConfirmRto(
          shipment.id,
          shipment.awb,
          fields.rto_reason ?? "Customer confirmed refusal/RTO"
        );
      }
      return sendReply(renderTemplate(replyLang, "confirm_rto", { awb: shipment.awb }), "rto_confirmed", true);
    }
    return sendReply(
      renderTemplate(replyLang, "greeting_refused", { brand: shipment.brand, awb: shipment.awb }),
      "awaiting_customer",
      false
    );
  }

  // Reattempt flow (CUSTOMER_NOT_REACHABLE / FUTURE_DELIVERY_REQUESTED)
  if (fields.preferred_date) {
    const dateCheck = isValidReattemptDate(fields.preferred_date);
    if (!dateCheck.valid) {
      fields.preferred_date = null;
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { collectedFields: fields as object },
      });
      return sendReply(
        renderTemplate(replyLang, "invalid_date", { reason: dateCheck.reason ?? "Invalid date." }),
        "collecting_details",
        false
      );
    }
  }

  if (!fields.preferred_date && !fields.preferred_slot) {
    return sendReply(renderTemplate(replyLang, "ask_date_slot"), "collecting_details", false);
  }
  if (fields.preferred_date && !fields.preferred_slot) {
    return sendReply(
      renderTemplate(replyLang, "ask_slot_only", { date: fields.preferred_date }),
      "collecting_details",
      false
    );
  }
  if (!fields.preferred_date && fields.preferred_slot) {
    return sendReply(
      renderTemplate(replyLang, "ask_date_only", { slot: fields.preferred_slot }),
      "collecting_details",
      false
    );
  }

  if (shipment.isDemo) {
    await prisma.$transaction([
      prisma.shipment.update({ where: { id: shipment.id }, data: { status: "reattempt_scheduled", recoveryStatus: "rescheduled" } }),
      prisma.shipmentTimeline.create({
        data: {
          shipmentId: shipment.id,
          eventType: "reattempt_scheduled",
          actor: "ai_agent",
          metadata: { date: fields.preferred_date!, slot: fields.preferred_slot!, demo: true },
        },
      }),
    ]);
  } else {
    await recovery.executeReattempt(shipment.id, shipment.awb, {
      date: fields.preferred_date!,
      slot: fields.preferred_slot!,
    });
  }

  return sendReply(
    renderTemplate(replyLang, "confirm_reattempt", {
      brand: shipment.brand,
      awb: shipment.awb,
      date: fields.preferred_date!,
      slot: fields.preferred_slot!,
    }),
    "resolved",
    true
  );
}
