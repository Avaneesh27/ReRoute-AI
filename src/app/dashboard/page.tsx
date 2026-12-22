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
} from "recharts";
import { RefreshCw, AlertTriangle, CheckCircle2, Clock, IndianRupee } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface DashboardPayload {
  demoMode: boolean;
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
  recentActivity: Array<{
    awb: string;
    brand: string;
    reasonCode: string;
    status: string;
    preferredLang: string | null;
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

const CHART_COLORS = ["#0f172a", "#0284c7", "#0d9488", "#6366f1", "#f59e0b"];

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
  const [error, setError] = useState<string | null>(null);
  const [demoEnabled, setDemoEnabled] = useState(false);

  const load = async (useDemo: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/dashboard${useDemo ? "?demo=true" : ""}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load dashboard");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(demoEnabled);
  }, [demoEnabled]);

  return (
    <AppShell>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">Control Tower</p>
          <h1 className="text-2xl font-semibold text-slate-900">NDR Recovery Operations</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDemoEnabled((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              demoEnabled
                ? "border-sky-500 bg-sky-50 text-sky-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {demoEnabled ? "Demo Fallback: ON" : "Enable Demo Fallback"}
          </button>
          <button
            type="button"
            onClick={() => void load(demoEnabled)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <span>{error}. Configure Supabase DATABASE_URL or toggle Demo Fallback to preview UI.</span>
          </div>
          <button
            type="button"
            onClick={() => setDemoEnabled(true)}
            className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
          >
            Preview with Demo Data
          </button>
        </div>
      )}

      {data && !loading && (
        <>
          {data.demoMode && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
              Showing explicit demo-mode sample metrics because the database is not connected yet.
            </div>
          )}

          {/* 10 Required KPIs */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard label="Total NDR Shipments" value={data.kpis.totalNdrs.toLocaleString("en-IN")} sub="Synced from TMS" />
            <KpiCard label="Pending Conversations" value={data.kpis.pendingConversations.toLocaleString("en-IN")} sub="Open customer threads" />
            <KpiCard label="Customers Contacted" value={data.kpis.contactedCount.toLocaleString("en-IN")} sub="Outbound outreach initiated" />
            <KpiCard label="Shipments Rescued" value={data.kpis.rescuedCount.toLocaleString("en-IN")} sub="Reattempt / address / prepaid" icon={CheckCircle2} />
            <KpiCard label="RTO Confirmed" value={data.kpis.rtoConfirmed.toLocaleString("en-IN")} sub="Customer confirmed return" />
            <KpiCard label="Rescue Percentage" value={`${data.kpis.rescuePct}%`} sub="Rescued / Total NDRs" />
            <KpiCard label="Re-attempt Actioned" value={`${data.kpis.reattemptActionedPct}%`} sub="Scheduled vs RTO confirmed" />
            <KpiCard label="Median Resolution Time" value={`${data.kpis.medianResolutionMinutes}m`} sub="Target: < 120 mins" icon={Clock} />
            <KpiCard
              label="Est. RTO Cost Avoided"
              value={`₹${data.kpis.estimatedRtoSavingsInr.toLocaleString("en-IN")}`}
              sub="@ ₹175 avg two-way freight"
              icon={IndianRupee}
            />
            <KpiCard
              label="Cost / Rescued Shipment"
              value={`₹${data.kpis.costPerRescuedInr.toFixed(2)}`}
              sub="Target: ≤ ₹10.00"
              icon={IndianRupee}
            />
          </section>

          {/* Charts */}
          <section className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Failure Reason Distribution</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.reasonDistribution}>
                    <XAxis dataKey="reason" tick={{ fontSize: 10 }} tickFormatter={(v: string) => v.replaceAll("_", " ").slice(0, 14)} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f172a" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-4">Customer Language Distribution</h2>
              <div className="h-64 flex items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.languageDistribution} dataKey="count" nameKey="language" cx="50%" cy="50%" outerRadius={85} label>
                      {data.languageDistribution.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Ingestion Health & Recent Activity */}
          <section className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">NDR Ingestion Pipeline</h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Last Sync Status</dt>
                  <dd className="font-medium text-slate-900">{data.ingestion.lastStatus}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Total Events Retrieved</dt>
                  <dd className="font-medium text-slate-900">{data.ingestion.totalRetrieved}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">New Events</dt>
                  <dd className="font-medium text-emerald-700">{data.ingestion.newEvents}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Duplicate Events Skipped</dt>
                  <dd className="font-medium text-slate-700">{data.ingestion.duplicateEvents}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Failed Events</dt>
                  <dd className="font-medium text-rose-700">{data.ingestion.failedEvents}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Open NDR Backlog</dt>
                  <dd className="font-medium text-amber-700">{data.ingestion.backlog}</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">Recent Shipment Activity</h2>
                <Link href="/shipments" className="text-xs font-medium text-sky-600 hover:text-sky-700">
                  View all shipments →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">AWB</th>
                      <th className="px-4 py-2.5">Brand</th>
                      <th className="px-4 py-2.5">Reason</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentActivity.length ? (
                      data.recentActivity.map((s) => (
                        <tr key={s.awb} className="border-t border-slate-100 hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-sky-700">
                            <Link href={`/shipments/${s.awb}`}>{s.awb}</Link>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{s.brand}</td>
                          <td className="px-4 py-3 text-slate-600">{s.reasonCode.replaceAll("_", " ")}</td>
                          <td className="px-4 py-3">
                            <StatusBadge value={s.status} />
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                          No shipments synced yet. Run POST /api/ndr/sync to ingest NDR events from TMS.
                        </td>
                      </tr>
                    )}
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
