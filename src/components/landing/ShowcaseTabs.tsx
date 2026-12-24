"use client";

import React, { useState } from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  LayoutDashboard,
  MessageSquare,
  Package,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

type TabId = "dashboard" | "shipments" | "conversations" | "takeover";

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Operations Dashboard", icon: LayoutDashboard },
  { id: "shipments", label: "Shipment Tracking", icon: Package },
  { id: "conversations", label: "AI Conversations", icon: MessageSquare },
  { id: "takeover", label: "Human Takeover", icon: UserCheck },
];

export function ShowcaseTabs() {
  const [active, setActive] = useState<TabId>("dashboard");

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Platform modules"
        className="flex flex-wrap justify-center gap-2"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const isSelected = active === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-all border ${
                isSelected
                  ? "bg-blue-600/20 border-cyan-400/60 text-white shadow-[0_0_24px_-6px_rgba(0,212,255,0.45)]"
                  : "bg-[#0A1022]/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
              }`}
            >
              <Icon className={`h-4 w-4 ${isSelected ? "text-[#00D4FF]" : "text-slate-500"}`} />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="rr-glass rounded-2xl p-4 sm:p-6 shadow-2xl border border-slate-800/80">
        {/* Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-2 text-xs font-mono text-slate-500">
              reroute-ai.app / {active === "takeover" ? "human-takeover" : active}
            </span>
          </div>
          <span className="rounded-full bg-amber-500/10 border border-amber-400/25 px-2.5 py-0.5 text-[10px] font-medium text-amber-300">
            Interactive UI Preview · Sample Data
          </span>
        </div>

        {/* Tab Views */}
        {active === "dashboard" && (
          <div className="rr-msg-in space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: "Total NDRs (Sample)", val: "200", badge: "Synced" },
                { label: "Rescued Share (Sample)", val: "56.0%", badge: "+Demo" },
                { label: "Median Resolution", val: "55 min", badge: "< 2h goal" },
                { label: "Est. RTO Avoided", val: "₹19,600", badge: "@ ₹175/avg" },
              ].map((m) => (
                <div key={m.label} className="rounded-xl bg-[#050816]/80 border border-slate-800 p-4">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{m.label}</span>
                    <span className="text-[#00D4FF]">{m.badge}</span>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">{m.val}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="md:col-span-2 rounded-xl bg-[#050816]/80 border border-slate-800 p-4">
                <p className="text-xs font-medium text-slate-300 mb-3">Recovery Outcomes by Reason (Sample)</p>
                <div className="space-y-2.5 text-[11px]">
                  {[
                    { name: "Customer Not Reachable", pct: 76, color: "bg-gradient-to-r from-[#2563EB] to-[#00D4FF]" },
                    { name: "Address Issue", pct: 62, color: "bg-gradient-to-r from-[#795BFF] to-[#2563EB]" },
                    { name: "COD Not Ready", pct: 54, color: "bg-gradient-to-r from-[#00D4FF] to-emerald-400" },
                    { name: "Future Delivery Requested", pct: 84, color: "bg-gradient-to-r from-emerald-500 to-[#00D4FF]" },
                  ].map((r) => (
                    <div key={r.name}>
                      <div className="flex justify-between text-slate-400 mb-1">
                        <span>{r.name}</span>
                        <span className="text-slate-200 font-medium">{r.pct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${r.color}`} style={{ width: `${r.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-[#050816]/80 border border-slate-800 p-4 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 text-emerald-400" /> System Health
                  </p>
                  <ul className="mt-3 space-y-2 text-[11px] text-slate-400">
                    <li className="flex justify-between"><span>Supabase PostgreSQL</span><span className="text-emerald-400">Connected</span></li>
                    <li className="flex justify-between"><span>TMS Rate Limiter</span><span className="text-emerald-400">30/min</span></li>
                    <li className="flex justify-between"><span>Gemini Extractor</span><span className="text-[#00D4FF]">JSON Valid</span></li>
                    <li className="flex justify-between"><span>PII Encryption</span><span className="text-emerald-400">AES-256</span></li>
                  </ul>
                </div>
                <p className="mt-3 text-[10px] text-slate-500">Real-time health checked via /api/integrations/health</p>
              </div>
            </div>
          </div>
        )}

        {active === "shipments" && (
          <div className="rr-msg-in overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-4">AWB</th>
                  <th className="py-2.5 pr-4">Customer (Masked)</th>
                  <th className="py-2.5 pr-4">City / Brand</th>
                  <th className="py-2.5 pr-4">NDR Reason</th>
                  <th className="py-2.5 pr-4">Lang</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                {[
                  { awb: "DLVDEMO100120", cust: "Ra*** S.", city: "Pune · Wakefit", reason: "Address Issue", lang: "EN", status: "Address Updated", tone: "text-sky-300 bg-sky-500/10 border-sky-400/25" },
                  { awb: "DLVDEMO100160", cust: "Pr*** N.", city: "Pune · Plum", reason: "Not Reachable", lang: "HINGLISH", status: "Reattempt Scheduled", tone: "text-emerald-300 bg-emerald-500/10 border-emerald-400/25" },
                  { awb: "DLVDEMO100184", cust: "Ka*** M.", city: "Chennai · boAt", reason: "COD Not Ready", lang: "TA", status: "Prepaid", tone: "text-violet-300 bg-violet-500/10 border-violet-400/25" },
                  { awb: "DLVDEMO100192", cust: "Am*** P.", city: "Mumbai · Snitch", reason: "Customer Refused", lang: "HI", status: "RTO Confirmed", tone: "text-rose-300 bg-rose-500/10 border-rose-400/25" },
                ].map((r) => (
                  <tr key={r.awb} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 pr-4 font-mono text-[#00D4FF]">{r.awb}</td>
                    <td className="py-3 pr-4">{r.cust}</td>
                    <td className="py-3 pr-4 text-slate-400">{r.city}</td>
                    <td className="py-3 pr-4">{r.reason}</td>
                    <td className="py-3 pr-4 font-mono text-[10px] text-slate-400">{r.lang}</td>
                    <td className="py-3">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${r.tone}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {active === "conversations" && (
          <div className="rr-msg-in grid gap-4 md:grid-cols-12">
            <div className="md:col-span-4 rounded-xl bg-[#050816]/80 border border-slate-800 p-3 space-y-2">
              {[
                { name: "Priya N.", awb: "DLVDEMO100160", lang: "HINGLISH", preview: "Kal subah delivery kar do", active: true },
                { name: "Karthik S.", awb: "DLVDEMO100184", lang: "TA", preview: "ஆன்லைன் Prepaid இணைப்பு...", active: false },
                { name: "Amit P.", awb: "DLVDEMO100192", lang: "HI", preview: "कृपया ऑर्डर रद्द कर दें।", active: false },
              ].map((c) => (
                <div
                  key={c.awb}
                  className={`rounded-lg p-3 border text-xs ${
                    c.active ? "bg-blue-600/15 border-cyan-400/40" : "bg-slate-900/50 border-slate-800"
                  }`}
                >
                  <div className="flex justify-between font-medium text-white">
                    <span>{c.name}</span>
                    <span className="text-[10px] text-[#00D4FF]">{c.lang}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">{c.awb}</p>
                  <p className="text-[11px] text-slate-300 truncate mt-1">{c.preview}</p>
                </div>
              ))}
            </div>
            <div className="md:col-span-8 rounded-xl bg-[#050816]/80 border border-slate-800 p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2 text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                <Bot className="h-4 w-4 text-[#00D4FF]" />
                <span>Deterministic Orchestrator + Gemini Intent Extraction</span>
              </div>
              <div className="rounded-xl bg-slate-800/80 border border-slate-700/60 p-3 max-w-[82%] text-slate-200">
                Customer: &ldquo;Kal subah delivery kar do please.&rdquo;
              </div>
              <div className="rounded-xl bg-blue-600/15 border border-blue-500/30 p-3 max-w-[85%] ml-auto text-blue-100">
                <p className="text-[10px] font-mono text-[#00D4FF] mb-1">
                  intent: &quot;schedule_reattempt&quot; · language: &quot;hinglish&quot; · slot: &quot;morning&quot;
                </p>
                ReRoute AI: &ldquo;Aapka order tomorrow morning ke liye reschedule ho gaya hai. Dhanyavaad!&rdquo;
              </div>
              <div className="flex items-center gap-2 text-[11px] text-emerald-400 pt-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Idempotency-Key persisted · TMS write-back confirmed (sample)
              </div>
            </div>
          </div>
        )}

        {active === "takeover" && (
          <div className="rr-msg-in grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-[#050816]/80 border border-violet-500/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">DLVDEMO100147 · Wakefit</span>
                <span className="rounded-full bg-violet-500/20 border border-violet-400/40 px-2.5 py-0.5 text-[10px] font-medium text-violet-200">
                  AI Paused · Human Takeover
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Escalation reason: Customer requested a human executive (low confidence fallback).
              </p>
              <div className="rounded-lg bg-amber-500/10 border border-amber-400/25 p-2.5 text-[11px] text-amber-200">
                Internal Note (not sent to customer): Verify alternate landmark with hub lead before re-attempt.
              </div>
            </div>
            <div className="rounded-xl bg-[#050816]/80 border border-slate-800 p-4 space-y-2.5 text-xs">
              <p className="font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Built-In Safety Guarantees
              </p>
              <ul className="space-y-2 text-slate-300 text-[11px]">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> AI replies halt immediately during human takeover.</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> STOP opt-out suppresses all automated and manual sends.</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> Full operator assignment and audit timeline persisted.</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
