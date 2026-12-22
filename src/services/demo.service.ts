import { prisma } from "@/lib/prisma";
import { encryptPii, hashPhone, maskPhone } from "@/lib/pii";
import { renderTemplate } from "@/lib/agent/messages";
import type { SupportedLanguage } from "@/lib/agent/types";

const LOCATIONS = [
  { city: "Pune", state: "Maharashtra", pincodes: ["411001", "411014", "411038", "411057"], streets: ["FC Road", "Kothrud", "Viman Nagar", "Hinjewadi Phase 2"] },
  { city: "Mumbai", state: "Maharashtra", pincodes: ["400001", "400013", "400050", "400076"], streets: ["Bandra West", "Lower Parel", "Powai", "Andheri East"] },
  { city: "Delhi", state: "Delhi", pincodes: ["110001", "110016", "110033", "110075"], streets: ["Hauz Khas", "Dwarka Sector 12", "Model Town", "Connaught Place"] },
  { city: "Bengaluru", state: "Karnataka", pincodes: ["560001", "560034", "560038", "560102"], streets: ["Indiranagar", "Koramangala", "HSR Layout", "Whitefield"] },
  { city: "Hyderabad", state: "Telangana", pincodes: ["500001", "500032", "500081", "500084"], streets: ["Madhapur", "Gachibowli", "Banjara Hills", "Kondapur"] },
  { city: "Chennai", state: "Tamil Nadu", pincodes: ["600001", "600020", "600040", "600096"], streets: ["Adyar", "Anna Nagar", "T Nagar", "Perungudi"] },
  { city: "Nagpur", state: "Maharashtra", pincodes: ["440001", "440010", "440022", "440025"], streets: ["Dharampeth", "Civil Lines", "Sitabuldi", "Pratap Nagar"] },
  { city: "Ahmedabad", state: "Gujarat", pincodes: ["380001", "380015", "380054", "380061"], streets: ["Satellite", "Navrangpura", "Bodakdev", "SG Highway"] },
];

const BRANDS = [
  "Wakefit",
  "Plum",
  "boAt",
  "Sugar Cosmetics",
  "Mamaearth",
  "Bewakoof",
  "Lenskart Lite",
  "Bombay Shaving Co",
  "Snitch",
  "The Souled Store",
];

const CUSTOMER_NAMES = [
  "Rahul Sharma", "Priya Nair", "Amit Patel", "Sneha Kulkarni", "Vikram Reddy",
  "Ananya Iyer", "Rohan Deshmukh", "Kavya Menon", "Arjun Verma", "Neha Joshi",
  "Siddharth Rao", "Pooja Gupta", "Karthik Subramanian", "Divya Krishnan", "Nikhil Jain",
];

const REASONS = [
  { code: "CUSTOMER_NOT_REACHABLE", remark: "Phone switched off / no answer at door" },
  { code: "ADDRESS_ISSUE", remark: "Incomplete flat number or missing landmark" },
  { code: "FUTURE_DELIVERY_REQUESTED", remark: "Customer requested delivery on another date" },
  { code: "COD_NOT_READY", remark: "Cash on delivery amount not ready" },
  { code: "CUSTOMER_REFUSED", remark: "Customer refused parcel at doorstep" },
  { code: "PREMISES_CLOSED", remark: "Office/home premises locked during attempt" },
  { code: "INCORRECT_PHONE", remark: "Number unreachable or incorrect digit" },
];

const RECOVERY_PROFILES = [
  { status: "reattempt_scheduled", recoveryStatus: "rescheduled", convState: "resolved", convStatus: "closed", weight: 28 },
  { status: "address_updated", recoveryStatus: "address_corrected", convState: "resolved", convStatus: "closed", weight: 16 },
  { status: "prepaid", recoveryStatus: "prepaid_completed", convState: "resolved", convStatus: "closed", weight: 12 },
  { status: "ndr_open", recoveryStatus: "pending_customer", convState: "awaiting_customer", convStatus: "open", weight: 14 },
  { status: "ndr_open", recoveryStatus: "awaiting_confirmation", convState: "collecting_details", convStatus: "open", weight: 8 },
  { status: "rto_confirmed", recoveryStatus: "rto_confirmed", convState: "rto_confirmed", convStatus: "closed", weight: 10 },
  { status: "ndr_open", recoveryStatus: "human_takeover", convState: "human_takeover", convStatus: "open", weight: 7 },
  { status: "opted_out", recoveryStatus: "opted_out", convState: "opted_out", convStatus: "closed", weight: 5 },
];

const LANGS: SupportedLanguage[] = ["en", "hinglish", "hi", "ta"];

function pickWeightedProfile(idx: number) {
  const roll = (idx * 37) % 100;
  let acc = 0;
  for (const p of RECOVERY_PROFILES) {
    acc += p.weight;
    if (roll < acc) return p;
  }
  return RECOVERY_PROFILES[0];
}

