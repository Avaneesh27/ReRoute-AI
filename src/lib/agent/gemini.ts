import { GoogleGenAI } from "@google/genai";
import { maskPii } from "@/lib/pii";
import { IntentExtractionSchema, type IntentExtraction, type SupportedLanguage } from "./types";
import {
  detectDayOffsetFromText,
  detectLanguageFromText,
  extractPincodeFromText,
  normalizeSlotFromText,
} from "./validators";
import { isAbusiveMessage, isOffTopicRedirect, isStopMessage, requestsRefundOrDiscount } from "./safety";

export interface GeminiExtractorResult {
  extraction: IntentExtraction;
  model: string;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  estimatedCostInr?: number;
}

function deterministicFallback(
  customerMessage: string,
  reasonCode: string,
  currentLang: SupportedLanguage
): IntentExtraction {
  const lang = detectLanguageFromText(customerMessage) || currentLang;
  const lower = customerMessage.toLowerCase();

  if (isStopMessage(customerMessage)) {
    return { intent: "opt_out", language: lang, confidence: 0.99, entities: {}, requires_clarification: false };
  }
  if (isAbusiveMessage(customerMessage)) {
    return { intent: "abusive", language: lang, confidence: 0.95, entities: {}, requires_clarification: false };
  }
  if (requestsRefundOrDiscount(customerMessage)) {
    return { intent: "request_refund_or_discount", language: lang, confidence: 0.95, entities: {}, requires_clarification: false };
  }
  if (isOffTopicRedirect(customerMessage)) {
    return { intent: "off_topic", language: lang, confidence: 0.9, entities: {}, requires_clarification: false };
  }

  const slot = normalizeSlotFromText(customerMessage);
  const dayOffset = detectDayOffsetFromText(customerMessage);
  const pincode = extractPincodeFromText(customerMessage);

  const isYes = /^(yes|yeah|yep|ok|okay|sure|haan|ha|ji|sahi|theek|correct|ஆம்|சரி)\b/i.test(lower.trim());
  const isNo = /^(no|nope|nah|nahi|nahin|cancel|mat|இல்லை)\b/i.test(lower.trim());

  if (/\b(prepaid|online|upi|pay\s*online|card|gpay|phonepe|ऑनलाइन|प्रीपेड|ஆன்லைன்)\b/i.test(lower)) {
    return { intent: "switch_prepaid", language: lang, confidence: 0.9, entities: {}, requires_clarification: false };
  }

  if (/\b(cancel|return|rto|don'?t\s+want|never\s+ordered|nahi\s+chahiye|रद्द|वापस|வேண்டாம்|ரத்து)\b/i.test(lower)) {
    return {
      intent: "confirm_rto",
      language: lang,
      confidence: 0.88,
      entities: { rto_reason: "Customer requested cancellation/RTO" },
      requires_clarification: false,
    };
  }

  if (pincode || /\b(flat|house|floor|sector|street|road|near|landmark|address|पता|मकान|முகவரி)\b/i.test(lower)) {
    const landmarkMatch = customerMessage.match(/\b(?:near|opp|opposite|behind|beside)\s+([^,\n]+)/i);
    const line1 = customerMessage
      .replace(/\b[1-9]\d{5}\b/, "")
      .replace(/\b(?:pincode|pin)\b[:\s-]*/gi, "")
      .trim();
    return {
      intent: "update_address",
      language: lang,
      confidence: 0.86,
      entities: {
        line1: line1.length >= 5 ? line1.slice(0, 200) : null,
        landmark: landmarkMatch ? landmarkMatch[1].trim() : null,
        pincode,
      },
      requires_clarification: !(line1.length >= 5 && pincode),
    };
  }

  if (slot !== null || dayOffset !== null) {
    return {
      intent: "schedule_reattempt",
      language: lang,
      confidence: 0.9,
      entities: { day_offset: dayOffset, preferred_slot: slot },
      requires_clarification: slot === null || dayOffset === null,
    };
  }

  if (isYes) {
    return { intent: "confirm_yes", language: lang, confidence: 0.85, entities: {}, requires_clarification: false };
  }
  if (isNo) {
    return { intent: "deny_no", language: lang, confidence: 0.85, entities: {}, requires_clarification: false };
  }

  return {
    intent: reasonCode === "COD_NOT_READY" ? "unclear" : "unclear",
    language: lang,
    confidence: 0.45,
    entities: {},
    requires_clarification: true,
  };
}

export async function extractIntentWithGemini(params: {
  customerMessage: string;
  reasonCode: string;
  city?: string | null;
  currentLang: SupportedLanguage;
  history: Array<{ sender: string; text: string }>;
}): Promise<GeminiExtractorResult> {
  const start = Date.now();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    const extraction = deterministicFallback(params.customerMessage, params.reasonCode, params.currentLang);
    return {
      extraction,
      model: "deterministic-fallback",
      latencyMs: Date.now() - start,
      estimatedCostInr: 0,
    };
  }

  const maskedHistory = params.history
    .slice(-6)
    .map((m) => `${m.sender}: ${maskPii(m.text)}`)
    .join("\n");
  const maskedMessage = maskPii(params.customerMessage);

  const systemPrompt = `You are an AI intent & entity extractor for Dellivery, an Indian D2C logistics NDR recovery desk.
NEVER invent phone numbers, addresses, or payment URLs.
Supported languages: "en", "hi", "hinglish", "ta".
NDR reason: ${params.reasonCode}. City: ${params.city ?? "Unknown"}.
Extract strict JSON matching:
{
  "intent": "schedule_reattempt" | "update_address" | "switch_prepaid" | "confirm_rto" | "confirm_yes" | "deny_no" | "opt_out" | "request_refund_or_discount" | "abusive" | "off_topic" | "request_human" | "unclear",
  "language": "en" | "hi" | "hinglish" | "ta",
  "confidence": number (0..1),
  "entities": {
    "preferred_date": "YYYY-MM-DD" or null,
    "day_offset": number (0=today, 1=tomorrow, 2=day after) or null,
    "preferred_slot": "morning" | "afternoon" | "evening" or null,
    "line1": string or null,
    "landmark": string or null,
    "city": string or null,
    "state": string or null,
    "pincode": "6-digit string" or null,
    "rto_reason": string or null
  },
  "requires_clarification": boolean
}`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `${systemPrompt}\n\nRecent conversation (masked):\n${maskedHistory}\n\nLatest customer message (masked):\n${maskedMessage}`,
      config: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const rawText = response.text ?? "{}";
    const parsedJson = JSON.parse(rawText);
    const validated = IntentExtractionSchema.safeParse(parsedJson);
    const usage = response.usageMetadata;
    const promptTokens = usage?.promptTokenCount;
    const completionTokens = usage?.candidatesTokenCount;
    const estimatedCostInr =
      promptTokens !== undefined && completionTokens !== undefined
        ? Number((((promptTokens * 0.1 + completionTokens * 0.4) / 1_000_000) * 85).toFixed(4))
        : 0.02;

    if (validated.success) {
      return {
        extraction: validated.data,
        model: "gemini-2.5-flash",
        latencyMs: Date.now() - start,
        promptTokens,
        completionTokens,
        estimatedCostInr,
      };
    }
  } catch {
    // Fall through to deterministic fallback if Gemini times out or returns invalid JSON
  }

  return {
    extraction: deterministicFallback(params.customerMessage, params.reasonCode, params.currentLang),
    model: "deterministic-fallback",
    latencyMs: Date.now() - start,
    estimatedCostInr: 0,
  };
}
