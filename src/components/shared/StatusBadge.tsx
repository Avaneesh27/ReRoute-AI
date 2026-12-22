import React from "react";

const STATUS_STYLES: Record<string, string> = {
  ndr_open: "bg-amber-50 text-amber-800 border-amber-200",
  reattempt_scheduled: "bg-emerald-50 text-emerald-800 border-emerald-200",
  address_updated: "bg-sky-50 text-sky-800 border-sky-200",
  prepaid: "bg-indigo-50 text-indigo-800 border-indigo-200",
  rto_confirmed: "bg-rose-50 text-rose-800 border-rose-200",
  opted_out: "bg-slate-100 text-slate-700 border-slate-300",
  human_takeover: "bg-purple-50 text-purple-800 border-purple-200",
  resolved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  closed_politely: "bg-slate-100 text-slate-700 border-slate-200",
  open: "bg-blue-50 text-blue-800 border-blue-200",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
};

export function StatusBadge({ value }: { value: string }) {
  const style = STATUS_STYLES[value] ?? "bg-slate-100 text-slate-700 border-slate-200";
  const label = value.replaceAll("_", " ");
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}>
      {label}
    </span>
  );
}
