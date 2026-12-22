import type { DeliverySlot } from "@/lib/tms/types";

export function getTodayIstDate(): Date {
  const now = new Date();
  const istString = now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  const ist = new Date(istString);
  return new Date(ist.getFullYear(), ist.getMonth(), ist.getDate());
}

export function formatYyyyMmDd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysIst(days: number): string {
  const base = getTodayIstDate();
  base.setDate(base.getDate() + days);
  return formatYyyyMmDd(base);
}

export function isValidReattemptDate(dateStr: string): { valid: boolean; reason?: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, reason: "Invalid date format. Expected YYYY-MM-DD." };
  }
  const requested = new Date(`${dateStr}T12:00:00+05:30`);
  if (Number.isNaN(requested.getTime())) {
    return { valid: false, reason: "Invalid calendar date." };
  }

  const start = getTodayIstDate();
  const end = new Date(start);
  end.setDate(end.getDate() + 3);
  const reqDayOnly = new Date(requested.getFullYear(), requested.getMonth(), requested.getDate());

  if (reqDayOnly < start || reqDayOnly > end) {
    return { valid: false, reason: "Date must be between today and 3 days ahead (IST)." };
  }
  if (reqDayOnly.getDay() === 0) {
    return { valid: false, reason: "Deliveries are not available on Sundays." };
  }
  return { valid: true };
}

export function detectDayOffsetFromText(text: string): number | null {
  const lower = text.toLowerCase();
  if (/\b(today|aaj|आज|இன்று)\b/i.test(lower)) return 0;
  if (/\b(tomorrow|kal|कल|நாளை)\b/i.test(lower)) return 1;
  if (/\b(day\s+after\s+tomorrow|parso|परसों|நாளை\s*மறுநாள்)\b/i.test(lower)) return 2;
  const inDays = lower.match(/\bin\s+(\d)\s+days?\b/);
  if (inDays) return Number(inDays[1]);
  return null;
}

export function normalizeSlotFromText(text: string): DeliverySlot | null {
  const lower = text.toLowerCase();
  if (/\b(morning|subah|savere|am)\b|सुबह|सवेरे|காலை/i.test(lower)) return "morning";
  if (/\b(afternoon|dopahar|noon)\b|दोपहर|மதியம்/i.test(lower)) return "afternoon";
  if (/\b(evening|shaam|night|pm)\b|शाम|மாலை/i.test(lower)) return "evening";
  return null;
}

export function extractPincodeFromText(text: string): string | null {
  const match = text.match(/\b([1-9]\d{5})\b/);
  return match ? match[1] : null;
}

export function detectLanguageFromText(text: string): "en" | "hi" | "hinglish" | "ta" {
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  if (/\b(haan|nahi|nahin|kal|parso|aaj|subah|dopahar|shaam|ghar|paise|kar|do|hai|mera|theek|sahi|kya|kyun|bhej|bhejo|bhai|yaar)\b/i.test(text)) {
    return "hinglish";
  }
  return "en";
}
