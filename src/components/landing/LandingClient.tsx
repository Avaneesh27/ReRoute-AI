"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Globe,
  Headset,
  MapPin,
  Menu,
  MessageCircle,
  PhoneOff,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { ShowcaseTabs } from "./ShowcaseTabs";
import { LanguageChatShowcase } from "./LanguageChatShowcase";
import { AnalyticsShowcase } from "./AnalyticsShowcase";

const CAPABILITIES = [
  {
    icon: Zap,
    title: "AI-Powered NDR Detection",
    desc: "Ingests failed delivery events from your TMS with automatic deduplication and rate-limited polling.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Business Integration",
    desc: "Connects via Meta WhatsApp Business Cloud API with verified webhooks and delivery receipts.",
  },
  {
    icon: Globe,
    title: "Multilingual AI Intelligence",
    desc: "Understands English, Hindi, Hinglish, and Tamil — including native scripts and Romanized replies.",
  },
  {
    icon: MapPin,
    title: "Smart Address Correction",
    desc: "Captures flat number, street, and landmark while validating 6-digit pincode serviceability first.",
  },
  {
    icon: CalendarClock,
    title: "Intelligent Delivery Rescheduling",
    desc: "Validates preferred delivery slots within allowed IST windows while excluding Sundays automatically.",
  },
  {
    icon: CreditCard,
    title: "COD-to-Prepaid Conversion",
    desc: "Switches cash-unready orders to prepaid using official TMS links — zero unauthorized discounts.",
  },
  {
    icon: RefreshCw,
    title: "Idempotent TMS Synchronization",
    desc: "Deterministic idempotency keys and exponential backoff prevent duplicate courier bookings.",
  },
  {
    icon: Headset,
    title: "Human Takeover Console",
    desc: "Three-panel operator inbox with pause/resume AI controls, internal notes, and STOP compliance.",
  },
];

const WORKFLOW_STAGES = [
  {
    num: "01",
    title: "Detect",
    icon: Radio,
    desc: "Identify failed deliveries through paginated TMS event ingestion with automatic deduplication.",
  },
  {
    num: "02",
    title: "Connect",
    icon: MessageCircle,
    desc: "Contact customers through WhatsApp in their preferred language with brand-safe templates.",
  },
  {
    num: "03",
    title: "Resolve",
    icon: Sparkles,
    desc: "Use AI intent extraction and deterministic rules to collect addresses, slots, or payment mode.",
  },
  {
    num: "04",
    title: "Recover",
    icon: Truck,
    desc: "Confirm actions and synchronize validated outcomes idempotently back to the TMS.",
  },
];

function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [visible, setVisible] = useState(false);
  const ref = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={`rr-reveal ${visible ? "rr-visible" : ""} ${className}`}>
      {children}
    </div>
  );
}

