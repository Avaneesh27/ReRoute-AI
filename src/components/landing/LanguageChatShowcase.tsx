"use client";

import React, { useState } from "react";
import { Bot, CheckCircle2, MessageCircle, RefreshCw, Sparkles, User } from "lucide-react";

type LangKey = "en" | "hi" | "hinglish" | "ta";

interface ConvoScript {
  label: string;
  scriptTag: string;
  ndrAlert: string;
  customerReply: string;
  intentJson: string;
  slotPrompt: string;
  customerConfirm: string;
  aiConfirm: string;
  tmsLog: string;
}

const SCRIPTS: Record<LangKey, ConvoScript> = {
  en: {
    label: "English",
    scriptTag: "en · Latin",
    ndrAlert: "Hi! Your Wakefit order (DLVDEMO100160) couldn't be delivered as you were unreachable. When works best to re-attempt?",
    customerReply: "I wasn't at home today. Can you try tomorrow?",
    intentJson: '{ "intent": "schedule_reattempt", "language": "en", "day_offset": 1, "preferred_slot": null }',
    slotPrompt: "Got it — tomorrow is available. Which slot works best: morning, afternoon, or evening?",
    customerConfirm: "Morning works great, thanks!",
    aiConfirm: "Your Wakefit delivery (DLVDEMO100160) is rescheduled for tomorrow (morning). Thank you!",
    tmsLog: "POST /v1/shipments/DLVDEMO100160/reattempt · 200 OK (Sample)",
  },
  hi: {
    label: "हिंदी (Hindi)",
    scriptTag: "hi · Devanagari",
    ndrAlert: "नमस्ते! आपका Wakefit ऑर्डर (DLVDEMO100160) डिलीवर नहीं हो सका क्योंकि संपर्क नहीं हो पाया। कृपया पसंदीदा दिन बताएं।",
    customerReply: "मैं घर पर नहीं था, कल भेज दीजिए।",
    intentJson: '{ "intent": "schedule_reattempt", "language": "hi", "day_offset": 1, "preferred_slot": null }',
    slotPrompt: "कल की तारीख नोट कर ली है। कौन सा समय ठीक रहेगा: सुबह, दोपहर या शाम?",
    customerConfirm: "सुबह का समय ठीक रहेगा।",
    aiConfirm: "आपका Wakefit ऑर्डर (DLVDEMO100160) कल सुबह के लिए पुनः शेड्यूल हो गया है। धन्यवाद!",
    tmsLog: "POST /v1/shipments/DLVDEMO100160/reattempt · 200 OK (Sample)",
  },
  hinglish: {
    label: "Hinglish",
    scriptTag: "hinglish · Roman",
    ndrAlert: "Namaste! Aapka Wakefit order (DLVDEMO100160) deliver nahi ho paya kyunki aap reachable nahi the. Re-attempt kab karein?",
    customerReply: "Main ghar pe nahi tha, kal bhej dena.",
    intentJson: '{ "intent": "schedule_reattempt", "language": "hinglish", "day_offset": 1, "preferred_slot": null }',
    slotPrompt: "Date note kar li hai. Kaunsa slot theek rahega: morning, afternoon, ya evening?",
    customerConfirm: "Kal subah delivery kar do please.",
    aiConfirm: "Aapka Wakefit order (DLVDEMO100160) kal morning ke liye reschedule ho gaya hai. Dhanyavaad!",
    tmsLog: "POST /v1/shipments/DLVDEMO100160/reattempt · 200 OK (Sample)",
  },
  ta: {
    label: "தமிழ் (Tamil)",
    scriptTag: "ta · Tamil",
    ndrAlert: "வணக்கம்! உங்கள் Wakefit ஆர்டர் (DLVDEMO100160) டெலிவரி செய்யப்படவில்லை. விருப்பமான தேதியை பகிரவும்.",
    customerReply: "இன்று வீட்டில் இல்லை, நாளை அனுப்புங்கள்.",
    intentJson: '{ "intent": "schedule_reattempt", "language": "ta", "day_offset": 1, "preferred_slot": null }',
    slotPrompt: "நாளை தேதி பதிவு செய்யப்பட்டது. காலை, மதியம் அல்லது மாலை — எது வசதியானது?",
    customerConfirm: "காலை நேரம் வசதியானது.",
    aiConfirm: "உங்கள் Wakefit ஆர்டர் (DLVDEMO100160) நாளை காலை மறுடெலிவரிக்கு திட்டமிடப்பட்டுள்ளது. நன்றி!",
    tmsLog: "POST /v1/shipments/DLVDEMO100160/reattempt · 200 OK (Sample)",
  },
};

