"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, User, UserCheck, Send, Play, Pause } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface ChatMessage {
  id: string;
  sender: string;
  textMasked: string;
  language: string | null;
  deliveryStatus: string;
  createdAt: string;
}

interface ConversationDetail {
  id: string;
  status: string;
  state: string;
  language: string;
  humanTakeover: boolean;
  optedOut: boolean;
  shipment: {
    awb: string;
    brand: string;
    reasonCode: string;
    status: string;
    city: string | null;
    codAmount: number | null;
    courierRemark: string | null;
  };
  messages: ChatMessage[];
  agentExecutions: Array<{
    id: string;
    intent: string | null;
    detectedLanguage: string | null;
    confidence: number | null;
    latencyMs: number;
    model: string;
  }>;
}

export default function ChatPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = use(params);
  const [conv, setConv] = useState<ConversationDetail | null>(null);
  const [simText, setSimText] = useState("");
  const [opText, setOpText] = useState("");
  const [operatorName, setOperatorName] = useState("Fatima (NDR Lead)");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/conversations/${conversationId}`, { cache: "no-store" });
    const json = await res.json();
    if (json.conversation) setConv(json.conversation);
  };

  useEffect(() => {
    void load();
  }, [conversationId]);

  const sendAction = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mb-4 flex items-center justify-between">
        <Link href="/conversations" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to Conversations
        </Link>
        {conv && (
          <div className="flex items-center gap-2">
            {!conv.humanTakeover ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendAction({ type: "takeover", operatorName })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-purple-800"
              >
                <Pause className="h-3.5 w-3.5" /> Take Over (Pause AI)
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendAction({ type: "resume_ai", operatorName })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
              >
                <Play className="h-3.5 w-3.5" /> Resume AI
              </button>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">
          {error}
        </div>
      )}

      {!conv ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
          Loading conversation...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* WhatsApp-style Chat */}
          <div className="lg:col-span-2 flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden h-[680px]">
            <div className="border-b border-slate-200 bg-[#0f172a] text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">{conv.shipment.awb} · {conv.shipment.brand}</p>
                <p className="text-[11px] text-slate-300">
                  {conv.shipment.reasonCode} · Language: {conv.language.toUpperCase()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {conv.humanTakeover && <StatusBadge value="human_takeover" />}
                {conv.optedOut && <StatusBadge value="opted_out" />}
                <StatusBadge value={conv.state} />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#f1f5f9] p-4 space-y-3">
              {conv.messages.map((m) => {
                const isCustomer = m.sender === "customer";
                return (
                  <div key={m.id} className={`flex ${isCustomer ? "justify-start" : "justify-end"}`}>
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                        isCustomer
                          ? "bg-white text-slate-900 border border-slate-200"
                          : m.sender === "operator"
                          ? "bg-purple-700 text-white"
                          : "bg-[#0f172a] text-white"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1 text-[10px] opacity-75">
                        {isCustomer ? <User className="h-3 w-3" /> : m.sender === "operator" ? <UserCheck className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                        <span className="uppercase font-medium">{m.sender}</span>
                        <span>· {new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                        {!isCustomer && <span>· {m.deliveryStatus}</span>}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.textMasked}</p>
                    </div>
                  </div>
                );
              })}
              {busy && (
                <div className="text-xs text-slate-500 italic">Agent is typing...</div>
              )}
            </div>

            {/* Dual Input: Operator Reply + Customer Simulator */}
            <div className="border-t border-slate-200 bg-white p-3 space-y-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!opText.trim()) return;
                  const txt = opText.trim();
                  setOpText("");
                  void sendAction({ type: "operator_message", text: txt, operatorName });
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={opText}
                  onChange={(e) => setOpText(e.target.value)}
                  disabled={conv.optedOut || busy}
                  placeholder={conv.optedOut ? "Customer opted out (STOP)" : "Send manual operator reply..."}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={conv.optedOut || busy || !opText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-purple-700 px-4 py-2 text-xs font-medium text-white hover:bg-purple-800 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" /> Operator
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
                  placeholder="Simulate customer message (EN / Hinglish / HI / TA)..."
                  className="flex-1 rounded-lg border border-sky-200 bg-sky-50/40 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy || !simText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" /> Simulate Customer
                </button>
              </form>
            </div>
          </div>

          {/* Right Sidebar: Shipment & AI Telemetry */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Shipment Summary</h2>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between"><dt className="text-slate-500">AWB</dt><dd className="font-medium text-sky-700"><Link href={`/shipments/${conv.shipment.awb}`}>{conv.shipment.awb}</Link></dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd><StatusBadge value={conv.shipment.status} /></dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">City</dt><dd>{conv.shipment.city ?? "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">COD Amount</dt><dd>{conv.shipment.codAmount ? `₹${conv.shipment.codAmount}` : "Prepaid"}</dd></div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">Active Operator Identity</label>
              <input
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">AI Intent Telemetry</h2>
              {conv.agentExecutions.length === 0 ? (
                <p className="text-xs text-slate-400">No AI executions recorded yet.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {conv.agentExecutions.map((ex) => (
                    <li key={ex.id} className="rounded-lg border border-slate-100 p-2.5">
                      <div className="flex justify-between font-medium text-slate-800">
                        <span>{ex.intent ?? "unknown"}</span>
                        <span>{ex.confidence ? `${Math.round(ex.confidence * 100)}%` : "—"}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {ex.model} · {ex.detectedLanguage} · {ex.latencyMs}ms
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
