"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { UserCheck, ArrowRight, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface EscalatedRow {
  id: string;
  state: string;
  language: string;
  updatedAt: string;
  shipment: {
    awb: string;
    brand: string;
    reasonCode: string;
    city: string | null;
    customerNameMasked: string | null;
    phoneMasked: string | null;
  };
  humanAssignments: Array<{ operatorName: string; reason: string | null; assignedAt: string }>;
  messages: Array<{ textMasked: string }>;
}

export default function HumanTakeoverPage() {
  const [items, setItems] = useState<EscalatedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/conversations?filter=escalated", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load takeover queue.");
      setItems(json.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-purple-700">Operator Desk</p>
          <h1 className="text-2xl font-semibold text-slate-900">Human Takeover Queue</h1>
          <p className="text-sm text-slate-500">
            Conversations paused for manual operator intervention. AI replies stay disabled until resumed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f172a] px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Queue
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
          Loading escalated conversations...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <UserCheck className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900">All clear — no pending escalations</p>
          <p className="mt-1 text-xs text-slate-500">Escalated chats will appear here automatically when confidence drops or a customer requests an agent.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((c) => {
            const assignment = c.humanAssignments[0];
            return (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">
                      {c.shipment.awb} · {c.shipment.brand}
                    </span>
                    <StatusBadge value={c.state} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.shipment.customerNameMasked ?? "Customer"} ({c.shipment.phoneMasked ?? "******"}) · {c.shipment.city ?? "India"} · {c.language.toUpperCase()}
                  </p>
                  <p className="mt-2 text-xs text-slate-700 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                    {c.messages[0]?.textMasked ?? "No messages recorded."}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-500">
                    Assigned: <strong className="text-slate-800">{assignment?.operatorName ?? "Unassigned Queue"}</strong>
                  </span>
                  <Link
                    href={`/chat/${c.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:underline"
                  >
                    Open &amp; Respond <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
