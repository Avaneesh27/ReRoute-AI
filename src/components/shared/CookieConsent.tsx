"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "reroute_cookie_consent_v1";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (!saved) setVisible(true);
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const choose = (level: "essential" | "all") => {
    try {
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ level, savedAt: new Date().toISOString() }));
    } catch {
      // ignore
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <p className="text-xs text-slate-600 leading-relaxed">
        ReRoute AI uses essential cookies and local storage to keep the operations console responsive and remember your preferences.
        Review our{" "}
        <Link href="/privacy" className="font-medium text-sky-700 underline">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="font-medium text-sky-700 underline">
          Terms
        </Link>
        .
      </p>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => choose("essential")}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => choose("all")}
          className="rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          Accept All
        </button>
      </div>
    </div>
  );
}
