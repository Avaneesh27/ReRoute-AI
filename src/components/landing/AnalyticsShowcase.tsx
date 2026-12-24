"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, IndianRupee, Clock, CheckCircle2, Cpu } from "lucide-react";

function AnimatedNumber({ target, suffix = "", prefix = "" }: { target: number; suffix?: string; prefix?: string }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    const duration = 900;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return (
    <span>
      {prefix}
      {val.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

export function AnalyticsShowcase() {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
            Logistics Analytics
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Measure Every Recovery. Prove Every Rupee Saved.
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Track scheduled re-attempts, confirmed rescues, language mix, median resolution time, and AI token cost per shipment.
          </p>
        </div>
        <span className="rounded-full bg-amber-500/10 border border-amber-400/30 px-3.5 py-1 text-[11px] font-medium text-amber-200">
          Sample / Demo Data Only — Not Live Dellivery Metrics
        </span>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Sample Demo NDRs", icon: ArrowUpRight, el: <AnimatedNumber target={200} />, note: "Seeded across 8 cities" },
          { label: "Sample Rescue Share", icon: CheckCircle2, el: <AnimatedNumber target={56} suffix="%" />, note: "Reattempt, address, or prepaid" },
          { label: "Sample Est. RTO Avoided", icon: IndianRupee, el: <AnimatedNumber target={19600} prefix="₹" />, note: "Illustrative @ ₹175 avg freight" },
          { label: "Sample Median Resolution", icon: Clock, el: <AnimatedNumber target={55} suffix=" min" />, note: "Demo workflow timestamp delta" },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rr-glass rr-glass-hover rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{k.label}</span>
                <Icon className="h-4 w-4 text-[#00D4FF]" />
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-white">{k.el}</p>
              <p className="mt-1 text-[11px] text-slate-500">{k.note}</p>
            </div>
          );
        })}
      </div>

      {/* Glowing Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rr-glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Recovery Trajectory (Sample Trend)</h3>
            <span className="text-[11px] text-[#00D4FF] font-mono">DEMO SERIES</span>
          </div>
          <svg viewBox="0 0 600 200" className="w-full h-48 overflow-visible" role="img" aria-label="Sample recovery trend chart">
            <defs>
              <linearGradient id="rrLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="50%" stopColor="#00D4FF" />
                <stop offset="100%" stopColor="#795BFF" />
              </linearGradient>
              <linearGradient id="rrAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#00D4FF" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[40, 90, 140, 190].map((y) => (
              <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="rgba(148,163,184,0.12)" strokeDasharray="4 6" />
            ))}
            <path
              d="M0,155 C60,145 100,115 160,120 C220,125 270,82 340,76 C410,70 460,48 530,40 L600,32 L600,190 L0,190 Z"
              fill="url(#rrAreaGrad)"
            />
            <path
              d="M0,155 C60,145 100,115 160,120 C220,125 270,82 340,76 C410,70 460,48 530,40 L600,32"
              fill="none"
              stroke="url(#rrLineGrad)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {[
              [0, 155],
              [160, 120],
              [340, 76],
              [530, 40],
              [600, 32],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="4.5" fill="#00D4FF" stroke="#050816" strokeWidth="2" />
            ))}
          </svg>
        </div>

        <div className="lg:col-span-5 rr-glass rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">AI Efficiency Snapshot (Sample)</h3>
              <Cpu className="h-4 w-4 text-[#795BFF]" />
            </div>
            <div className="space-y-4 text-xs">
              {[
                { label: "Language Distribution — English / Hinglish", val: 72, bar: "from-[#2563EB] to-[#00D4FF]" },
                { label: "Language Distribution — Hindi / Tamil", val: 28, bar: "from-[#795BFF] to-[#00D4FF]" },
                { label: "STOP Compliance (Simulated 200 Convs)", val: 100, bar: "from-emerald-400 to-[#00D4FF]" },
                { label: "Address & Slot Parsing (Mock Eval)", val: 100, bar: "from-[#00D4FF] to-[#2563EB]" },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-slate-300 mb-1.5">
                    <span>{item.label}</span>
                    <span className="font-mono text-white">{item.val}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full rounded-full bg-gradient-to-r ${item.bar}`} style={{ width: `${item.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-5 text-[11px] text-slate-500 border-t border-slate-800 pt-3">
            Live workspace metrics are calculated dynamically from Supabase PostgreSQL once authenticated.
          </p>
        </div>
      </div>
    </div>
  );
}
