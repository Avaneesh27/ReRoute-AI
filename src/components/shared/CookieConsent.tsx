"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "reroute_cookie_consent_v1";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONSENT_KEY);
      if (!raw) {
        setVisible(true);
        return;
      }
      const parsed = JSON.parse(raw) as { level?: string };
      if (parsed?.level !== "essential" && parsed?.level !== "all") {
        setVisible(true);
      }
    } catch {
      // keep hidden if storage is unavailable
    }
  }, []);

  const choose = (level: "essential" | "all") => {
    try {
      window.localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify({ level, savedAt: new Date().toISOString() })
      );
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-xl border border-slate-700/80 bg-[#0A1022]/90 backdrop-blur-md px-4 py-3 text-slate-200 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.75)] flex flex-col gap-2.5"
    >
      <p className="text-[11px] text-slate-300 leading-relaxed">
        We use essential storage for secure sessions and preferences. See our{" "}
        <Link href="/privacy" className="text-[#00D4FF] underline underline-offset-2 hover:text-cyan-300">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="text-[#00D4FF] underline underline-offset-2 hover:text-cyan-300">
          Terms
        </Link>
        .
      </p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => choose("essential")}
          className="rounded-lg border border-slate-600/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800/80 transition-colors"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => choose("all")}
          className="rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90 transition-opacity"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
