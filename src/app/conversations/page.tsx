"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ConversationRow {
  id: string;
  status: string;
  state: string;
  language: string;
  humanTakeover: boolean;
  optedOut: boolean;
  updatedAt: string;
  shipment: { awb: string; brand: string; reasonCode: string; status: string };
  messages: Array<{ textMasked: string; sender: string }>;
  humanAssignments: Array<{ operatorName: string; reason: string | null }>;
}

function ConversationsContent() {
  const sp = useSearchParams();
  const [filter, setFilter] = useState(sp.get("filter") ?? "all");
  const [items, setItems] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/conversations?filter=${encodeURIComponent(filter)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Conversations & Human Takeover</h1>
          <p className="text-sm text-slate-500">Monitor AI customer chats, inspect escalations, and take over manually.</p>
        </div>
        <div className="flex gap-2">
          {[
            { id: "all", label: "All" },
            { id: "escalated", label: "Human Takeover" },
            { id: "open", label: "Open" },
            { id: "opted_out", label: "Opted Out" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                filter === tab.id
                  ? "bg-[#0f172a] text-white border-[#0f172a]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            Loading conversations...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            No conversations found for this filter.
          </div>
        ) : (
          items.map((c) => (
            <Link
              key={c.id}
              href={`/chat/${c.id}`}
              className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-sky-300 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm text-slate-900">{c.shipment.awb}</span>
                  <span className="text-xs text-slate-500">{c.shipment.brand}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] uppercase text-slate-600">{c.language}</span>
                  {c.humanTakeover && <StatusBadge value="human_takeover" />}
                  {c.optedOut && <StatusBadge value="opted_out" />}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={c.state} />
                  <span className="text-xs text-slate-400">{new Date(c.updatedAt).toLocaleString("en-IN")}</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-600 truncate">
                {c.messages[0] ? `${c.messages[0].sender.toUpperCase()}: ${c.messages[0].textMasked}` : "No messages yet"}
              </p>
            </Link>
          ))
        )}
      </div>
    </AppShell>
  );
}

export default function ConversationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading conversations...</div>}>
      <ConversationsContent />
    </Suspense>
  );
}
