"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MessageSquarePlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ShipmentDetail {
  awb: string;
  brand: string;
  reasonCode: string;
  courierRemark: string | null;
  paymentMode: string | null;
  codAmount: number | null;
  status: string;
  city: string | null;
  customerName: string;
  maskedPhone: string;
  maskedAddress: string;
  timeline: Array<{ id: string; eventType: string; actor: string; metadata: unknown; createdAt: string }>;
  actions: Array<{ id: string; actionType: string; status: string; idempotencyKey: string; createdAt: string }>;
  conversations: Array<{ id: string; state: string; language: string; updatedAt: string }>;
}

export default function ShipmentDetailPage({ params }: { params: Promise<{ awb: string }> }) {
  const { awb } = use(params);
  const router = useRouter();
  const [data, setData] = useState<ShipmentDetail | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    fetch(`/api/shipments/${encodeURIComponent(awb)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d.awb ? d : null));
  }, [awb]);

  const startChat = async () => {
    setStarting(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ awb }),
      });
      const json = await res.json();
      if (json.conversationId) {
        router.push(`/chat/${json.conversationId}`);
      }
    } finally {
      setStarting(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-5 flex items-center justify-between">
        <Link href="/shipments" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to Shipments
        </Link>
        {data && (
          <button
            type="button"
            disabled={starting}
            onClick={() => void startChat()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f172a] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <MessageSquarePlus className="h-4 w-4" />
            {starting ? "Starting..." : "Start AI Recovery Chat"}
          </button>
        )}
      </div>

      {!data ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading shipment {awb}...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-xl font-semibold text-slate-900">{data.awb}</h1>
                  <p className="text-xs text-slate-500">{data.brand} · {data.city ?? "India"}</p>
                </div>
                <StatusBadge value={data.status} />
              </div>
              <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                <div><dt className="text-xs text-slate-500">NDR Reason</dt><dd className="font-medium">{data.reasonCode}</dd></div>
                <div><dt className="text-xs text-slate-500">Courier Remark</dt><dd>{data.courierRemark ?? "—"}</dd></div>
                <div><dt className="text-xs text-slate-500">Customer (Masked)</dt><dd>{data.customerName} ({data.maskedPhone})</dd></div>
                <div><dt className="text-xs text-slate-500">Delivery Address (Masked)</dt><dd>{data.maskedAddress}</dd></div>
                <div><dt className="text-xs text-slate-500">COD Amount</dt><dd>{data.codAmount ? `₹${data.codAmount}` : "Prepaid / N/A"}</dd></div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Idempotent Recovery Actions</h2>
              {data.actions.length === 0 ? (
                <p className="text-xs text-slate-400">No TMS write-backs executed yet.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {data.actions.map((a) => (
                    <li key={a.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                      <div>
                        <span className="font-medium text-slate-800">{a.actionType}</span>
                        <p className="text-[11px] text-slate-400 font-mono">{a.idempotencyKey.slice(0, 28)}...</p>
                      </div>
                      <StatusBadge value={a.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Conversations</h2>
              {data.conversations.length === 0 ? (
                <p className="text-xs text-slate-400">No conversations yet.</p>
              ) : (
                <ul className="space-y-2">
                  {data.conversations.map((c) => (
                    <li key={c.id}>
                      <Link href={`/chat/${c.id}`} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50 text-xs">
                        <span className="font-medium text-sky-700">Open Chat ({c.language.toUpperCase()})</span>
                        <StatusBadge value={c.state} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Shipment Event Timeline</h2>
              <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                {data.timeline.map((t) => (
                  <li key={t.id} className="text-xs">
                    <p className="font-medium text-slate-800">{t.eventType.replaceAll("_", " ")}</p>
                    <p className="text-[11px] text-slate-400">
                      {t.actor} · {new Date(t.createdAt).toLocaleString("en-IN")}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
