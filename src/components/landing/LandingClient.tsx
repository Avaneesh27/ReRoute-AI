"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  Headset,
  MapPin,
  Menu,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  TrendingDown,
  X,
  Zap,
  AlertTriangle,
  PhoneOff,
  CalendarClock,
} from "lucide-react";

const FEATURES = [
  {
    icon: Zap,
    title: "AI-Powered NDR Detection",
    desc: "Ingests failed delivery events from your TMS via rate-limited polling with automatic deduplication.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Engagement",
    desc: "Reaches customers within minutes using Meta WhatsApp Business Cloud API templates and delivery receipts.",
  },
  {
    icon: Globe,
    title: "Multilingual Intelligence",
    desc: "Understands and responds naturally in English, Hindi, Hinglish, and Tamil — including Romanized scripts.",
  },
  {
    icon: MapPin,
    title: "Address Correction",
    desc: "Collects missing house number, street, landmark, and verifies 6-digit pincode serviceability before updating TMS.",
  },
  {
    icon: CalendarClock,
    title: "Delivery Rescheduling",
    desc: "Captures preferred dates and slots while enforcing IST delivery windows and non-Sunday rules automatically.",
  },
  {
    icon: CreditCard,
    title: "COD to Prepaid Conversion",
    desc: "Offers official TMS-generated payment links when cash isn't ready — never inventing URLs or offering unauthorized discounts.",
  },
  {
    icon: RefreshCw,
    title: "Idempotent TMS Sync",
    desc: "Deterministic idempotency keys and retry/backoff prevent duplicate courier bookings even during 5xx outages.",
  },
  {
    icon: Headset,
    title: "Human Takeover Console",
    desc: "3-panel operator inbox with live pause/resume, internal notes, assignment tracking, and instant STOP compliance.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Detect failed delivery",
    desc: "ReRoute AI ingests NDR events from your TMS with automatic deduplication and identifies the exact failure reason.",
  },
  {
    num: "02",
    title: "Contact customer via WhatsApp",
    desc: "Sends a polite, brand-configured message in the customer's preferred language within minutes of the failed attempt.",
  },
  {
    num: "03",
    title: "Resolve with AI + guardrails",
    desc: "A deterministic state machine paired with Gemini intent extraction validates slots, addresses, pincodes, or opt-outs.",
  },
  {
    num: "04",
    title: "Update TMS & track recovery",
    desc: "Writes confirmed actions back idempotently to the TMS and updates live recovery metrics and shipment timelines.",
  },
];

