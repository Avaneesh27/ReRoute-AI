"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bot, User, UserCheck, Send, Pause, Play, CheckCircle2, StickyNote, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ConversationSummary {
  id: string;
  status: string;
  state: string;
  language: string;
  channel: string;
  unreadCount: number;
  humanTakeover: boolean;
  optedOut: boolean;
  lastMessageAt: string;
  shipment: {
    awb: string;
    brand: string;
    reasonCode: string;
    status: string;
    city: string | null;
    customerNameMasked: string | null;
    phoneMasked: string | null;
    isDemo: boolean;
  };
  messages: Array<{ textMasked: string; sender: string }>;
  humanAssignments: Array<{ operatorName: string }>;
}

interface ConversationDetail {
  id: string;
  status: string;
  state: string;
  language: string;
  channel: string;
  humanTakeover: boolean;
  optedOut: boolean;
  shipment: {
    awb: string;
    brand: string;
    reasonCode: string;
    status: string;
    recoveryStatus: string;
    isDemo: boolean;
    city: string | null;
    customerNameMasked: string | null;
    phoneMasked: string | null;
    codAmount: number | null;
    timeline: Array<{ id: string; eventType: string; actor: string; createdAt: string }>;
  };
  messages: Array<{
    id: string;
    sender: string;
    textMasked: string;
    language: string | null;
    deliveryStatus: string;
    isInternalNote: boolean;
    createdAt: string;
  }>;
  humanAssignments: Array<{ id: string; operatorName: string; status: string; reason: string | null; assignedAt: string }>;
}

const OPERATORS = ["Fatima Khan", "Rohan Mehta", "Ananya Iyer", "NDR Desk Queue"];

