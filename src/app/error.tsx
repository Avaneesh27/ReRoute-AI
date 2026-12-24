"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("UI Error Boundary:", error.digest ?? "runtime_error");
  }, [error]);

  return (
    <main className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">Something went wrong</p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">Unable to load this view</h1>
        <p className="mt-2 text-sm text-slate-500">
          An unexpected error occurred. No sensitive data was exposed. You can retry or return to the dashboard.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Try Again
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