export function LandingClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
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

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStage((prev) => (prev + 1) % WORKFLOW_STAGES.length);
    }, 3400);
    return () => clearInterval(timer);
  }, []);

  const openDemo = () => {
    setSubmitted(false);
    setFormError(null);
    setDemoOpen(true);
  };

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
    <div className="min-h-screen bg-[#050816] text-[#F8FAFC] overflow-x-clip">
      {/* Floating Futuristic Navbar */}
      <div className="sticky top-0 z-40 px-4 pt-3">
        <header className="mx-auto max-w-7xl rounded-2xl border border-slate-700/50 bg-[#0A1022]/75 backdrop-blur-xl shadow-[0_12px_40px_-20px_rgba(0,0,0,0.8)]">
          <div className="px-5 py-3 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5 focus:outline-none group">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#00D4FF] text-xs font-extrabold text-white shadow-[0_0_20px_-4px_rgba(0,212,255,0.75)]">
                RR
              </div>
              <div>
                <p className="text-sm font-bold tracking-tight text-white leading-none">ReRoute AI</p>
                <p className="text-[10px] text-slate-400 mt-0.5">by Dellivery</p>
              </div>
            </Link>

            <nav aria-label="Primary marketing navigation" className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300">
              <a href="#product" className="hover:text-[#00D4FF] transition-colors">Product</a>
              <a href="#features" className="hover:text-[#00D4FF] transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-[#00D4FF] transition-colors">How It Works</a>
              <a href="#contact" className="hover:text-[#00D4FF] transition-colors">Contact</a>
            </nav>

            <div className="hidden md:flex items-center gap-2.5">
              <Link
                href={isAuthenticated ? "/dashboard" : "/login"}
                className="rounded-lg px-3.5 py-2 text-xs font-medium text-slate-200 border border-slate-700/70 hover:border-slate-500 hover:bg-white/5 transition-all"
              >
                {isAuthenticated ? "Dashboard" : "Login"}
              </Link>
              <button
                type="button"
                onClick={openDemo}
                className="rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_22px_-6px_rgba(0,212,255,0.7)] hover:opacity-95 transition-opacity"
              >
                Request Demo
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              className="md:hidden rounded-lg p-2 text-slate-200 hover:bg-white/10"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenu}
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {mobileMenu && (
            <div className="md:hidden border-t border-slate-800 px-5 py-4 space-y-3 text-sm bg-[#0A1022]/95 rounded-b-2xl">
              <a href="#product" onClick={() => setMobileMenu(false)} className="block text-slate-200 hover:text-[#00D4FF]">Product</a>
              <a href="#features" onClick={() => setMobileMenu(false)} className="block text-slate-200 hover:text-[#00D4FF]">Features</a>
              <a href="#how-it-works" onClick={() => setMobileMenu(false)} className="block text-slate-200 hover:text-[#00D4FF]">How It Works</a>
              <a href="#contact" onClick={() => setMobileMenu(false)} className="block text-slate-200 hover:text-[#00D4FF]">Contact</a>
              <div className="pt-2 border-t border-slate-800 flex flex-col gap-2">
                <Link href={isAuthenticated ? "/dashboard" : "/login"} className="rounded-lg border border-slate-700 px-4 py-2 text-center text-xs font-medium text-white">
                  {isAuthenticated ? "Open Dashboard" : "Login"}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenu(false);
                    openDemo();
                  }}
                  className="rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-4 py-2 text-xs font-semibold text-white"
                >
                  Request Demo
                </button>
              </div>
            </div>
          )}
        </header>
      </div>

      {/* HERO SECTION */}
      <section className="relative flex items-center overflow-hidden min-h-[560px] lg:min-h-[640px]">
        {/* Fine grid + ambient radial lighting */}
        <div aria-hidden="true" className="absolute inset-0 rr-grid-bg opacity-80" />
        <div
          aria-hidden="true"
          className="absolute -top-40 -left-32 h-[540px] w-[540px] rounded-full bg-[#2563EB]/20 blur-[130px] rr-animate-pulse-glow"
        />
        <div
          aria-hidden="true"
          className="absolute top-16 -right-40 h-[500px] w-[500px] rounded-full bg-[#00D4FF]/15 blur-[130px] rr-animate-pulse-glow"
          style={{ animationDelay: "1.6s" }}
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-1/3 h-[380px] w-[380px] rounded-full bg-[#795BFF]/15 blur-[130px]"
        />

        {/* Faint Connected Logistics Network SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 720"
          preserveAspectRatio="xMidYMid slice"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        >
          <g fill="none" stroke="#00D4FF" strokeWidth="1" strokeDasharray="6 8" className="rr-animate-dash">
            <path d="M120 560 Q 420 260 720 340 T 1300 200" />
            <path d="M220 180 Q 520 400 840 240 T 1360 480" stroke="#795BFF" />
            <path d="M40 360 Q 380 480 680 180 T 1180 560" stroke="#2563EB" />
          </g>
          {[
            [120, 560], [420, 320], [720, 340], [1040, 260], [1300, 200],
            [220, 180], [560, 330], [840, 240], [1160, 400],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="3.5" fill={idx % 2 === 0 ? "#00D4FF" : "#795BFF"} />
          ))}
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-10 pb-14 sm:pt-12 sm:pb-16 lg:pt-[72px] lg:pb-[72px] grid gap-10 lg:gap-12 lg:grid-cols-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 min-w-0 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#00D4FF]">
              <Sparkles className="h-3.5 w-3.5" />
              INTELLIGENT LOGISTICS RECOVERY PLATFORM
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-white">
              Every Failed Delivery.{" "}
              <span className="bg-gradient-to-r from-[#2563EB] via-[#00D4FF] to-[#795BFF] bg-clip-text text-transparent rr-animate-gradient">
                A Smarter Second Chance.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl">
              Meet the AI recovery engine that turns failed delivery attempts into successful
              deliveries through intelligent, multilingual customer conversations.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={isAuthenticated ? "/dashboard" : "/login"}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_30px_-8px_rgba(0,212,255,0.7)] hover:opacity-95 transition-opacity"
              >
                Explore Platform <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={openDemo}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0D1730]/70 px-6 py-3 text-sm font-semibold text-slate-100 hover:border-cyan-400/50 hover:bg-[#0D1730] transition-all"
              >
                Request a Demo
              </button>
            </div>

            <div className="pt-4 flex flex-wrap gap-x-6 gap-y-2.5 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#00D4FF]" />
                English, Hindi, Hinglish &amp; Tamil
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#00D4FF]" />
                Intelligent recovery automation
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#00D4FF]" />
                Idempotent TMS synchronization
              </span>
            </div>
          </div>

          {/* Right Live Operations Preview */}
          <div className="lg:col-span-6 min-w-0 rr-animate-float">
            <div className="rr-glass rounded-2xl p-4 sm:p-5 border border-cyan-400/20 shadow-[0_25px_70px_-20px_rgba(37,99,235,0.45)]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-semibold text-white">ReRoute Command Center</span>
                </div>
                <span className="rounded-full bg-amber-500/10 border border-amber-400/30 px-2.5 py-0.5 text-[10px] font-medium text-amber-200">
                  Sample Demo Preview
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                {[
                  { label: "Total NDRs", val: "200", color: "text-white" },
                  { label: "Recovery Rate", val: "56.0%", color: "text-emerald-400" },
                  { label: "Est. RTO Avoided", val: "₹19.6k", color: "text-[#00D4FF]" },
                  { label: "Active AI Chats", val: "58", color: "text-[#795BFF]" },
                ].map((k) => (
                  <div key={k.label} className="rounded-xl bg-[#050816]/90 border border-slate-800/90 p-3">
                    <p className="text-[10px] text-slate-400">{k.label}</p>
                    <p className={`mt-1 text-lg font-bold ${k.color}`}>{k.val}</p>
                  </div>
                ))}
              </div>

              {/* Animated WhatsApp Preview */}
              <div className="rounded-xl bg-[#050816]/90 border border-slate-800 p-4 space-y-2.5 text-xs mb-3">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp AI Recovery · Hinglish
                  </span>
                  <span className="font-mono text-slate-500">DLVDEMO100160</span>
                </div>
                <div className="rr-msg-in rounded-xl rounded-tl-sm bg-[#0D1730] border border-slate-700/80 px-3.5 py-2 max-w-[85%] text-slate-100">
                  Customer: &ldquo;Kal subah delivery kar do please.&rdquo;
                </div>
                <div
                  className="rr-msg-in rounded-xl rounded-tr-sm bg-[#2563EB]/25 border border-cyan-400/35 px-3.5 py-2 max-w-[90%] ml-auto text-cyan-50"
                  style={{ animationDelay: "80ms" }}
                >
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#00D4FF] mb-0.5 font-medium">
                    <Bot className="h-3 w-3" /> ReRoute AI
                  </span>
                  <p>&ldquo;Your delivery has been rescheduled for tomorrow morning.&rdquo;</p>
                </div>
              </div>

              {/* Shipment & TMS Sync Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-400/25 px-3.5 py-2 text-[11px]">
                <span className="flex items-center gap-2 text-emerald-300 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Shipment Status: Reattempt Scheduled
                </span>
                <span className="font-mono text-[10px] text-emerald-200/80">
                  TMS Synced (Sample)
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM SECTION */}
      <section id="product" className="relative bg-[#0A1022] border-y border-slate-800/80 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                The Last-Mile Challenge
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Failed Deliveries Shouldn&apos;t Mean Lost Revenue.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#94A3B8]">
                First-attempt delivery exceptions pile up fast across Cash-on-Delivery networks. Manual recovery slows down operations and lets preventable returns slip through.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: PhoneOff,
                metric: "01",
                title: "Failed first attempts",
                desc: "Unreachable phone numbers, incomplete addresses, closed premises, or unavailable cash interrupt last-mile runs.",
                accent: "from-rose-500/30 to-transparent",
                iconTone: "text-rose-400 bg-rose-500/10 border-rose-400/25",
              },
              {
                icon: HeadIcon,
                metric: "02",
                title: "Manual customer follow-ups",
                desc: "Calling customers from spreadsheets struggles with scale, regional language diversity, and delayed updates to the courier app.",
                accent: "from-amber-500/30 to-transparent",
                iconTone: "text-amber-400 bg-amber-500/10 border-amber-400/25",
              },
              {
                icon: TrendingDown,
                metric: "03",
                title: "Expensive return-to-origin shipments",
                desc: "Unresolved NDRs turn into two-way return freight, locked inventory, and avoidable brand churn across D2C catalogs.",
                accent: "from-[#795BFF]/30 to-transparent",
                iconTone: "text-violet-300 bg-violet-500/10 border-violet-400/25",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title}>
                  <div className="rr-glass rr-glass-hover relative h-full rounded-2xl p-6 overflow-hidden">
                    <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${item.accent}`} />
                    <div className="flex items-center justify-between mb-5">
                      <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${item.iconTone}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs text-slate-500">{item.metric}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">{item.desc}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — INTERACTIVE 4-STAGE TIMELINE */}
      <section id="how-it-works" className="relative py-24 overflow-hidden">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                Autonomous Workflow
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                From Failed Attempt to Successful Recovery.
              </h2>
            </div>
          </Reveal>

          <div className="mt-14 relative">
            {/* Desktop connecting line */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-11 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-[#2563EB]/40 via-[#00D4FF]/60 to-[#795BFF]/40"
            />
            {/* Mobile vertical line */}
            <div
              aria-hidden="true"
              className="lg:hidden absolute top-6 bottom-6 left-7 w-px bg-gradient-to-b from-[#2563EB]/40 via-[#00D4FF]/60 to-[#795BFF]/40"
            />

            <div className="grid gap-6 lg:grid-cols-4">
              {WORKFLOW_STAGES.map((stage, idx) => {
                const Icon = stage.icon;
                const active = activeStage === idx;
                return (
                  <button
                    key={stage.num}
                    type="button"
                    onClick={() => setActiveStage(idx)}
                    className={`relative text-left pl-16 lg:pl-0 flex lg:flex-col lg:items-center lg:text-center gap-4 group transition-all`}
                  >
                    <div
                      className={`absolute left-2 lg:static flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-all duration-300 z-10 ${
                        active
                          ? "bg-gradient-to-br from-[#2563EB] to-[#00D4FF] border-cyan-300/70 text-white shadow-[0_0_28px_-4px_rgba(0,212,255,0.75)] scale-105"
                          : "bg-[#0D1730] border-slate-700 text-slate-400 group-hover:border-cyan-400/50 group-hover:text-white"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div
                      className={`w-full rounded-2xl p-5 border transition-all duration-300 ${
                        active
                          ? "rr-glass border-cyan-400/45 shadow-[0_12px_36px_-18px_rgba(0,212,255,0.45)]"
                          : "bg-[#0A1022]/60 border-slate-800/80 hover:border-slate-700"
                      }`}
                    >
                      <span className={`font-mono text-xs font-semibold ${active ? "text-[#00D4FF]" : "text-slate-500"}`}>
                        {stage.num} — {stage.title}
                      </span>
                      <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">{stage.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM CAPABILITIES — 8 DARK GLASS CARDS */}
      <section id="features" className="relative bg-[#0A1022] border-y border-slate-800/80 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                Platform Capabilities
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Enterprise Recovery Infrastructure, Built End-to-End.
              </h2>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((c, idx) => {
              const Icon = c.icon;
              return (
                <Reveal key={c.title} className="h-full">
                  <div className="rr-glass rr-glass-hover group relative h-full rounded-2xl p-6 flex flex-col overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#2563EB] via-[#00D4FF] to-[#795BFF] opacity-40 group-hover:opacity-100 transition-opacity"
                    />
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 border border-blue-400/25 text-[#00D4FF] group-hover:bg-cyan-400/15 transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-white">{c.title}</h3>
                    <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed flex-1">{c.desc}</p>
                    <span className="mt-4 font-mono text-[10px] text-slate-600 group-hover:text-[#00D4FF]/80 transition-colors">
                      MODULE 0{idx + 1}
                    </span>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRODUCT SHOWCASE TABS */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal>
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
                Product Showcase
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Explore the Operations Command Center.
              </h2>
              <p className="mt-2 text-sm text-[#94A3B8]">
                Switch between modules to preview the actual workflows available inside ReRoute AI.
              </p>
            </div>
          </Reveal>
          <ShowcaseTabs />
        </div>
      </section>

      {/* AI CONVERSATION SHOWCASE */}
      <section className="bg-[#0A1022] border-y border-slate-800/80 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <LanguageChatShowcase />
        </div>
      </section>

      {/* ANALYTICS SECTION */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <AnalyticsShowcase />
        </div>
      </section>

      {/* FINAL CTA */}
      <section id="contact" className="mx-auto max-w-7xl px-6 pb-24">
        <div className="relative rounded-3xl overflow-hidden border border-indigo-400/25 bg-gradient-to-br from-[#0A1438] via-[#121F52] to-[#281C5C] px-8 py-16 sm:px-14 sm:py-20 text-center shadow-2xl">
          {/* Glowing orbital background */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 600"
            className="absolute inset-0 m-auto h-[560px] w-[560px] opacity-20 rr-animate-orbit pointer-events-none"
          >
            <circle cx="300" cy="300" r="210" fill="none" stroke="#00D4FF" strokeWidth="1" strokeDasharray="8 10" />
            <circle cx="300" cy="300" r="145" fill="none" stroke="#795BFF" strokeWidth="1" strokeDasharray="5 7" />
            <circle cx="510" cy="300" r="5" fill="#00D4FF" />
            <circle cx="155" cy="300" r="4" fill="#795BFF" />
          </svg>

          <div className="relative max-w-2xl mx-auto space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-[11px] font-medium text-cyan-200">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00D4FF]" />
              Enterprise Ready · Secure &amp; Idempotent
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
              Recover More Deliveries.{" "}
              <span className="bg-gradient-to-r from-[#00D4FF] to-[#795BFF] bg-clip-text text-transparent">
                Build a Smarter Logistics Operation.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Connect your TMS and WhatsApp Business platform to start automating NDR recovery.
            </p>
            <div className="pt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={openDemo}
                className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#050816] hover:bg-cyan-50 transition-colors shadow-lg"
              >
                Request a Demo
              </button>
              <Link
                href={isAuthenticated ? "/dashboard" : "/login"}
                className="rounded-xl border border-white/30 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                {isAuthenticated ? "Open Console" : "Sign In"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* DARK FOOTER */}
      <footer className="border-t border-slate-800/90 bg-[#050816]">
        <div className="mx-auto max-w-7xl px-6 py-12 grid gap-8 sm:grid-cols-4 text-xs text-slate-400">
          <div className="sm:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#00D4FF] text-[11px] font-bold text-white">
                RR
              </div>
              <span className="text-sm font-bold text-white">ReRoute AI · Dellivery</span>
            </div>
            <p className="max-w-sm leading-relaxed">
              Every failed delivery deserves another chance. Intelligent, multilingual NDR recovery with idempotent TMS write-backs and human takeover.
            </p>
          </div>
          <div className="space-y-2.5">
            <p className="font-semibold text-white">Platform</p>
            <ul className="space-y-2">
              <li><a href="#product" className="hover:text-[#00D4FF] transition-colors">Product</a></li>
              <li><a href="#features" className="hover:text-[#00D4FF] transition-colors">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-[#00D4FF] transition-colors">How It Works</a></li>
              <li><Link href="/login" className="hover:text-[#00D4FF] transition-colors">Login</Link></li>
            </ul>
          </div>
          <div className="space-y-2.5">
            <p className="font-semibold text-white">Contact &amp; Legal</p>
            <ul className="space-y-2">
              <li><a href="mailto:support@dellivery.in" className="hover:text-[#00D4FF] transition-colors">support@dellivery.in</a></li>
              <li><a href="tel:+911244000000" className="hover:text-[#00D4FF] transition-colors">+91 124 400 0000</a></li>
              <li><Link href="/privacy" className="hover:text-[#00D4FF] transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#00D4FF] transition-colors">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-900 py-5 text-center text-[11px] text-slate-500">
          © {year} Dellivery Logistics · ReRoute AI. All rights reserved.
        </div>
      </footer>

      {/* REQUEST DEMO MODAL */}
      {demoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050816]/80 backdrop-blur-sm p-4"
        >
          <div className="rr-glass w-full max-w-md rounded-2xl border border-slate-700/80 p-6 shadow-2xl text-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h2 id="demo-modal-title" className="text-lg font-semibold text-white">Request a Demo</h2>
              <button
                type="button"
                onClick={() => setDemoOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {submitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
                <p className="text-sm font-semibold text-white">Demo request received!</p>
                <p className="text-xs text-slate-400">
                  Our Forward Deployed Engineering team will reach out shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setDemoOpen(false)}
                  className="mt-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] px-5 py-2 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitDemoRequest} className="space-y-3 text-xs">
                {formError && (
                  <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-rose-200">
                    {formError}
                  </p>
                )}
                <div>
                  <label htmlFor="demo-name" className="block font-medium text-slate-300 mb-1">Full Name *</label>
                  <input id="demo-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-[#050816] px-3 py-2 text-white focus:border-[#00D4FF] focus:outline-none" />
                </div>
                <div>
                  <label htmlFor="demo-email" className="block font-medium text-slate-300 mb-1">Work Email *</label>
                  <input id="demo-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-[#050816] px-3 py-2 text-white focus:border-[#00D4FF] focus:outline-none" />
                </div>
                <div>
                  <label htmlFor="demo-company" className="block font-medium text-slate-300 mb-1">Company / Brand *</label>
                  <input id="demo-company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-[#050816] px-3 py-2 text-white focus:border-[#00D4FF] focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="demo-phone" className="block font-medium text-slate-300 mb-1">Phone</label>
                    <input id="demo-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-[#050816] px-3 py-2 text-white focus:border-[#00D4FF] focus:outline-none" />
                  </div>
                  <div>
                    <label htmlFor="demo-vol" className="block font-medium text-slate-300 mb-1">Monthly COD Orders</label>
                    <select id="demo-vol" value={form.monthlyOrders} onChange={(e) => setForm({ ...form, monthlyOrders: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-[#050816] px-2.5 py-2 text-white focus:border-[#00D4FF] focus:outline-none">
                      <option>Under 10,000</option>
                      <option>10,000 - 50,000</option>
                      <option>50,000 - 200,000</option>
                      <option>200,000+</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="demo-msg" className="block font-medium text-slate-300 mb-1">Notes</label>
                  <textarea id="demo-msg" rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-[#050816] px-3 py-2 text-white focus:border-[#00D4FF] focus:outline-none" />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-gradient-to-r from-[#2563EB] to-[#00D4FF] py-2.5 font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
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

// Small local alias to keep Problem section crisp
function HeadIcon({ className }: { className?: string }) {
  return <Headset className={className} />;
}
