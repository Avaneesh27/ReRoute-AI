"use client";

import React, { useEffect, useState } from "react";
import { Save, CheckCircle2, RefreshCw, AlertTriangle, MessageCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface BrandConfigRow {
  id: string;
  brandName: string;
  tone: string;
  supportedLanguages: string[];
  allowedActions: string[];
}

interface IntegrationHealth {
  supabase: { status: string; detail: string; missingVars: string[] };
  tms: { status: string; detail: string; missingVars: string[] };
  gemini: { status: string; detail: string; missingVars: string[] };
  whatsapp: {
    status: string;
    detail: string;
    displayPhone: string | null;
    webhookVerified: boolean;
    phoneNumberId: string;
    businessAccountId: string;
    sandboxTestPhone: string;
    hasAccessToken: boolean;
    missingVars: string[];
  };
}

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    connected: "bg-emerald-50 text-emerald-700 border-emerald-200",
    not_configured: "bg-amber-50 text-amber-800 border-amber-200",
    auth_failed: "bg-rose-50 text-rose-700 border-rose-200",
    webhook_not_verified: "bg-amber-50 text-amber-800 border-amber-200",
    error: "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${styles[status] ?? styles.error}`}>
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function SettingsPage() {
  const [brands, setBrands] = useState<BrandConfigRow[]>([]);
  const [brandName, setBrandName] = useState("Wakefit");
  const [tone, setTone] = useState<"polite_professional" | "friendly_warm" | "concise_formal">("polite_professional");
  const [maxReminders, setMaxReminders] = useState(1);
  const [health, setHealth] = useState<IntegrationHealth | null>(null);
  const [savedBrand, setSavedBrand] = useState(false);

  // WhatsApp onboarding state
  const [waPhoneId, setWaPhoneId] = useState("");
  const [waWabaId, setWaWabaId] = useState("");
  const [waAccessToken, setWaAccessToken] = useState("");
  const [waVerifyToken, setWaVerifyToken] = useState("");
  const [waSandboxPhone, setWaSandboxPhone] = useState("");
  const [waMsg, setWaMsg] = useState<string | null>(null);
  const [testingWa, setTestingWa] = useState(false);

  const load = async () => {
    const [bRes, hRes] = await Promise.all([
      fetch("/api/settings/brands", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/integrations/health", { cache: "no-store" }).then((r) => r.json()).catch(() => null),
    ]);
    setBrands(bRes.items ?? []);
    if (hRes) {
      setHealth(hRes);
      setWaPhoneId(hRes.whatsapp?.phoneNumberId ?? "");
      setWaWabaId(hRes.whatsapp?.businessAccountId ?? "");
      setWaSandboxPhone(hRes.whatsapp?.sandboxTestPhone ?? "");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedBrand(false);
    const res = await fetch("/api/settings/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brandName,
        tone,
        supportedLanguages: ["en", "hi", "hinglish", "ta"],
        allowedActions: ["reattempt", "address_update", "prepaid", "rto"],
        lowConfidenceThreshold: 0.6,
        maxReminders,
      }),
    });
    if (res.ok) {
      setSavedBrand(true);
      await load();
    }
  };

  const saveWhatsAppConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setWaMsg(null);
    setTestingWa(true);
    try {
      const res = await fetch("/api/integrations/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "whatsapp",
          phoneNumberId: waPhoneId,
          businessAccountId: waWabaId,
          accessToken: waAccessToken || undefined,
          verifyToken: waVerifyToken || undefined,
          sandboxTestPhone: waSandboxPhone,
        }),
      });
      if (!res.ok) throw new Error("Failed to save WhatsApp settings");
      setWaAccessToken("");
      setWaVerifyToken("");
      setWaMsg("WhatsApp configuration saved securely (tokens encrypted).");
      await load();
    } catch (err) {
      setWaMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setTestingWa(false);
    }
  };

  const callbackUrl =
    typeof window !== "undefined" ? `${window.location.origin}/api/whatsapp/webhook` : "/api/whatsapp/webhook";

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Brand Configuration, WhatsApp & Integration Health</h1>
          <p className="text-sm text-slate-500">Live connection diagnostics, Meta WhatsApp Cloud API onboarding, and per-brand policies.</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Test All Connections
        </button>
      </div>

      {/* Live Integration Health */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {health ? (
          [
            { name: "Supabase PostgreSQL", ...health.supabase },
            { name: "Dellivery TMS Sandbox", ...health.tms },
            { name: "Google Gemini API", ...health.gemini },
            { name: "WhatsApp Cloud API", ...health.whatsapp },
          ].map((item) => (
            <div key={item.name} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-800">{item.name}</span>
                <StatusPill status={item.status} />
              </div>
              <p className="text-xs text-slate-600">{item.detail}</p>
              {item.missingVars.length > 0 && (
                <p className="mt-2 text-[11px] text-amber-700 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  Missing: {item.missingVars.join(", ")}
                </p>
              )}
            </div>
          ))
        ) : (
          <div className="col-span-4 rounded-xl border border-slate-200 bg-white p-6 text-xs text-slate-400">
            Checking integration health...
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* WhatsApp Business Cloud API Onboarding */}
        <form onSubmit={saveWhatsAppConfig} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">WhatsApp Business Cloud API Onboarding</h2>
            </div>
            {health && <StatusPill status={health.whatsapp.status} />}
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
            <p className="font-medium text-slate-700">Webhook Callback URL:</p>
            <p className="font-mono text-[11px] text-slate-600 break-all">{callbackUrl}</p>
            <p className="text-[11px] text-slate-500">
              Webhook Verification: {health?.whatsapp.webhookVerified ? "Verified" : "Not verified"}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Phone Number ID</label>
              <input type="text" value={waPhoneId} onChange={(e) => setWaPhoneId(e.target.value)} placeholder="e.g. 123456789012345" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Business Account ID (WABA)</label>
              <input type="text" value={waWabaId} onChange={(e) => setWaWabaId(e.target.value)} placeholder="e.g. 987654321098765" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-medium text-slate-600 mb-1">
              Permanent Access Token {health?.whatsapp.hasAccessToken ? "(Saved — enter only to rotate)" : ""}
            </label>
            <input type="password" value={waAccessToken} onChange={(e) => setWaAccessToken(e.target.value)} placeholder="EAAG..." className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Webhook Verify Token</label>
              <input type="password" value={waVerifyToken} onChange={(e) => setWaVerifyToken(e.target.value)} placeholder="Custom verify string" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Sandbox Test Phone (Safety Guard)</label>
              <input type="text" value={waSandboxPhone} onChange={(e) => setWaSandboxPhone(e.target.value)} placeholder="9198XXXXXXXX" className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" disabled={testingWa} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50">
              <Save className="h-3.5 w-3.5" /> {testingWa ? "Saving & Testing..." : "Save & Test Connection"}
            </button>
            {waMsg && <span className="text-xs text-slate-700">{waMsg}</span>}
          </div>
        </form>

        {/* Brand Policy Config */}
        <div className="space-y-6">
          <form onSubmit={saveBrand} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Configure Brand Policy</h2>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <label className="block font-medium text-slate-600 mb-1">Brand Name</label>
                <input type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium text-slate-600 mb-1">Communication Tone</label>
                <select value={tone} onChange={(e) => setTone(e.target.value as typeof tone)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
                  <option value="polite_professional">Polite & Professional</option>
                  <option value="friendly_warm">Friendly & Warm</option>
                  <option value="concise_formal">Concise & Formal</option>
                </select>
              </div>
            </div>
            <div className="text-xs">
              <label className="block font-medium text-slate-600 mb-1">Max Reminders Before Human Takeover</label>
              <select value={maxReminders} onChange={(e) => setMaxReminders(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-3 py-2">
                <option value={0}>0 (Immediate Human Escalation)</option>
                <option value={1}>1 Reminder (Dellivery Standard)</option>
                <option value={2}>2 Reminders</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800">
                <Save className="h-3.5 w-3.5" /> Save Brand Config
              </button>
              {savedBrand && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Saved
                </span>
              )}
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Configured Brands ({brands.length})</h2>
            {brands.length === 0 ? (
              <p className="text-xs text-slate-400">No brand overrides saved yet. Generate demo data or save a brand above.</p>
            ) : (
              <ul className="space-y-2 text-xs max-h-56 overflow-y-auto">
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
