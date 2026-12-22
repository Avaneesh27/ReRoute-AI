"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import {
  RefreshCw,
  Database,
  CloudDownload,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Clock,
  IndianRupee,
  AlertTriangle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface DashboardPayload {
  counts: { demoShipments: number; realShipments: number };
  filterOptions: { brands: string[]; cities: string[] };
  kpis: {
    totalNdrs: number;
    pendingConversations: number;
    contactedCount: number;
    rescuedCount: number;
    rtoConfirmed: number;
    rescuePct: number;
    reattemptActionedPct: number;
    medianResolutionMinutes: number;
    estimatedRtoSavingsInr: number;
    costPerRescuedInr: number;
  };
  reasonDistribution: Array<{ reason: string; count: number }>;
  languageDistribution: Array<{ language: string; count: number }>;
  dailyNdrVolume: Array<{ date: string; total: number; rescued: number; rto: number }>;
  recoveryVsRto: Array<{ name: string; value: number }>;
  brandOutcomes: Array<{ brand: string; rescued: number; rto: number; open: number }>;
  recentActivity: Array<{
    awb: string;
    brand: string;
    city: string | null;
    reasonCode: string;
    status: string;
    isDemo: boolean;
    updatedAt: string;
  }>;
  ingestion: {
    lastSyncAt: string | null;
    lastStatus: string;
    totalRetrieved: number;
    newEvents: number;
    duplicateEvents: number;
    failedEvents: number;
    backlog: number;
  };
}

