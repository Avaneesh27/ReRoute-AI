"use client";

import React, { useEffect, useState } from "react";
import { Play, Square, Download, AlertCircle, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface SimResultRow {
  conversationId: string;
  awb: string;
  reasonCode: string;
  expectedLanguage: string;
  detectedLanguage: string;
  expectedAction: string;
  predictedAction: string;
  passed: boolean;
  failureReason?: string;
}

interface SimReport {
  runId: string;
  mode: string;
  totalExecuted: number;
  successful: number;
  failed: number;
  outcomeAccuracyPct: number;
  languageAccuracyPct: number;
  addressAccuracyPct: number;
  rescheduleAccuracyPct: number;
  prepaidAccuracyPct: number;
  stopCompliancePct: number;
  avgConversationDurationMs: number;
  avgAiLatencyMs: number;
  totalEstimatedCostInr: number;
  failureCategories: Record<string, number>;
  failedExamples: SimResultRow[];
}

interface SimStatusResponse {
  status: "idle" | "running" | "completed" | "stopped" | "failed";
  mode: string;
  done: number;
  total: number;
  logs: string[];
  error?: string;
  report: SimReport | null;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

export default function TestingDashboardPage() {
  const [state, setState] = useState<SimStatusResponse | null>(null);
  const [count, setCount] = useState(200);
  const [mode, setMode] = useState<"mock" | "ai_quality" | "staging">("mock");
  const [persist, setPersist] = useState(false);

  const fetchStatus = async () => {
    const res = await fetch("/api/testing/simulations", { cache: "no-store" });
    if (res.ok) {
      setState(await res.json());
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  useEffect(() => {
    if (state?.status !== "running") return;
    const timer = setInterval(() => void fetchStatus(), 1200);
    return () => clearInterval(timer);
  }, [state?.status]);

  const startTest = async () => {
    await fetch("/api/testing/simulations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", count, mode, persist }),
    });
    await fetchStatus();
  };

  const stopTest = async () => {
    await fetch("/api/testing/simulations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "stop" }),
    });
    await fetchStatus();
  };

  const report = state?.report;
  const pct = state?.total ? Math.round((state.done / state.total) * 100) : 0;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">QA & Evaluation</p>
          <h1 className="text-2xl font-semibold text-slate-900">Conversation Simulation & Quality Suite</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
            disabled={state?.status === "running"}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
          >
            <option value="mock">Mock Mode (Deterministic)</option>
            <option value="ai_quality">AI Quality Mode (Gemini)</option>
            <option value="staging">Staging Integration Mode</option>
          </select>
          <select
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            disabled={state?.status === "running"}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
          >
            <option value={20}>20 Conversations</option>
            <option value={50}>50 Conversations</option>
            <option value={100}>100 Conversations</option>
            <option value={200}>200 Conversations</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 px-2">
            <input type="checkbox" checked={persist} onChange={(e) => setPersist(e.target.checked)} />
            Persist DB
          </label>
          {state?.status === "running" ? (
            <button
              type="button"
              onClick={() => void stopTest()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
            >
              <Square className="h-3.5 w-3.5" /> Stop Test
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startTest()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Play className="h-3.5 w-3.5" /> Start Test
            </button>
          )}
          <a
            href="/api/testing/simulations?download=csv"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </a>
          <a
            href="/api/testing/simulations?download=json"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> JSON
          </a>
        </div>
      </div>

      {state?.status === "running" && (
        <div className="mb-6 rounded-xl border border-sky-200 bg-sky-50 p-4">
          <div className="flex justify-between text-xs font-medium text-sky-900 mb-2">
            <span>Running {state.mode} simulation...</span>
            <span>{state.done} / {state.total} ({pct}%)</span>
          </div>
          <div className="h-2 w-full rounded-full bg-sky-200 overflow-hidden">
            <div className="h-full bg-sky-600 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {report ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <Stat label="Total Executed" value={String(report.totalExecuted)} />
            <Stat label="Successful" value={String(report.successful)} />
            <Stat label="Failed" value={String(report.failed)} />
            <Stat label="Correct Outcome %" value={`${report.outcomeAccuracyPct}%`} />
            <Stat label="Language Accuracy" value={`${report.languageAccuracyPct}%`} />
            <Stat label="Address Extraction Accuracy" value={`${report.addressAccuracyPct}%`} />
            <Stat label="Reschedule Accuracy" value={`${report.rescheduleAccuracyPct}%`} />
            <Stat label="Prepaid Conversion Accuracy" value={`${report.prepaidAccuracyPct}%`} />
            <Stat label="STOP Compliance" value={`${report.stopCompliancePct}%`} />
            <Stat label="Avg Conversation Duration" value={`${report.avgConversationDurationMs} ms`} />
            <Stat label="Avg AI Response Latency" value={`${report.avgAiLatencyMs} ms`} />
            <Stat label="Est. Gemini API Cost" value={`₹${report.totalEstimatedCostInr.toFixed(4)}`} />
          </section>

          <section className="grid gap-6 lg:grid-cols-3 mb-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Failure Category Breakdown</h2>
              {Object.keys(report.failureCategories).length === 0 ? (
                <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Zero failures recorded.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {Object.entries(report.failureCategories).map(([cat, n]) => (
                    <li key={cat} className="flex justify-between border-b border-slate-100 pb-1.5">
                      <span className="font-mono text-slate-700">{cat}</span>
                      <span className="font-semibold text-rose-700">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Live Execution Logs</h2>
              <pre className="h-48 overflow-y-auto rounded-lg bg-slate-950 p-3 text-[11px] text-slate-200 font-mono">
                {(state?.logs.length ? state.logs : ["Run a simulation to view live execution logs."]).join("\n")}
              </pre>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-semibold text-slate-900">Failed Conversation Inspection ({report.failedExamples.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Conv ID</th>
                    <th className="px-4 py-2.5">Reason</th>
                    <th className="px-4 py-2.5">Lang (Exp/Det)</th>
                    <th className="px-4 py-2.5">Expected</th>
                    <th className="px-4 py-2.5">Predicted</th>
                    <th className="px-4 py-2.5">Failure Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {report.failedExamples.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">No failed conversations.</td>
                    </tr>
                  ) : (
                    report.failedExamples.map((f) => (
                      <tr key={f.conversationId} className="border-t border-slate-100">
                        <td className="px-4 py-2.5 font-medium">{f.conversationId}</td>
                        <td className="px-4 py-2.5">{f.reasonCode}</td>
                        <td className="px-4 py-2.5">{f.expectedLanguage} / {f.detectedLanguage}</td>
                        <td className="px-4 py-2.5 text-emerald-700 font-medium">{f.expectedAction}</td>
                        <td className="px-4 py-2.5 text-rose-700 font-medium">{f.predictedAction}</td>
                        <td className="px-4 py-2.5 text-slate-500">{f.failureReason}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No evaluation report loaded yet. Click <strong>Start Test</strong> to execute the simulation suite.
        </div>
      )}
    </AppShell>
  );
}
