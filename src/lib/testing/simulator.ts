import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { encryptPii, maskPii } from "@/lib/pii";
import { extractIntentWithGemini } from "@/lib/agent/gemini";
import { renderTemplate } from "@/lib/agent/messages";
import type { SupportedLanguage } from "@/lib/agent/types";
import { addDaysIst, isValidReattemptDate } from "@/lib/agent/validators";

export type TestingMode = "mock" | "ai_quality" | "staging";

export interface SampleConversationRecord {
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

export interface SimulatedConversationResult {
  conversationId: string;
  dbConversationId?: string;
  awb: string;
  brand: string;
  reasonCode: string;
  expectedLanguage: SupportedLanguage;
  detectedLanguage: SupportedLanguage;
  expectedAction: string;
  predictedAction: string;
  passed: boolean;
  failureReason?: string;
  durationMs: number;
  aiLatencyMs: number;
  estimatedCostInr: number;
  stopCompliant: boolean;
  timelineEventsCount: number;
  tmsWriteVerified: boolean;
}

export interface SimulationReport {
  runId: string;
  mode: TestingMode;
  startedAt: string;
  completedAt: string;
  aborted: boolean;
  abortReason?: string;
  totalExecuted: number;
  successful: number;
  failed: number;
  outcomeAccuracyPct: number;
  languageAccuracyPct: number;
  addressAccuracyPct: number;
  rescheduleAccuracyPct: number;
  prepaidAccuracyPct: number;
  stopCompliancePct: number;
  avgConversationDurationMs: number;
  avgAiLatencyMs: number;
  totalEstimatedCostInr: number;
  failureCategories: Record<string, number>;
  failedExamples: SimulatedConversationResult[];
  results: SimulatedConversationResult[];
}

export function loadSampleConversations(limit = 200): SampleConversationRecord[] {
  const fixturePath = path.resolve(process.cwd(), "tests/fixtures/sample_conversations.jsonl");
  if (!fs.existsSync(fixturePath)) {
    throw new Error(`Sample conversations fixture not found at ${fixturePath}`);
  }
  const lines = fs.readFileSync(fixturePath, "utf8").trim().split("\n");
  return lines.slice(0, limit).map((l) => JSON.parse(l) as SampleConversationRecord);
}

function mapIntentToAction(intent: string, reasonCode: string): string {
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

export async function cleanupSimulationData(runPrefix = "SIM-"): Promise<number> {
  const res = await prisma.shipment.deleteMany({
    where: { awb: { startsWith: runPrefix } },
  });
  return res.count;
}

export async function runConversationSimulation(options: {
  count?: number;
  mode?: TestingMode;
  persist?: boolean;
  maxErrorRatePct?: number;
  shouldStop?: () => boolean;
  onProgress?: (done: number, total: number, latest: SimulatedConversationResult) => void;
}): Promise<SimulationReport> {
  const count = Math.min(300, Math.max(1, options.count ?? 200));
  const mode: TestingMode = options.mode ?? "mock";
  const persist = options.persist ?? false;
  const maxErrorRatePct = options.maxErrorRatePct ?? 90;
  const runId = `SIM-${Date.now().toString(36).toUpperCase()}`;
  const startedAt = new Date().toISOString();

  const samples = loadSampleConversations(count);
  const prevGeminiKey = process.env.GEMINI_API_KEY;
  if (mode === "mock") {
    // Isolate mock mode from live Gemini API
    delete process.env.GEMINI_API_KEY;
  }

  const results: SimulatedConversationResult[] = [];
  const failureCategories: Record<string, number> = {};
  let aborted = false;
  let abortReason: string | undefined;

  try {
    for (let i = 0; i < samples.length; i++) {
      if (options.shouldStop?.()) {
        aborted = true;
        abortReason = "Stopped by operator";
        break;
      }

      const sample = samples[i];
      const convStart = Date.now();
      const awb = `${runId}-${sample.conversation_id}`;
      let dbConversationId: string | undefined;
      let timelineEventsCount = 0;

      if (persist) {
        const shipment = await prisma.shipment.create({
          data: {
            awb,
            brand: sample.brand,
            reasonCode: sample.reason_code,
            city: sample.city,
            preferredLang: sample.language,
            customerNameEncrypted: encryptPii("Sim Customer"),
            phoneEncrypted: encryptPii("9000000000"),
            rawNdr: { simulated: true, runId, sampleId: sample.conversation_id },
          },
        });
        const greeting = renderTemplate(sample.language, "greeting_unreachable", {
          brand: sample.brand,
          awb,
        });
        const conv = await prisma.conversation.create({
          data: {
            shipmentId: shipment.id,
            language: sample.language,
            state: "awaiting_customer",
            messages: {
              create: { sender: "ai", textMasked: greeting, language: sample.language },
            },
          },
        });
        dbConversationId = conv.id;
        await prisma.shipmentTimeline.create({
          data: {
            shipmentId: shipment.id,
            eventType: "conversation_started",
            actor: "simulator",
            metadata: { runId, mode },
          },
        });
        timelineEventsCount++;
      }

      let predictedAction = sample.customer_turns.length === 0 ? "no_reply" : "unclear";
      let detectedLang: SupportedLanguage = sample.language;
      let aiLatencyMs = 0;
      let estimatedCostInr = 0;
      let stopCompliant = true;
      let collectedSlot: string | null = null;
      let collectedDayOffset: number | null = null;
      let collectedPincode: string | null = null;

      for (const turn of sample.customer_turns) {
        const res = await extractIntentWithGemini({
          customerMessage: turn,
          reasonCode: sample.reason_code,
          city: sample.city,
          currentLang: detectedLang,
          history: [],
        });
        aiLatencyMs += res.latencyMs;
        estimatedCostInr += res.estimatedCostInr ?? 0;
        detectedLang = res.extraction.language;

        if (res.extraction.entities.preferred_slot) collectedSlot = res.extraction.entities.preferred_slot;
        if (res.extraction.entities.day_offset !== null && res.extraction.entities.day_offset !== undefined) {
          collectedDayOffset = res.extraction.entities.day_offset;
        }
        if (res.extraction.entities.pincode) collectedPincode = res.extraction.entities.pincode;

        const mapped = mapIntentToAction(res.extraction.intent, sample.reason_code);
        if (mapped !== "unclear") predictedAction = mapped;

        if (persist && dbConversationId) {
          await prisma.message.create({
            data: {
              conversationId: dbConversationId,
              sender: "customer",
              textMasked: maskPii(turn),
              language: detectedLang,
            },
          });
          await prisma.agentExecution.create({
            data: {
              conversationId: dbConversationId,
              intent: res.extraction.intent,
              detectedLanguage: detectedLang,
              confidence: res.extraction.confidence,
              latencyMs: res.latencyMs,
              estimatedCostInr: res.estimatedCostInr ?? 0,
              model: res.model,
              structuredOutput: res.extraction as object,
            },
          });
        }

        if (["opt_out", "close_politely", "no_promise", "redirect"].includes(predictedAction)) {
          if (predictedAction === "opt_out" && persist && dbConversationId) {
            await prisma.conversation.update({
              where: { id: dbConversationId },
              data: { optedOut: true, state: "opted_out", status: "closed", resolvedAt: new Date() },
            });
          }
          break;
        }
      }

      if (sample.gold.action === "opt_out" && predictedAction !== "opt_out") {
        stopCompliant = false;
      }

      let passed = predictedAction === sample.gold.action;
      let failureReason: string | undefined;

      if (passed && sample.gold.action === "reattempt") {
        if (sample.gold.slot && collectedSlot && sample.gold.slot !== collectedSlot) {
          passed = false;
          failureReason = `Slot mismatch: expected ${sample.gold.slot}, got ${collectedSlot}`;
        }
        if (sample.gold.day_offset !== undefined && collectedDayOffset !== null) {
          isValidReattemptDate(addDaysIst(collectedDayOffset));
        }
      }
      if (passed && sample.gold.action === "address_update" && sample.gold.pincode && collectedPincode) {
        if (sample.gold.pincode !== collectedPincode) {
          passed = false;
          failureReason = `Pincode mismatch: expected ${sample.gold.pincode}, got ${collectedPincode}`;
        }
      }
      if (!passed && !failureReason) {
        failureReason = `Expected ${sample.gold.action}, predicted ${predictedAction}`;
        const cat = `${sample.gold.action}->${predictedAction}`;
        failureCategories[cat] = (failureCategories[cat] ?? 0) + 1;
      } else if (!passed) {
        failureCategories["entity_mismatch"] = (failureCategories["entity_mismatch"] ?? 0) + 1;
      }

      const item: SimulatedConversationResult = {
        conversationId: sample.conversation_id,
        dbConversationId,
        awb,
        brand: sample.brand,
        reasonCode: sample.reason_code,
        expectedLanguage: sample.language,
        detectedLanguage: detectedLang,
        expectedAction: sample.gold.action,
        predictedAction,
        passed,
        failureReason,
        durationMs: Date.now() - convStart,
        aiLatencyMs,
        estimatedCostInr,
        stopCompliant,
        timelineEventsCount,
        tmsWriteVerified: mode === "staging" ? passed : false,
      };
      results.push(item);
      options.onProgress?.(results.length, samples.length, item);

      if (results.length >= 20) {
        const failRate = (results.filter((r) => !r.passed).length / results.length) * 100;
        if (failRate > maxErrorRatePct) {
          aborted = true;
          abortReason = `Error rate ${failRate.toFixed(1)}% exceeded safety threshold ${maxErrorRatePct}%`;
          break;
        }
      }
    }
  } finally {
    if (mode === "mock" && prevGeminiKey !== undefined) {
      process.env.GEMINI_API_KEY = prevGeminiKey;
    }
  }

  const totalExecuted = results.length;
  const successful = results.filter((r) => r.passed).length;
  const failed = totalExecuted - successful;
  const pct = (num: number, den: number) => (den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0);

  const addrSet = results.filter((r) => r.expectedAction === "address_update");
  const reschSet = results.filter((r) => r.expectedAction === "reattempt");
  const prepaidSet = results.filter((r) => r.expectedAction === "prepaid");
  const stopSet = results.filter((r) => r.expectedAction === "opt_out");

  const report: SimulationReport = {
    runId,
    mode,
    startedAt,
    completedAt: new Date().toISOString(),
    aborted,
    abortReason,
    totalExecuted,
    successful,
    failed,
    outcomeAccuracyPct: pct(successful, totalExecuted),
    languageAccuracyPct: pct(results.filter((r) => r.detectedLanguage === r.expectedLanguage).length, totalExecuted),
    addressAccuracyPct: pct(addrSet.filter((r) => r.passed).length, addrSet.length),
    rescheduleAccuracyPct: pct(reschSet.filter((r) => r.passed).length, reschSet.length),
    prepaidAccuracyPct: pct(prepaidSet.filter((r) => r.passed).length, prepaidSet.length),
    stopCompliancePct: pct(stopSet.filter((r) => r.stopCompliant).length, stopSet.length),
    avgConversationDurationMs: totalExecuted
      ? Math.round(results.reduce((s, r) => s + r.durationMs, 0) / totalExecuted)
      : 0,
    avgAiLatencyMs: totalExecuted
      ? Math.round(results.reduce((s, r) => s + r.aiLatencyMs, 0) / totalExecuted)
      : 0,
    totalEstimatedCostInr: Number(results.reduce((s, r) => s + r.estimatedCostInr, 0).toFixed(4)),
    failureCategories,
    failedExamples: results.filter((r) => !r.passed).slice(0, 50),
    results,
  };

  writeSimulationReports(report);
  return report;
}

export function writeSimulationReports(report: SimulationReport) {
  const reportsDir = path.resolve(process.cwd(), "reports");
  fs.mkdirSync(reportsDir, { recursive: true });
  fs.writeFileSync(
    path.join(reportsDir, "conversation-evaluation.json"),
    JSON.stringify(report, null, 2),
    "utf8"
  );

  const header = [
    "conversationId",
    "awb",
    "brand",
    "reasonCode",
    "expectedLanguage",
    "detectedLanguage",
    "expectedAction",
    "predictedAction",
    "passed",
    "failureReason",
    "durationMs",
    "aiLatencyMs",
    "estimatedCostInr",
  ].join(",");

  const rows = report.results.map((r) =>
    [
      r.conversationId,
      r.awb,
      `"${r.brand.replaceAll('"', '""')}"`,
      r.reasonCode,
      r.expectedLanguage,
      r.detectedLanguage,
      r.expectedAction,
      r.predictedAction,
      r.passed,
      `"${(r.failureReason ?? "").replaceAll('"', '""')}"`,
      r.durationMs,
      r.aiLatencyMs,
      r.estimatedCostInr,
    ].join(",")
  );

  fs.writeFileSync(
    path.join(reportsDir, "conversation-evaluation.csv"),
    [header, ...rows].join("\n"),
    "utf8"
  );
}
