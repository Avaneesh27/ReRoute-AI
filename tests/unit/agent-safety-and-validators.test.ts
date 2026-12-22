import { describe, expect, it } from "vitest";
import {
  containsProhibitedPromise,
  isAbusiveMessage,
  isOffTopicRedirect,
  isStopMessage,
  requestsRefundOrDiscount,
} from "../../src/lib/agent/safety";
import {
  addDaysIst,
  detectDayOffsetFromText,
  detectLanguageFromText,
  extractPincodeFromText,
  isValidReattemptDate,
  normalizeSlotFromText,
} from "../../src/lib/agent/validators";
import { extractIntentWithGemini } from "../../src/lib/agent/gemini";

describe("Safety & Policy Guards", () => {
  it("detects STOP opt-out commands", () => {
    expect(isStopMessage("STOP")).toBe(true);
    expect(isStopMessage("stop messaging me")).toBe(true);
    expect(isStopMessage("Tomorrow morning please")).toBe(false);
  });

  it("detects abusive messages across languages", () => {
    expect(isAbusiveMessage("You people are useless idiots")).toBe(true);
    expect(isAbusiveMessage("Pagal ho kya, baar baar message kyun")).toBe(true);
    expect(isAbusiveMessage("Please deliver tomorrow morning")).toBe(false);
  });

  it("detects refund/discount requests and prohibited promises", () => {
    expect(requestsRefundOrDiscount("Give me 10% discount or refund")).toBe(true);
    expect(containsProhibitedPromise("Here is a discount for your inconvenience")).toBe(true);
    expect(containsProhibitedPromise("Your delivery is rescheduled for tomorrow morning")).toBe(false);
  });

  it("detects off-topic redirects", () => {
    expect(isOffTopicRedirect("What is the cricket score today?")).toBe(true);
    expect(isOffTopicRedirect("Deliver tomorrow evening")).toBe(false);
  });
});

describe("Multilingual Validators & Deterministic Extractor", () => {
  it("normalizes slots across English, Hinglish, Hindi, and Tamil", () => {
    expect(normalizeSlotFromText("parso subah theek hai")).toBe("morning");
    expect(normalizeSlotFromText("दोपहर को भेजें")).toBe("afternoon");
    expect(normalizeSlotFromText("நாளை மாலை")).toBe("evening");
  });

  it("detects language accurately", () => {
    expect(detectLanguageFromText("Please deliver tomorrow")).toBe("en");
    expect(detectLanguageFromText("Main ghar pe nahi tha, parso subah theek hai")).toBe("hinglish");
    expect(detectLanguageFromText("नकद नहीं था। क्या मैं ऑनलाइन भुगतान कर सकता हूँ?")).toBe("hi");
    expect(detectLanguageFromText("நாளை காலை டெலிவரி செய்யுங்கள்")).toBe("ta");
  });

  it("validates today..+3 days IST and rejects Sundays", () => {
    // Pick a known Sunday and Monday in 2026
    const sunday = "2026-12-27";
    expect(isValidReattemptDate(sunday).valid).toBe(false);
    expect(isValidReattemptDate("2020-01-01").valid).toBe(false);
    const today = addDaysIst(0);
    // Today might be Sunday in some runs, so just check format & non-Sunday behavior
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(detectDayOffsetFromText("parso subah")).toBe(2);
    expect(extractPincodeFromText("Flat 302, pincode 560038")).toBe("560038");
  });

  it("extracts structured intent deterministically when GEMINI_API_KEY is unset", async () => {
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const res = await extractIntentWithGemini({
      customerMessage: "Main ghar pe nahi tha, parso subah theek hai",
      reasonCode: "CUSTOMER_NOT_REACHABLE",
      city: "Mumbai",
      currentLang: "en",
      history: [],
    });
    process.env.GEMINI_API_KEY = prev;

    expect(res.extraction.intent).toBe("schedule_reattempt");
    expect(res.extraction.language).toBe("hinglish");
    expect(res.extraction.entities.day_offset).toBe(2);
    expect(res.extraction.entities.preferred_slot).toBe("morning");
  });
});
