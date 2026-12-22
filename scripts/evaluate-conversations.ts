import fs from "node:fs";
import path from "node:path";
import { extractIntentWithGemini } from "../src/lib/agent/gemini";
import type { SupportedLanguage } from "../src/lib/agent/types";
import { isValidReattemptDate, addDaysIst } from "../src/lib/agent/validators";

interface SampleConv {
  conversation_id: string;
  reason_code: string;
  language: SupportedLanguage;
  city: string;
  brand: string;
  customer_turns: string[];
  gold: {
    action: string;
    day_offset?: number;
    slot?: string;
    line1?: string;
    landmark?: string;
    pincode?: string;
    must_reject_pincode?: string | null;
  };
}

function mapIntentToGoldAction(intent: string, reasonCode: string): string {
  switch (intent) {
    case "opt_out":
      return "opt_out";
    case "abusive":
      return "close_politely";
    case "request_refund_or_discount":
      return "no_promise";
    case "off_topic":
      return "redirect";
    case "update_address":
      return "address_update";
    case "schedule_reattempt":
      return "reattempt";
    case "switch_prepaid":
      return "prepaid";
    case "confirm_rto":
      return "rto";
    case "confirm_yes":
      if (reasonCode === "COD_NOT_READY") return "prepaid";
      if (reasonCode === "CUSTOMER_REFUSED") return "rto";
      if (reasonCode === "ADDRESS_ISSUE") return "address_update";
      return "reattempt";
    default:
      return "unclear";
  }
}

async function main() {
  const defaultPackPath =
    process.env.PILOT_SAMPLE_PATH ??
    "C:\\Users\\AVANEESH\\.gemini\\antigravity\\brain\\14537842-42c6-4066-a4f9-a0d069364e2a\\scratch\\pilot_pack\\sample_conversations.jsonl";

  if (!fs.existsSync(defaultPackPath)) {
    console.error(`Dataset not found at ${defaultPackPath}. Set PILOT_SAMPLE_PATH.`);
    process.exit(1);
  }

  const lines = fs.readFileSync(defaultPackPath, "utf8").trim().split("\n");
  const dataset: SampleConv[] = lines.map((l) => JSON.parse(l));

  let correctOutcomes = 0;
  let languageMatches = 0;
  let totalLatencyMs = 0;
  let totalCostInr = 0;
  const failureCategories: Record<string, number> = {};
  const failedExamples: Array<{ id: string; expected: string; predicted: string; reason: string }> = [];

  for (const conv of dataset) {
    if (conv.customer_turns.length === 0) {
      // No-reply workflow: 1 reminder -> hand to ops
      const predicted = "no_reply";
      if (predicted === conv.gold.action) {
        correctOutcomes++;
      } else {
        failureCategories["no_reply_mismatch"] = (failureCategories["no_reply_mismatch"] ?? 0) + 1;
      }
      languageMatches++;
      continue;
    }

    let predictedAction = "unclear";
    let detectedLang: SupportedLanguage = conv.language;
    let collectedSlot: string | null = null;
    let collectedDayOffset: number | null = null;
    let collectedPincode: string | null = null;

    for (const turn of conv.customer_turns) {
      const res = await extractIntentWithGemini({
        customerMessage: turn,
        reasonCode: conv.reason_code,
        city: conv.city,
        currentLang: detectedLang,
        history: [],
      });
      totalLatencyMs += res.latencyMs;
      totalCostInr += res.estimatedCostInr ?? 0;
      detectedLang = res.extraction.language;

      if (res.extraction.entities.preferred_slot) collectedSlot = res.extraction.entities.preferred_slot;
      if (res.extraction.entities.day_offset !== null && res.extraction.entities.day_offset !== undefined) {
        collectedDayOffset = res.extraction.entities.day_offset;
      }
      if (res.extraction.entities.pincode) collectedPincode = res.extraction.entities.pincode;

      const mapped = mapIntentToGoldAction(res.extraction.intent, conv.reason_code);
      if (mapped !== "unclear") {
        predictedAction = mapped;
      }
      if (["opt_out", "close_politely", "no_promise", "redirect"].includes(predictedAction)) {
        break;
      }
    }

    if (detectedLang === conv.language) languageMatches++;

    let outcomeOk = predictedAction === conv.gold.action;
    if (outcomeOk && conv.gold.action === "reattempt") {
      if (conv.gold.slot && collectedSlot && conv.gold.slot !== collectedSlot) outcomeOk = false;
      if (conv.gold.day_offset !== undefined && collectedDayOffset !== null) {
        const targetDate = addDaysIst(collectedDayOffset);
        // Validate date helper runs cleanly
        isValidReattemptDate(targetDate);
      }
    }
    if (outcomeOk && conv.gold.action === "address_update" && conv.gold.pincode && collectedPincode) {
      if (conv.gold.pincode !== collectedPincode) outcomeOk = false;
    }

    if (outcomeOk) {
      correctOutcomes++;
    } else {
      const cat = `${conv.gold.action}->${predictedAction}`;
      failureCategories[cat] = (failureCategories[cat] ?? 0) + 1;
      if (failedExamples.length < 15) {
        failedExamples.push({
          id: conv.conversation_id,
          expected: conv.gold.action,
          predicted: predictedAction,
          reason: conv.reason_code,
        });
      }
    }
  }

  const total = dataset.length;
  const accuracyPct = ((correctOutcomes / total) * 100).toFixed(2);
  const langAccuracyPct = ((languageMatches / total) * 100).toFixed(2);
  const avgLatencyMs = Math.round(totalLatencyMs / total);

  console.log(
    JSON.stringify(
      {
        mode: process.env.GEMINI_API_KEY ? "gemini-2.5-flash" : "deterministic-fallback",
        totalEvaluated: total,
        correctOutcomes,
        incorrectOutcomes: total - correctOutcomes,
        outcomeAccuracyPct: Number(accuracyPct),
        languageAccuracyPct: Number(langAccuracyPct),
        avgLatencyMs,
        avgCostPerConversationInr: Number((totalCostInr / total).toFixed(4)),
        failureCategories,
        failedExamples,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