const CHART_COLORS = ["#0f172a", "#0284c7", "#0d9488", "#6366f1", "#f59e0b", "#e11d48"];

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-slate-400" />}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Filters
  const [days, setDays] = useState("30");
  const [brand, setBrand] = useState("all");
  const [city, setCity] = useState("all");
  const [reason, setReason] = useState("all");
  const [status, setStatus] = useState("all");
  const [lang, setLang] = useState("all");
  const [source, setSource] = useState("all");

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ days, brand, city, reason, status, lang, source });
      const res = await fetch(`/api/dashboard?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load dashboard");
      setData(json);
    } catch (e) {
      setToast({ type: "err", text: e instanceof Error ? e.message : "Failed to load dashboard" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [days, brand, city, reason, status, lang, source]);

  const runDemoAction = async (action: "generate" | "reset" | "clear", count = 200) => {
    setBusyAction(`${action}-${count}`);
    setConfirmClear(false);
    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, count }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Demo action failed");
      setToast({
        type: "ok",
        text:
          action === "clear"
            ? `Cleared ${json.deletedShipments ?? 0} demo shipments (real TMS data preserved).`
            : `Demo environment ready: ${json.demoShipments} demo shipments, ${json.realShipments} TMS shipments.`,
      });
      await load();
    } catch (e) {
      setToast({ type: "err", text: e instanceof Error ? e.message : "Demo action failed" });
    } finally {
      setBusyAction(null);
    }
  };

  const syncFromTms = async () => {
    setBusyAction("tms-sync");
    try {
      const res = await fetch("/api/tms/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maxPages: 2 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail ?? json.error ?? "TMS sync failed");
      setToast({
        type: "ok",
        text: `TMS Sync complete: ${json.newEvents} new, ${json.duplicateEvents} duplicates skipped.`,
      });
      await load();
    } catch (e) {
      setToast({ type: "err", text: e instanceof Error ? e.message : "TMS sync failed" });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <AppShell>
      {/* Header & Operational Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">Control Tower</p>
          <h1 className="text-2xl font-semibold text-slate-900">NDR Recovery Operations</h1>
          {data && (
            <p className="text-xs text-slate-500 mt-0.5">
              Database: <strong>{data.counts.realShipments}</strong> TMS shipments ·{" "}
              <strong>{data.counts.demoShipments}</strong> Demo shipments
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void syncFromTms()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-50"
          >
            <CloudDownload className="h-3.5 w-3.5" />
            {busyAction === "tms-sync" ? "Syncing TMS..." : "Sync from TMS"}
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`mb-4 rounded-lg border px-4 py-2.5 text-xs flex items-center justify-between ${
            toast.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="font-semibold ml-4">✕</button>
        </div>
      )}

      {/* Demo Data Controls */}
      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <Database className="h-4 w-4 text-sky-600" />
          <span className="font-semibold">Demo Environment:</span>
          <span className="text-slate-500">Isolated from real TMS records (`isDemo = true`).</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[50, 100, 200, 500].map((n) => (
            <button
              key={n}
              type="button"
              disabled={busyAction !== null}
              onClick={() => void runDemoAction("generate", n)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              {busyAction === `generate-${n}` ? "Generating..." : `+${n} Demo`}
            </button>
          ))}
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void runDemoAction("reset", 200)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" /> Reset (200)
          </button>
          {!confirmClear ? (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 className="h-3 w-3" /> Clear Demo
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void runDemoAction("clear")}
                className="rounded-lg bg-rose-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-800"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-7 bg-white p-3.5 rounded-xl border border-slate-200 text-xs">
        <select value={days} onChange={(e) => setDays(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
        <select value={source} onChange={(e) => setSource(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Sources (Demo + TMS)</option>
          <option value="demo">Demo Data Only</option>
          <option value="real">Real TMS Only</option>
        </select>
        <select value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Brands</option>
          {data?.filterOptions.brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Cities</option>
          {data?.filterOptions.cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Reasons</option>
          <option value="CUSTOMER_NOT_REACHABLE">Not Reachable</option>
          <option value="ADDRESS_ISSUE">Address Issue</option>
          <option value="FUTURE_DELIVERY_REQUESTED">Future Delivery</option>
          <option value="COD_NOT_READY">COD Not Ready</option>
          <option value="CUSTOMER_REFUSED">Refused</option>
          <option value="PREMISES_CLOSED">Premises Closed</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Statuses</option>
          <option value="ndr_open">NDR Open</option>
          <option value="reattempt_scheduled">Reattempt Scheduled</option>
          <option value="address_updated">Address Updated</option>
          <option value="prepaid">Prepaid</option>
          <option value="rto_confirmed">RTO Confirmed</option>
          <option value="opted_out">Opted Out</option>
        </select>
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Languages</option>
          <option value="en">English</option>
          <option value="hinglish">Hinglish</option>
          <option value="hi">Hindi</option>
          <option value="ta">Tamil</option>
        </select>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : !data || data.kpis.totalNdrs === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">No shipment records match the current filters</h2>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            Your database currently has 0 matching NDR shipments. Generate realistic demo data or sync live NDRs from the Dellivery TMS sandbox to populate the dashboard.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void runDemoAction("generate", 200)}
              className="rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Generate 200 Demo Shipments
            </button>
            <button
              type="button"
              onClick={() => void syncFromTms()}
              className="rounded-lg border border-sky-600 px-4 py-2 text-xs font-medium text-sky-700 hover:bg-sky-50"
            >
              Sync from TMS Sandbox
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard label="Total NDR Shipments" value={data.kpis.totalNdrs.toLocaleString("en-IN")} sub="Filtered DB records" />
            <KpiCard label="Pending Conversations" value={data.kpis.pendingConversations.toLocaleString("en-IN")} sub="Open customer threads" />
            <KpiCard label="Customers Contacted" value={data.kpis.contactedCount.toLocaleString("en-IN")} sub="Outbound outreach initiated" />
            <KpiCard label="Shipments Rescued" value={data.kpis.rescuedCount.toLocaleString("en-IN")} sub="Reattempt / address / prepaid" icon={CheckCircle2} />
            <KpiCard label="RTO Confirmed" value={data.kpis.rtoConfirmed.toLocaleString("en-IN")} sub="Customer confirmed return" />
            <KpiCard label="Rescue Percentage" value={`${data.kpis.rescuePct}%`} sub="Rescued / Total NDRs" />
            <KpiCard label="Re-attempt Actioned" value={`${data.kpis.reattemptActionedPct}%`} sub="Scheduled vs RTO confirmed" />
            <KpiCard label="Median Resolution Time" value={`${data.kpis.medianResolutionMinutes}m`} sub="Target: < 120 mins" icon={Clock} />
            <KpiCard label="Est. RTO Cost Avoided" value={`₹${data.kpis.estimatedRtoSavingsInr.toLocaleString("en-IN")}`} sub="@ ₹175 avg two-way freight" icon={IndianRupee} />
            <KpiCard label="Cost / Rescued Shipment" value={`₹${data.kpis.costPerRescuedInr.toFixed(2)}`} sub="Target: ≤ ₹10.00" icon={IndianRupee} />
          </section>

          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">NDR Failure Reason Distribution</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.reasonDistribution}>
                    <XAxis dataKey="reason" tick={{ fontSize: 10 }} tickFormatter={(v: string) => v.replaceAll("_", " ").slice(0, 12)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f172a" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Customer Language Distribution</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.languageDistribution} dataKey="count" nameKey="language" cx="50%" cy="50%" outerRadius={80} label>
                      {data.languageDistribution.map((_, idx) => <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Daily NDR Volume & Recovery Trend</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.dailyNdrVolume}>
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="total" stroke="#0f172a" name="Total NDRs" strokeWidth={2} />
                    <Line type="monotone" dataKey="rescued" stroke="#0d9488" name="Rescued" strokeWidth={2} />
                    <Line type="monotone" dataKey="rto" stroke="#e11d48" name="RTO" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Recovery Outcomes by Brand</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.brandOutcomes}>
                    <XAxis dataKey="brand" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="rescued" stackId="a" fill="#0d9488" name="Rescued" />
                    <Bar dataKey="open" stackId="a" fill="#f59e0b" name="Open" />
                    <Bar dataKey="rto" stackId="a" fill="#e11d48" name="RTO" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <section className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">TMS Ingestion Pipeline</h2>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between"><dt className="text-slate-500">Last Sync Status</dt><dd className="font-medium">{data.ingestion.lastStatus}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Total Retrieved</dt><dd className="font-medium">{data.ingestion.totalRetrieved}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">New Events</dt><dd className="font-medium text-emerald-700">{data.ingestion.newEvents}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Duplicates Skipped</dt><dd className="font-medium">{data.ingestion.duplicateEvents}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Failed Events</dt><dd className="font-medium text-rose-700">{data.ingestion.failedEvents}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Open Backlog</dt><dd className="font-medium text-amber-700">{data.ingestion.backlog}</dd></div>
              </dl>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">Recent Shipment Activity</h2>
                <Link href="/shipments" className="text-xs font-medium text-sky-600 hover:underline">View all →</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">AWB</th>
                      <th className="px-4 py-2.5">Brand / City</th>
                      <th className="px-4 py-2.5">Reason</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentActivity.map((s) => (
                      <tr key={s.awb} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium text-sky-700">
                          <Link href={`/shipments/${s.awb}`}>{s.awb}</Link>
                          {s.isDemo && <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">DEMO</span>}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{s.brand} · {s.city ?? "—"}</td>
                        <td className="px-4 py-2.5 text-slate-600">{s.reasonCode.replaceAll("_", " ")}</td>
                        <td className="px-4 py-2.5"><StatusBadge value={s.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