export function LandingClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    phone: "",
    monthlyOrders: "10,000 - 50,000",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submitDemoRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/demo-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Unable to submit request.");
      setSubmitted(true);
      setForm({
        name: "",
        email: "",
        company: "",
        phone: "",
        monthlyOrders: "10,000 - 50,000",
        message: "",
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 focus:outline-none">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f172a] text-sm font-bold text-white ring-1 ring-blue-500/30">
              RR
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">ReRoute AI</p>
              <p className="text-[10px] font-medium text-slate-500 -mt-0.5">by Dellivery</p>
            </div>
          </Link>

          <nav aria-label="Marketing navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#product" className="hover:text-slate-900 transition-colors">Product</a>
            <a href="#features" className="hover:text-slate-900 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">How it works</a>
            <a href="#contact" className="hover:text-slate-900 transition-colors">Contact</a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {isAuthenticated ? "Open Dashboard" : "Login"}
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setFormError(null);
                setDemoOpen(true);
              }}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              Request Demo
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenu((v) => !v)}
            className="md:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-3 text-sm">
            <a href="#product" onClick={() => setMobileMenu(false)} className="block font-medium text-slate-700">Product</a>
            <a href="#features" onClick={() => setMobileMenu(false)} className="block font-medium text-slate-700">Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenu(false)} className="block font-medium text-slate-700">How it works</a>
            <a href="#contact" onClick={() => setMobileMenu(false)} className="block font-medium text-slate-700">Contact</a>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link href={isAuthenticated ? "/dashboard" : "/login"} className="rounded-lg border border-slate-200 px-4 py-2 text-center font-medium text-slate-800">
                {isAuthenticated ? "Open Dashboard" : "Login"}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenu(false);
                  setDemoOpen(true);
                }}
                className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white"
              >
                Request Demo
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative bg-gradient-to-b from-[#081020] via-[#0f172a] to-[#0f172a] text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #2563eb 0%, transparent 45%), radial-gradient(circle at 80% 30%, #0ea5e9 0%, transparent 40%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-6 py-20 lg:py-24 grid gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-200">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              Every failed delivery deserves another chance.
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1]">
              Turn Failed Deliveries Into Successful Recoveries.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              ReRoute AI automates NDR resolution through intelligent multilingual conversations,
              helping logistics teams reduce RTO losses and recover more shipments.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={isAuthenticated ? "/dashboard" : "/login"}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors shadow-sm"
              >
                Explore Platform <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setFormError(null);
                  setDemoOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Request a Demo
              </button>
            </div>
            <div className="pt-4 flex flex-wrap gap-6 text-xs text-slate-300">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> English · Hindi · Hinglish · Tamil</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Idempotent TMS Write-backs</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> AES-256-GCM PII Protection</span>
            </div>
          </div>

          {/* Dashboard Preview Mockup */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="rounded bg-blue-500/15 border border-blue-400/30 px-2 py-0.5 text-[10px] font-medium text-blue-200">
                  Sample Demo Preview
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {[
                  { label: "Total NDRs", val: "200", accent: "text-white" },
                  { label: "Rescue Rate", val: "56.0%", accent: "text-emerald-400" },
                  { label: "Est. RTO Avoided", val: "₹19,600", accent: "text-sky-400" },
                ].map((k) => (
                  <div key={k.label} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-[11px] text-slate-400">{k.label}</p>
                    <p className={`mt-1 text-xl font-bold ${k.accent}`}>{k.val}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-slate-400 text-[11px]">
                  <span>Active WhatsApp Recovery (Hinglish)</span>
                  <span className="text-emerald-400">TMS Synced</span>
                </div>
                <div className="rounded-lg bg-slate-800/80 px-3 py-2 text-slate-200">
                  Customer: &ldquo;Kal subah delivery kar do please&rdquo;
                </div>
                <div className="rounded-lg bg-blue-600/20 border border-blue-500/30 px-3 py-2 text-blue-100">
                  ReRoute AI: Rescheduled for tomorrow (morning) · Idempotency key confirmed.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="product" className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">The Problem</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            First-attempt failures silently drain D2C margins.
          </h2>
          <p className="mt-3 text-slate-600">
            When Cash-on-Delivery orders fail on the first attempt, manual follow-ups arrive too late to stop costly Return-to-Origin freight.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: PhoneOff, title: "Failed delivery attempts", desc: "Unreachable customers, incomplete addresses, and unavailable COD cash stall last-mile runs." },
            { icon: TrendingDown, title: "High RTO costs", desc: "Every returned shipment typically costs ₹150–₹200 in two-way freight and locks up inventory." },
            { icon: AlertTriangle, title: "Manual follow-ups", desc: "Ops teams calling from spreadsheets miss peak response windows and struggle across regional languages." },
            { icon: Clock, title: "Delayed recovery", desc: "Slow updates between customer calls and the TMS leave couriers re-running bad addresses or returning parcels." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-600 border border-rose-100">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-slate-50 border-y border-slate-200 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">How It Works</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Four automated steps from NDR to next-run recovery.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.num} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <span className="text-2xl font-bold text-blue-600">{s.num}</span>
                <h3 className="mt-3 text-base font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution / Features */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">Platform Capabilities</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Built for real logistics operations — not generic chat.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 hover:border-blue-300 hover:shadow-sm transition-all">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Analytics Preview */}
      <section className="bg-[#0f172a] text-white py-20">
        <div className="mx-auto max-w-7xl px-6 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-block rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-[11px] font-medium text-amber-200">
              Sample Demo Figures — Not Live Company Metrics
            </span>
            <h2 className="text-3xl font-bold tracking-tight">
              Operational clarity across every brand, city, and language.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Track rescue percentages separately from scheduled re-attempts, monitor median resolution time,
              inspect AI extraction cost per rescued shipment, and audit every TMS write-back from a single console.
            </p>
          </div>
          <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
            {[
              { label: "Sample NDR Dataset", value: "200 Shipments", note: "Demo seed across 8 Indian cities" },
              { label: "Sample Rescue Share", value: "56.0%", note: "Rescheduled, address fixed, or prepaid" },
              { label: "Sample Median Resolution", value: "55 min", note: "Seeded demo workflow timing" },
              { label: "Sample AI Cost / Rescue", value: "₹0.03", note: "Estimated Gemini token usage in demo" },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
                <p className="text-xs text-slate-400">{m.label}</p>
                <p className="mt-2 text-3xl font-bold text-white">{m.value}</p>
                <p className="mt-1 text-[11px] text-slate-400">{m.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section id="contact" className="mx-auto max-w-7xl px-6 py-20">
        <div className="rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#13294b] to-blue-900 p-10 sm:p-14 text-center text-white shadow-xl">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Recover More Deliveries. Reduce RTO. Automate Resolution.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-2xl mx-auto">
            Connect your TMS sandbox and WhatsApp Business number to start resolving failed COD deliveries automatically.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setFormError(null);
                setDemoOpen(true);
              }}
              className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors"
            >
              Request a Demo
            </button>
            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              className="rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              {isAuthenticated ? "Go to Operations Console" : "Sign In"}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-10 grid gap-8 sm:grid-cols-4 text-xs text-slate-600">
          <div className="sm:col-span-2 space-y-2">
            <p className="text-sm font-bold text-slate-900">ReRoute AI · Dellivery</p>
            <p className="max-w-sm">Every failed delivery deserves another chance. Enterprise NDR recovery and last-mile exception orchestration.</p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Product</p>
            <ul className="space-y-1.5">
              <li><a href="#product" className="hover:text-slate-900">Overview</a></li>
              <li><a href="#features" className="hover:text-slate-900">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-slate-900">How it works</a></li>
              <li><Link href="/login" className="hover:text-slate-900">Login</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Legal &amp; Contact</p>
            <ul className="space-y-1.5">
              <li><Link href="/privacy" className="hover:text-slate-900">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-slate-900">Terms &amp; Conditions</Link></li>
              <li><a href="mailto:support@dellivery.in" className="hover:text-slate-900">support@dellivery.in</a></li>
              <li><a href="tel:+911244000000" className="hover:text-slate-900">+91 124 400 0000</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-100 py-4 text-center text-[11px] text-slate-500">
          © {year} Dellivery Logistics · ReRoute AI. All rights reserved.
        </div>
      </footer>

      {/* Request Demo Modal */}
      {demoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 id="demo-modal-title" className="text-lg font-semibold text-slate-900">Request a Demo</h2>
              <button type="button" onClick={() => setDemoOpen(false)} aria-label="Close modal" className="rounded p-1 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {submitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-900">Demo request received!</p>
                <p className="text-xs text-slate-600">Our Forward Deployed Engineering team will reach out shortly.</p>
                <button type="button" onClick={() => setDemoOpen(false)} className="mt-2 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white">
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submitDemoRequest} className="space-y-3 text-xs">
                {formError && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{formError}</p>}
                <div>
                  <label htmlFor="demo-name" className="block font-medium text-slate-700 mb-1">Full Name *</label>
                  <input id="demo-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label htmlFor="demo-email" className="block font-medium text-slate-700 mb-1">Work Email *</label>
                  <input id="demo-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                </div>
                <div>
                  <label htmlFor="demo-company" className="block font-medium text-slate-700 mb-1">Company / Brand *</label>
                  <input id="demo-company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="demo-phone" className="block font-medium text-slate-700 mb-1">Phone</label>
                    <input id="demo-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                  </div>
                  <div>
                    <label htmlFor="demo-vol" className="block font-medium text-slate-700 mb-1">Monthly COD Orders</label>
                    <select id="demo-vol" value={form.monthlyOrders} onChange={(e) => setForm({ ...form, monthlyOrders: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2">
                      <option>Under 10,000</option>
                      <option>10,000 - 50,000</option>
                      <option>50,000 - 200,000</option>
                      <option>200,000+</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="demo-msg" className="block font-medium text-slate-700 mb-1">Notes</label>
                  <textarea id="demo-msg" rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
                </div>
                <button type="submit" disabled={submitting} className="w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
