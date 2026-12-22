"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ShipmentRow {
  id: string;
  awb: string;
  brand: string;
  customerName: string;
  maskedPhone: string;
  city: string | null;
  reasonCode: string;
  status: string;
  preferredLang: string;
  conversationId: string | null;
  conversationStatus: string;
  assignedOperator: string | null;
  codAmount: number | null;
  updatedAt: string;
}

function ShipmentsContent() {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [reason, setReason] = useState("all");
  const [status, setStatus] = useState("all");
  const [lang, setLang] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<ShipmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        perPage: "20",
        ...(q ? { q } : {}),
        ...(reason !== "all" ? { reason } : {}),
        ...(status !== "all" ? { status } : {}),
        ...(lang !== "all" ? { lang } : {}),
      });
      const res = await fetch(`/api/shipments?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      setItems(json.items ?? []);
      setTotalPages(json.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, reason, status, lang]);

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Shipments</h1>
          <p className="text-sm text-slate-500">NDR shipments with masked customer PII and recovery status.</p>
        </div>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 bg-white p-4 rounded-xl border border-slate-200">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void load()}
          placeholder="Search AWB, brand, city..."
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        />
        <select value={reason} onChange={(e) => { setPage(1); setReason(e.target.value); }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm">
          <option value="all">All NDR Reasons</option>
          <option value="CUSTOMER_NOT_REACHABLE">Customer Not Reachable</option>
          <option value="ADDRESS_ISSUE">Address Issue</option>
          <option value="FUTURE_DELIVERY_REQUESTED">Future Delivery</option>
          <option value="COD_NOT_READY">COD Not Ready</option>
          <option value="CUSTOMER_REFUSED">Customer Refused</option>
        </select>
        <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm">
          <option value="all">All Statuses</option>
          <option value="ndr_open">NDR Open</option>
          <option value="reattempt_scheduled">Reattempt Scheduled</option>
          <option value="address_updated">Address Updated</option>
          <option value="prepaid">Prepaid</option>
          <option value="rto_confirmed">RTO Confirmed</option>
          <option value="opted_out">Opted Out</option>
        </select>
        <select value={lang} onChange={(e) => { setPage(1); setLang(e.target.value); }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm">
          <option value="all">All Languages</option>
          <option value="en">English</option>
          <option value="hinglish">Hinglish</option>
          <option value="hi">Hindi</option>
          <option value="ta">Tamil</option>
        </select>
        <button
          type="button"
          onClick={() => { setPage(1); void load(); }}
          className="rounded-lg bg-[#0f172a] px-4 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Apply Filters
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">AWB</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">NDR Reason</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Lang</th>
                <th className="px-4 py-3">Conversation</th>
                <th className="px-4 py-3">Operator</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">Loading shipments...</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">No matching shipments found.</td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.awb} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-sky-700">
                      <Link href={`/shipments/${row.awb}`}>{row.awb}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{row.customerName}</div>
                      <div className="text-[11px] text-slate-400">{row.maskedPhone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{row.brand}</td>
                    <td className="px-4 py-3 text-slate-600">{row.reasonCode.replaceAll("_", " ")}</td>
                    <td className="px-4 py-3"><StatusBadge value={row.status} /></td>
                    <td className="px-4 py-3 uppercase text-slate-600">{row.preferredLang}</td>
                    <td className="px-4 py-3">
                      {row.conversationId ? (
                        <Link href={`/chat/${row.conversationId}`} className="text-sky-600 hover:underline">
                          <StatusBadge value={row.conversationStatus} />
                        </Link>
                      ) : (
                        <span className="text-slate-400">Not started</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.assignedOperator ?? "AI Agent"}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(row.updatedAt).toLocaleString("en-IN")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-200 px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-slate-200 px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function ShipmentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading shipments...</div>}>
      <ShipmentsContent />
    </Suspense>
  );
}
