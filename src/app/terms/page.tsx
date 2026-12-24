import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms of use, operational guardrails, and compliance policies for ReRoute AI (Dellivery NDR Rescue).",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
            <FileText className="h-5 w-5 text-sky-600" />
            ReRoute AI · Dellivery
          </Link>
          <Link href="/dashboard" className="text-xs font-medium text-sky-700 hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 space-y-8 text-sm leading-relaxed text-slate-700">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Terms and Conditions</h1>
          <p className="mt-2 text-xs text-slate-500">Effective Date: December 24, 2026</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">1. Authorized Operations Use</h2>
          <p>
            ReRoute AI is intended for authorized Dellivery logistics operators, NDR desk agents, and partner D2C brand operations teams
            to recover failed Cash-on-Delivery (COD) shipments via validated re-attempts, address corrections, prepaid conversions, and
            confirmed Return-to-Origin (RTO) requests.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">2. Prohibited Automated Promises</h2>
          <p>
            The AI recovery orchestrator is prohibited from promising refunds, discounts, fee waivers, or unverified delivery guarantees.
            Re-attempt dates are restricted to today through three days ahead (IST), excluding Sundays, subject to pincode serviceability.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">3. Messaging &amp; Compliance</h2>
          <p>
            All WhatsApp communications must adhere to Meta&apos;s Business Messaging Policy, approved template requirements, a maximum of one
            automated reminder for non-responses, and immediate honoring of customer <strong>STOP</strong> opt-out requests.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">4. Service Availability &amp; Liability</h2>
          <p>
            External integrations (Dellivery TMS, Meta WhatsApp Cloud API, Google Gemini API) operate subject to third-party rate limits and
            uptime. ReRoute AI uses idempotent write-backs and retry logic to minimize duplicate courier actions, but operators remain responsible
            for reviewing escalated exceptions.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-semibold text-slate-900">5. Contact</h2>
          <p>
            Support: <a href="mailto:support@dellivery.in" className="text-sky-700 underline">support@dellivery.in</a> ·{" "}
            Phone: <a href="tel:+911244000000" className="text-sky-700 underline">+91 124 400 0000</a>
          </p>
        </section>
      </main>
    </div>
  );
}
