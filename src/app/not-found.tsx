import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">Error 404</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          The shipment, conversation, or console view you requested does not exist or may have moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/shipments"
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            View Shipments
          </Link>
        </div>
      </div>
    </main>
  );
}