function customerReplyFor(lang: SupportedLanguage, reasonCode: string, state: string): string {
  if (state === "opted_out") return "STOP";
  if (state === "human_takeover") return "Please connect me to a human support executive.";
  if (reasonCode === "ADDRESS_ISSUE") {
    if (lang === "hinglish") return "Flat 402, Sai Residency, near HDFC ATM, pincode 411038 bhej do.";
    if (lang === "hi") return "फ्लैट 402, साईं रेजीडेंसी, एचडीएफसी एटीएम के पास भेज दें।";
    if (lang === "ta") return "பிளாட் 402, சாய் ரெசிடென்சி, HDFC ATM அருகில் அனுப்பவும்.";
    return "Flat 402, Sai Residency, near HDFC ATM, please deliver here.";
  }
  if (reasonCode === "COD_NOT_READY") {
    if (lang === "hinglish") return "COD nahi, online prepaid payment link bhej do.";
    if (lang === "hi") return "नकद नहीं है, कृपया ऑनलाइन प्रीपेड भुगतान लिंक भेजें।";
    if (lang === "ta") return "பணம் இல்லை, ஆன்லைன் Prepaid இணைப்பு அனுப்பவும்.";
    return "Cash not ready, please switch to online prepaid payment.";
  }
  if (reasonCode === "CUSTOMER_REFUSED") {
    return lang === "hinglish" ? "Order cancel kar do, nahi chahiye." : "Please cancel and return this order.";
  }
  if (lang === "hinglish") return "Kal subah delivery kar do please.";
  if (lang === "hi") return "कृपया कल सुबह डिलीवरी कर दें।";
  if (lang === "ta") return "நாளை காலை டெலிவரி செய்யுங்கள்.";
  return "Please reschedule delivery for tomorrow morning.";
}

export async function clearDemoData(): Promise<{ deletedShipments: number }> {
  const res = await prisma.shipment.deleteMany({ where: { isDemo: true } });
  return { deletedShipments: res.count };
}

export async function getDemoStats() {
  const [demoShipments, realShipments] = await Promise.all([
    prisma.shipment.count({ where: { isDemo: true } }),
    prisma.shipment.count({ where: { isDemo: false } }),
  ]);
  return { demoShipments, realShipments };
}

