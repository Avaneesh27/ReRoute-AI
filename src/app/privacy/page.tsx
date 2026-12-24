import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How ReRoute AI (Dellivery NDR Rescue) encrypts, masks, retains, and protects customer delivery data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-sky-600" />
            ReRoute AI · Dellivery
          </Link>
          <Link href="/dashboard" className="text-xs font-medium text-sky-700 hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 space-y-8 text-sm leading-relaxed text-slate-700">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Privacy Policy</h1>
          <p className="mt-2 text-xs text-slate-500">Effective Date: December 24, 2026 · Aligned with India DPDP Act 2023</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">1. Information We Process</h2>
          <p>
            ReRoute AI processes shipment and Non-Delivery Report (NDR) information on behalf of Dellivery and partner D2C brands,
            including AWB identifiers, brand name, failure reason, preferred language, masked delivery location, and customer recovery
            messages sent via web chat or the Meta WhatsApp Business Cloud API.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">2. Encryption &amp; Third-Party AI Redaction</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Customer names, phone numbers, street addresses, landmarks, and 6-digit pincodes are encrypted at rest using <strong>AES-256-GCM</strong>.</li>
            <li>Phone numbers and pincodes are masked using <code>maskPii()</code> before any message is sent to Google Gemini for intent extraction or recorded in application logs.</li>
            <li>Phone lookups use salted HMAC-SHA256 hashes rather than plaintext phone numbers.</li>
            <li>Demo environment data (<code>isDemo = true</code>) is strictly isolated from live TMS records and blocked from real WhatsApp sends.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">3. Opt-Out (STOP) &amp; Customer Rights</h2>
          <p>
            Any customer sending <strong>STOP</strong> (or equivalent opt-out commands in Hindi, Hinglish, or Tamil) is immediately opted out
            in both ReRoute AI and Dellivery&apos;s TMS, suppressing all further automated outbound messages. Customers and partner brands may
            request data access, correction, or deletion at any time.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">4. Data Retention &amp; Cookies</h2>
          <p>
            Essential browser storage is used solely for UI preferences and cookie consent status. Operational shipment timelines and audit logs
            are retained for up to 180 days (or shorter where mandated by partner brand agreements) before scheduled purging.
          </p>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-semibold text-slate-900">5. Contact Our Privacy Team</h2>
          <p>
            Email: <a href="mailto:privacy@dellivery.in" className="text-sky-700 underline">privacy@dellivery.in</a> ·{" "}
            Phone: <a href="tel:+911244000000" className="text-sky-700 underline">+91 124 400 0000</a>
          </p>
        </section>
      </main>
    </div>
  );
}