export function LanguageChatShowcase() {
  const [lang, setLang] = useState<LangKey>("hinglish");
  const script = SCRIPTS[lang];

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      <div className="lg:col-span-4 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00D4FF]">
          Multilingual AI Engine
        </p>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          AI That Speaks Your Customer&apos;s Language.
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Switch languages below to preview how ReRoute AI detects intent, asks only for missing fields,
          validates business rules, and confirms only after TMS write-back succeeds.
        </p>

        <div className="flex flex-wrap gap-2 pt-2" role="tablist" aria-label="Sample conversation language">
          {(Object.keys(SCRIPTS) as LangKey[]).map((key) => {
            const active = lang === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLang(key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold border transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#2563EB] to-[#00D4FF]/90 text-white border-transparent shadow-[0_0_20px_-6px_rgba(0,212,255,0.6)]"
                    : "bg-[#0D1730] text-slate-300 border-slate-700 hover:border-cyan-400/50"
                }`}
              >
                {SCRIPTS[key].label}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0A1022]/80 p-3.5 text-[11px] text-slate-400 space-y-1">
          <p className="font-semibold text-slate-200">Sample Interaction Notice</p>
          <p>Messages and TMS responses shown here are illustrative sample flows demonstrating our real orchestrator.</p>
        </div>
      </div>

      <div className="lg:col-span-8 rr-glass rounded-2xl overflow-hidden border border-slate-800/90 shadow-2xl">
        {/* Chat Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0A1022] border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
              <MessageCircle className="h-4 w-4 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">WhatsApp Recovery · Sample Flow</p>
              <p className="text-[10px] text-slate-400">{script.scriptTag} · PII Masked</p>
            </div>
          </div>
          <span className="rounded-full bg-cyan-500/10 border border-cyan-400/30 px-2.5 py-0.5 text-[10px] font-medium text-[#00D4FF]">
            Demo Sample
          </span>
        </div>

        {/* Animated Conversation Thread */}
        <div key={lang} className="p-5 space-y-3 text-xs bg-[#050816]/70">
          {/* 1. NDR Alert */}
          <div className="rr-msg-in max-w-[85%] ml-auto rounded-2xl rounded-tr-sm bg-[#2563EB]/20 border border-blue-400/30 px-4 py-2.5 text-blue-50">
            <span className="flex items-center gap-1.5 text-[10px] text-[#00D4FF] mb-1 font-medium">
              <Bot className="h-3 w-3" /> 1. NDR Notification
            </span>
            {script.ndrAlert}
          </div>

          {/* 2. Customer Reply */}
          <div className="rr-msg-in max-w-[80%] rounded-2xl rounded-tl-sm bg-[#0D1730] border border-slate-700/80 px-4 py-2.5 text-slate-100" style={{ animationDelay: "80ms" }}>
            <span className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1 font-medium">
              <User className="h-3 w-3" /> 2. Customer Reply
            </span>
            {script.customerReply}
          </div>

          {/* 3. AI Intent JSON */}
          <div className="rr-msg-in rounded-xl bg-violet-500/10 border border-violet-400/25 px-3.5 py-2 font-mono text-[10px] text-violet-200 flex items-start gap-2" style={{ animationDelay: "160ms" }}>
            <Sparkles className="h-3.5 w-3.5 text-[#795BFF] shrink-0 mt-0.5" />
            <div className="min-w-0 break-all">
              <span className="text-violet-300 font-semibold">3. AI Intent Extraction:</span> {script.intentJson}
            </div>
          </div>

          {/* 4. Collect Slot */}
          <div className="rr-msg-in max-w-[82%] ml-auto rounded-2xl rounded-tr-sm bg-[#2563EB]/20 border border-blue-400/30 px-4 py-2.5 text-blue-50" style={{ animationDelay: "240ms" }}>
            <span className="block text-[10px] text-[#00D4FF] mb-1 font-medium">4. Collect Missing Slot</span>
            {script.slotPrompt}
          </div>

          {/* 4b. Customer Slot */}
          <div className="rr-msg-in max-w-[75%] rounded-2xl rounded-tl-sm bg-[#0D1730] border border-slate-700/80 px-4 py-2.5 text-slate-100" style={{ animationDelay: "320ms" }}>
            {script.customerConfirm}
          </div>

          {/* 5. Confirm */}
          <div className="rr-msg-in max-w-[85%] ml-auto rounded-2xl rounded-tr-sm bg-emerald-500/15 border border-emerald-400/30 px-4 py-2.5 text-emerald-50" style={{ animationDelay: "400ms" }}>
            <span className="flex items-center gap-1.5 text-[10px] text-emerald-300 mb-1 font-medium">
              <CheckCircle2 className="h-3 w-3" /> 5. Confirmed Recovery
            </span>
            {script.aiConfirm}
          </div>

          {/* 6. TMS Sync */}
          <div className="rr-msg-in rounded-xl bg-slate-900/90 border border-emerald-400/25 px-3.5 py-2 font-mono text-[10px] text-emerald-300 flex items-center gap-2" style={{ animationDelay: "480ms" }}>
            <RefreshCw className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>6. {script.tmsLog}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