export async function generateDemoData(count = 200, resetFirst = false) {
  const targetCount = Math.min(500, Math.max(1, count));
  if (resetFirst) {
    await clearDemoData();
  }

  // Seed default brand configs idempotently
  for (const brandName of BRANDS) {
    await prisma.brandConfig.upsert({
      where: { brandName },
      create: {
        brandName,
        tone: "polite_professional",
        supportedLanguages: ["en", "hi", "hinglish", "ta"],
        allowedActions: ["reattempt", "address_update", "prepaid", "rto"],
        whatsappTemplates: {
          reattempt: "ndr_reattempt_v1",
          address: "ndr_address_fix_v1",
          prepaid: "ndr_cod_prepaid_v1",
        },
        businessRules: { allowSundayDelivery: false, maxDaysAhead: 3 },
      },
      update: {},
    });
  }

  const now = Date.now();
  const awbs = Array.from({ length: targetCount }, (_, idx) => `DLVDEMO${String(100001 + idx)}`);
  const existingRows = await prisma.shipment.findMany({
    where: { awb: { in: awbs } },
    select: { awb: true },
  });
  const existingSet = new Set(existingRows.map((r) => r.awb));
  const indicesToCreate = Array.from({ length: targetCount }, (_, idx) => idx + 1).filter(
    (i) => !existingSet.has(`DLVDEMO${String(100000 + i)}`)
  );

  let createdCount = 0;
  const CHUNK_SIZE = 10;

  for (let start = 0; start < indicesToCreate.length; start += CHUNK_SIZE) {
    const chunk = indicesToCreate.slice(start, start + CHUNK_SIZE);
    await Promise.all(
      chunk.map(async (i) => {
        const awb = `DLVDEMO${String(100000 + i)}`;
        const loc = LOCATIONS[i % LOCATIONS.length];
        const brand = BRANDS[i % BRANDS.length];
        const custName = CUSTOMER_NAMES[i % CUSTOMER_NAMES.length];
        const reason = REASONS[i % REASONS.length];
        const profile = pickWeightedProfile(i);
        const lang: SupportedLanguage = loc.city === "Chennai" && i % 2 === 0 ? "ta" : LANGS[i % LANGS.length];
        const phone = `98${String(10000000 + ((i * 7919) % 89999999)).slice(0, 8)}`;
        const pincode = loc.pincodes[i % loc.pincodes.length];
        const street = loc.streets[i % loc.streets.length];
        const line1 = `${10 + (i % 90)}, ${street}`;
        const daysAgo = i % 10;
        const createdAt = new Date(now - daysAgo * 86_400_000 - (i % 12) * 3_600_000);
        const updatedAt = new Date(createdAt.getTime() + (15 + (i % 90)) * 60_000);
        const isCod = i % 5 !== 0;
        const codAmount = isCod ? 399 + (i % 12) * 150 : null;
        const greeting = renderTemplate(lang, "greeting_unreachable", { brand, awb });
        const customerReply = customerReplyFor(lang, reason.code, profile.convState);
        const isResolved = profile.convStatus === "closed";

        const actionType =
          profile.status === "reattempt_scheduled"
            ? "reattempt"
            : profile.status === "address_updated"
            ? "address_update"
            : profile.status === "prepaid"
            ? "prepaid"
            : profile.status === "rto_confirmed"
            ? "rto"
            : "opt_out";
        const hasAction = ["reattempt_scheduled", "address_updated", "prepaid", "rto_confirmed", "opted_out"].includes(
          profile.status
        );

        await prisma.shipment.create({
          data: {
            awb,
            brand,
            reasonCode: reason.code,
            courierRemark: reason.remark,
            attemptNo: (i % 3) + 1,
            attemptedAt: createdAt,
            paymentMode: isCod ? "COD" : "PREPAID",
            codAmount: codAmount ?? undefined,
            customerNameEncrypted: encryptPii(custName),
            customerNameMasked: `${custName.split(" ")[0]} ${custName.split(" ")[1]?.[0] ?? ""}.`,
            phoneEncrypted: encryptPii(phone),
            phoneMasked: maskPhone(phone),
            phoneHash: hashPhone(phone),
            preferredLang: lang,
            addressLine1Encrypted: encryptPii(line1),
            city: loc.city,
            state: loc.state,
            pincodeEncrypted: encryptPii(pincode),
            pincodeMasked: `${pincode.slice(0, 2)}****`,
            status: profile.status,
            recoveryStatus: profile.recoveryStatus,
            isDemo: true,
            rawNdr: { demo: true, awb, reason_code: reason.code, city: loc.city },
            createdAt,
            updatedAt,
            ndrEvents: {
              create: {
                ndrId: `NDR-DEMO-${100000 + i}`,
                reasonCode: reason.code,
                attemptedAt: createdAt,
                raw: { demo: true, awb, reason_code: reason.code },
                createdAt,
              },
            },
            timeline: {
              create: [
                {
                  eventType: "ndr_received",
                  actor: "demo_seed",
                  metadata: { reasonCode: reason.code },
                  createdAt,
                },
                {
                  eventType: "conversation_started",
                  actor: "ai_agent",
                  metadata: { language: lang },
                  createdAt: new Date(createdAt.getTime() + 60_000),
                },
                ...(hasAction
                  ? [
                      {
                        eventType: `${actionType}_completed`,
                        actor: "ai_agent",
                        metadata: { demo: true },
                        createdAt: updatedAt,
                      },
                    ]
                  : []),
              ],
            },
            ...(hasAction
              ? {
                  actions: {
                    create: {
                      actionType,
                      idempotencyKey: `demo:${actionType}:${awb}`,
                      payload: { demo: true, status: profile.status },
                      status: "succeeded",
                      response: { ok: true, demo: true },
                      createdAt: updatedAt,
                      updatedAt,
                    },
                  },
                }
              : {}),
            conversations: {
              create: {
                status: profile.convStatus,
                state: profile.convState,
                language: lang,
                isDemo: true,
                channel: i % 3 === 0 ? "whatsapp" : "web",
                humanTakeover: profile.convState === "human_takeover",
                optedOut: profile.convState === "opted_out",
                unreadCount: profile.convStatus === "open" ? 1 : 0,
                lastMessageAt: updatedAt,
                resolvedAt: isResolved ? updatedAt : null,
                createdAt,
                updatedAt,
                messages: {
                  create: [
                    {
                      sender: "ai",
                      textMasked: greeting,
                      language: lang,
                      deliveryStatus: "read",
                      channel: i % 3 === 0 ? "whatsapp" : "web",
                      createdAt,
                    },
                    {
                      sender: "customer",
                      textMasked: customerReply,
                      language: lang,
                      deliveryStatus: "delivered",
                      channel: i % 3 === 0 ? "whatsapp" : "web",
                      createdAt: new Date(createdAt.getTime() + 4 * 60_000),
                    },
                  ],
                },
                agentExecutions: {
                  create: {
                    intent:
                      profile.status === "reattempt_scheduled"
                        ? "schedule_reattempt"
                        : profile.status === "address_updated"
                        ? "update_address"
                        : profile.status === "prepaid"
                        ? "switch_prepaid"
                        : profile.status === "rto_confirmed"
                        ? "confirm_rto"
                        : profile.status === "opted_out"
                        ? "opt_out"
                        : "unclear",
                    detectedLanguage: lang,
                    confidence: profile.convState === "human_takeover" ? 0.48 : 0.93,
                    latencyMs: 320 + (i % 450),
                    promptTokens: 210,
                    completionTokens: 64,
                    estimatedCostInr: 0.018,
                    model: "gemini-2.5-flash",
                  },
                },
                ...(profile.convState === "human_takeover"
                  ? {
                      humanAssignments: {
                        create: {
                          operatorName: i % 2 === 0 ? "Fatima Khan" : "Rohan Mehta",
                          status: "assigned",
                          reason: "Low confidence / customer requested executive",
                          assignedAt: updatedAt,
                        },
                      },
                    }
                  : {}),
              },
            },
          },
        });
        createdCount++;
      })
    );
  }

  return {
    createdCount,
    ...(await getDemoStats()),
  };
}
