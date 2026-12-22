"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ShipmentRow {
  id: string;
  awb: string;
  brand: string;
  customerName: string;
  maskedPhone: string;
  city: string | null;
  state: string | null;
  reasonCode: string;
  status: string;
  recoveryStatus: string;
  isDemo: boolean;
  preferredLang: string;
  conversationId: string | null;
  conversationStatus: string;
  assignedOperator: string | null;
  codAmount: number | null;
  updatedAt: string;
}

function ShipmentsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") ?? "";

  const [q, setQ] = useState(urlQ);
  const [reason, setReason] = useState("all");
  const [status, setStatus] = useState("all");
  const [lang, setLang] = useState("all");
  const [source, setSource] = useState("all");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<ShipmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQ(urlQ);
    setPage(1);
  }, [urlQ]);

  const load = async (overrideQ?: string) => {
    setLoading(true);
    const activeQ = overrideQ !== undefined ? overrideQ : q;
    try {
      const params = new URLSearchParams({
        page: String(page),
        perPage: "20",
        sortBy,
        sortOrder,
        source,
        ...(activeQ ? { q: activeQ } : {}),
        ...(reason !== "all" ? { reason } : {}),
        ...(status !== "all" ? { status } : {}),
        ...(lang !== "all" ? { lang } : {}),
      });
      const res = await fetch(`/api/shipments?${params.toString()}`, { cache: "no-store" });
      const json = await res.json();
      setItems(json.items ?? []);
      setTotalPages(json.totalPages ?? 1);
      setTotal(json.total ?? 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(urlQ);
  }, [page, reason, status, lang, source, sortBy, sortOrder, urlQ]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    const nextUrl = q.trim() ? `/shipments?q=${encodeURIComponent(q.trim())}` : "/shipments";
    router.push(nextUrl);
  };

  return (
    <AppShell>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Shipments</h1>
          <p className="text-sm text-slate-500">
            Showing {items.length} of {total} NDR shipments (masked customer PII).
          </p>
        </div>
      </div>

      <form onSubmit={submitSearch} className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7 bg-white p-4 rounded-xl border border-slate-200 text-xs">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search AWB, customer, city, brand..."
          className="lg:col-span-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        />
        <select value={reason} onChange={(e) => { setPage(1); setReason(e.target.value); }} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All NDR Reasons</option>
          <option value="CUSTOMER_NOT_REACHABLE">Customer Not Reachable</option>
          <option value="ADDRESS_ISSUE">Address Issue</option>
          <option value="FUTURE_DELIVERY_REQUESTED">Future Delivery</option>
          <option value="COD_NOT_READY">COD Not Ready</option>
          <option value="CUSTOMER_REFUSED">Customer Refused</option>
          <option value="PREMISES_CLOSED">Premises Closed</option>
        </select>
        <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Statuses</option>
          <option value="ndr_open">NDR Open</option>
          <option value="reattempt_scheduled">Reattempt Scheduled</option>
          <option value="address_updated">Address Updated</option>
          <option value="prepaid">Prepaid</option>
          <option value="rto_confirmed">RTO Confirmed</option>
          <option value="opted_out">Opted Out</option>
        </select>
        <select value={lang} onChange={(e) => { setPage(1); setLang(e.target.value); }} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">All Languages</option>
          <option value="en">English</option>
          <option value="hinglish">Hinglish</option>
          <option value="hi">Hindi</option>
          <option value="ta">Tamil</option>
        </select>
        <select value={source} onChange={(e) => { setPage(1); setSource(e.target.value); }} className="rounded-lg border border-slate-200 px-2.5 py-1.5">
          <option value="all">Demo + TMS</option>
          <option value="demo">Demo Only</option>
          <option value="real">TMS Only</option>
        </select>
        <button type="submit" className="rounded-lg bg-[#0f172a] px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
          Search
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 cursor-pointer" onClick={() => { setSortBy("awb"); setSortOrder((o) => (o === "asc" ? "desc" : "asc")); }}>AWB</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 cursor-pointer" onClick={() => { setSortBy("brand"); setSortOrder((o) => (o === "asc" ? "desc" : "asc")); }}>Brand / City</th>
                <th className="px-4 py-3">NDR Reason</th>
                <th className="px-4 py-3 cursor-pointer" onClick={() => { setSortBy("status"); setSortOrder((o) => (o === "asc" ? "desc" : "asc")); }}>Status</th>
                <th className="px-4 py-3">Lang</th>
                <th className="px-4 py-3">Conversation</th>
                <th className="px-4 py-3">Operator</th>
                <th className="px-4 py-3 cursor-pointer" onClick={() => { setSortBy("updatedAt"); setSortOrder((o) => (o === "asc" ? "desc" : "asc")); }}>Updated</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">Loading shipments...</td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    No matching shipments found. Try clearing filters or generating demo shipments from the Dashboard.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.awb} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-sky-700">
                      <Link href={`/shipments/${row.awb}`}>{row.awb}</Link>
                      {row.isDemo && <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">DEMO</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{row.customerName}</div>
                      <div className="text-[11px] text-slate-400">{row.maskedPhone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{row.brand} · {row.city ?? "—"}</td>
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
          <span>Page {page} of {totalPages} ({total} records)</span>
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