function ConversationsInboxContent() {
  const sp = useSearchParams();
  const [filter, setFilter] = useState(sp.get("filter") ?? "all");
  const [list, setList] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [operatorName, setOperatorName] = useState(OPERATORS[0]);
  const [opText, setOpText] = useState("");
  const [simText, setSimText] = useState("");
  const [noteMode, setNoteMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = async () => {
    const res = await fetch(`/api/conversations?filter=${encodeURIComponent(filter)}`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      const items: ConversationSummary[] = json.items ?? [];
      setList(items);
      if (!selectedId && items.length > 0) {
        setSelectedId(items[0].id);
      }
    }
  };

  const loadDetail = async (id: string) => {
    const res = await fetch(`/api/conversations/${id}`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json.conversation) setDetail(json.conversation);
    }
  };

  useEffect(() => {
    void loadList();
  }, [filter]);

  useEffect(() => {
    if (selectedId) void loadDetail(selectedId);
  }, [selectedId]);

  // Live polling fallback (3s) so incoming WhatsApp/customer messages appear without refresh
  useEffect(() => {
    const timer = setInterval(() => {
      void loadList();
      if (selectedId) void loadDetail(selectedId);
    }, 3000);
    return () => clearInterval(timer);
  }, [selectedId, filter]);

  const sendAction = async (payload: Record<string, unknown>) => {
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Action failed");
      await Promise.all([loadList(), loadDetail(selectedId)]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">WhatsApp & Customer Recovery Inbox</h1>
          <p className="text-xs text-slate-500">Live 3-panel operator console with human takeover, internal notes, and TMS recovery triggers.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All" },
            { id: "escalated", label: "Human Takeover" },
            { id: "open", label: "Open" },
            { id: "whatsapp", label: "WhatsApp" },
            { id: "opted_out", label: "Opted Out" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setSelectedId(null); setFilter(tab.id); }}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium border ${
                filter === tab.id ? "bg-[#0f172a] text-white border-[#0f172a]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[700px]">
        {/* LEFT PANEL: Conversation List */}
        <div className="lg:col-span-3 rounded-xl border border-slate-200 bg-white overflow-y-auto">
          {list.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No conversations yet. Generate demo shipments or sync TMS NDRs from the Dashboard.
            </div>
          ) : (
            list.map((c) => {
              const active = c.id === selectedId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left p-3.5 border-b border-slate-100 hover:bg-slate-50 transition-colors ${
                    active ? "bg-sky-50/70 border-l-4 border-l-sky-600" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {c.shipment.customerNameMasked ?? c.shipment.awb}
                    </span>
                    <div className="flex items-center gap-1">
                      {c.unreadCount > 0 && (
                        <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {c.unreadCount}
                        </span>
                      )}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600">
                        {c.language}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {c.shipment.awb} · {c.shipment.brand}
                  </p>
                  <p className="text-[11px] text-slate-600 truncate mt-1">
                    {c.messages[0]?.textMasked ?? "No messages"}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <StatusBadge value={c.state} />
                    <span className="text-[10px] text-slate-400 uppercase">{c.channel}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* MIDDLE PANEL: Active Chat */}
        <div className="lg:col-span-6 flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
          {!detail ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              Select a conversation from the left panel.
            </div>
          ) : (
            <>
              <div className="bg-[#0f172a] text-white px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">
                    {detail.shipment.customerNameMasked ?? "Customer"} ({detail.shipment.phoneMasked ?? "******"})
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {detail.shipment.awb} · {detail.shipment.brand} · {detail.language.toUpperCase()} · {detail.channel.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {detail.humanTakeover && <StatusBadge value="human_takeover" />}
                  <StatusBadge value={detail.state} />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-[#f1f5f9] p-4 space-y-2.5">
                {detail.messages.map((m) => {
                  const isCust = m.sender === "customer";
                  const isNote = m.isInternalNote;
                  return (
                    <div key={m.id} className={`flex ${isCust ? "justify-start" : "justify-end"}`}>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs shadow-xs ${
                          isNote
                            ? "bg-amber-100 text-amber-950 border border-amber-300"
                            : isCust
                            ? "bg-white text-slate-900 border border-slate-200"
                            : m.sender === "operator"
                            ? "bg-purple-700 text-white"
                            : "bg-[#0f172a] text-white"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-0.5 text-[10px] opacity-75">
                          {isNote ? <StickyNote className="h-3 w-3" /> : isCust ? <User className="h-3 w-3" /> : m.sender === "operator" ? <UserCheck className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                          <span className="uppercase font-semibold">{isNote ? "Internal Note" : m.sender}</span>
                          <span>· {new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                          {!isCust && !isNote && <span>· {m.deliveryStatus}</span>}
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">{m.textMasked}</p>
                      </div>
                    </div>
                  );
                })}
                {busy && <p className="text-[11px] text-slate-500 italic">Processing...</p>}
              </div>

              <div className="border-t border-slate-200 p-3 space-y-2 bg-white">
                <div className="flex items-center justify-between text-[11px]">
                  <label className="inline-flex items-center gap-1.5 text-slate-600">
                    <input type="checkbox" checked={noteMode} onChange={(e) => setNoteMode(e.target.checked)} />
                    Send as internal operator note (not sent to customer)
                  </label>
                  <button type="button" onClick={() => selectedId && void loadDetail(selectedId)} className="text-sky-600 hover:underline inline-flex items-center gap-1">
                    <RefreshCw className="h-3 w-3" /> Sync
                  </button>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!opText.trim()) return;
                    const txt = opText.trim();
                    setOpText("");
                    void sendAction({ type: noteMode ? "internal_note" : "operator_message", text: txt, operatorName });
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={opText}
                    onChange={(e) => setOpText(e.target.value)}
                    disabled={(detail.optedOut && !noteMode) || busy}
                    placeholder={noteMode ? "Add internal note..." : detail.optedOut ? "Customer opted out (STOP)" : "Reply as operator..."}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={(detail.optedOut && !noteMode) || busy || !opText.trim()}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 ${
                      noteMode ? "bg-amber-600 hover:bg-amber-700" : "bg-purple-700 hover:bg-purple-800"
                    }`}
                  >
                    <Send className="h-3 w-3" /> {noteMode ? "Note" : "Send"}
                  </button>
                </form>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!simText.trim()) return;
                    const txt = simText.trim();
                    setSimText("");
                    void sendAction({ type: "customer_message", text: txt });
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={simText}
                    onChange={(e) => setSimText(e.target.value)}
                    disabled={busy}
                    placeholder="Simulate customer reply (EN / Hinglish / HI / TA)..."
                    className="flex-1 rounded-lg border border-sky-200 bg-sky-50/40 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busy || !simText.trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
                  >
                    <Send className="h-3 w-3" /> Sim Customer
                  </button>
                </form>
              </div>
            </>
          )}
        </div>

        {/* RIGHT PANEL: Shipment, Takeover & Timeline */}
        <div className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-4 overflow-y-auto space-y-4">
          {!detail ? (
            <p className="text-xs text-slate-400">No shipment selected.</p>
          ) : (
            <>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Shipment & NDR</h2>
                <dl className="space-y-1.5 text-xs">
                  <div className="flex justify-between"><dt className="text-slate-500">AWB</dt><dd className="font-medium text-sky-700"><Link href={`/shipments/${detail.shipment.awb}`}>{detail.shipment.awb}</Link></dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Reason</dt><dd className="text-right">{detail.shipment.reasonCode.replaceAll("_", " ")}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd><StatusBadge value={detail.shipment.status} /></dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">City</dt><dd>{detail.shipment.city ?? "—"}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">COD</dt><dd>{detail.shipment.codAmount ? `₹${detail.shipment.codAmount}` : "Prepaid"}</dd></div>
                </dl>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Human Takeover</h2>
                <select
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                >
                  {OPERATORS.map((op) => <option key={op} value={op}>{op}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-1.5">
                  {!detail.humanTakeover ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void sendAction({ type: "takeover", operatorName })}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-purple-700 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-purple-800"
                    >
                      <Pause className="h-3 w-3" /> Take Over
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void sendAction({ type: "resume_ai", operatorName })}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-700 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-800"
                    >
                      <Play className="h-3 w-3" /> Resume AI
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendAction({ type: "assign", operatorName })}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Assign
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendAction({ type: "resolve", operatorName })}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3 w-3" /> Resolve
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendAction({ type: "close", operatorName })}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Permitted TMS Actions</h2>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendAction({ type: "trigger_action", actionType: "reattempt", operatorName, slot: "morning" })}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Schedule Tomorrow Morning
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendAction({ type: "trigger_action", actionType: "prepaid", operatorName })}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Switch COD → Prepaid
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendAction({ type: "trigger_action", actionType: "rto", operatorName })}
                    className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-left text-[11px] font-medium text-rose-700 hover:bg-rose-50"
                  >
                    Confirm RTO
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Timeline</h2>
                <ol className="space-y-2 border-l border-slate-200 pl-3 text-[11px]">
                  {detail.shipment.timeline.slice(0, 8).map((t) => (
                    <li key={t.id}>
                      <p className="font-medium text-slate-800">{t.eventType.replaceAll("_", " ")}</p>
                      <p className="text-slate-400">{t.actor} · {new Date(t.createdAt).toLocaleTimeString("en-IN")}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default function ConversationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading inbox...</div>}>
      <ConversationsInboxContent />
    </Suspense>
  );
}
