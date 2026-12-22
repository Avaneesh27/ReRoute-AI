"use client";

import React, { useEffect, useState } from "react";
import { Save, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface BrandConfigRow {
  id: string;
  brandName: string;
  tone: string;
  supportedLanguages: string[];
  allowedActions: string[];
}

export default function SettingsPage() {
  const [brands, setBrands] = useState<BrandConfigRow[]>([]);
  const [brandName, setBrandName] = useState("Wakefit");
  const [tone, setTone] = useState<"polite_professional" | "friendly_warm" | "concise_formal">("polite_professional");
  const [health, setHealth] = useState<{ status: string; database: string } | null>(null);
  const [saved, setSaved] = useState(false);

  const load = async () => {
    const [bRes, hRes] = await Promise.all([
      fetch("/api/settings/brands", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/health", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ status: "degraded", database: "unavailable" })),
    ]);
    setBrands(bRes.items ?? []);
    setHealth(hRes);
  };

  useEffect(() => {
    void load();
  }, []);

  const saveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const res = await fetch("/api/settings/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandName,
        tone,
        supportedLanguages: ["en", "hi", "hinglish", "ta"],
        allowedActions: ["reattempt", "address_update", "prepaid", "rto"],
        lowConfidenceThreshold: 0.6,
        maxReminders: 1,
      }),
    });
    if (res.ok) {
      setSaved(true);
      await load();
    }
  };

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Brand Configuration & System Health</h1>
        <p className="text-sm text-slate-500">Database-backed brand rules, tone, and operational health checks.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveBrand} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Configure Brand Policy</h2>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Brand Name</label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Communication Tone</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as typeof tone)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="polite_professional">Polite & Professional</option>
              <option value="friendly_warm">Friendly & Warm</option>
              <option value="concise_formal">Concise & Formal</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Save className="h-3.5 w-3.5" /> Save Brand Config
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Saved
              </span>
            )}
          </div>
        </form>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">System Health</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Service Status</dt>
                <dd className="font-medium text-slate-900">{health?.status ?? "checking..."}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Supabase PostgreSQL</dt>
                <dd className="font-medium text-slate-900">{health?.database ?? "checking..."}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Configured Brands ({brands.length})</h2>
            {brands.length === 0 ? (
              <p className="text-xs text-slate-400">No brand overrides saved yet. Default pilot rules apply.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {brands.map((b) => (
                  <li key={b.id} className="flex justify-between rounded-lg border border-slate-100 p-2.5">
                    <span className="font-medium text-slate-800">{b.brandName}</span>
                    <span className="text-slate-500">{b.tone}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
