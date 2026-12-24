import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_ONLY } from "@/lib/auth/roles";
import { requireApiAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireApiAuth(ADMIN_ONLY);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const brands = await prisma.brandConfig.findMany({ orderBy: { brandName: "asc" } });
    return NextResponse.json({ items: brands });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load brand configs", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

const brandSchema = z.object({
  brandName: z.string().min(1).max(100),
  tone: z.enum(["polite_professional", "friendly_warm", "concise_formal"]),
  supportedLanguages: z.array(z.enum(["en", "hi", "hinglish", "ta"])).min(1),
  allowedActions: z.array(z.enum(["reattempt", "address_update", "prepaid", "rto"])).min(1),
  lowConfidenceThreshold: z.number().min(0.3).max(0.95).default(0.6),
  maxReminders: z.number().int().min(0).max(2).default(1),
  whatsappTemplates: z.record(z.string()).optional(),
  businessRules: z.record(z.unknown()).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ONLY);
  if (auth.errorResponse) return auth.errorResponse;
  if (auth.user.isDemo) {
    return NextResponse.json({ error: "Demo users cannot modify brand configurations." }, { status: 403 });
  }

  const parsed = brandSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const brand = await prisma.brandConfig.upsert({
      where: { brandName: parsed.data.brandName },
      create: {
        brandName: parsed.data.brandName,
        tone: parsed.data.tone,
        supportedLanguages: parsed.data.supportedLanguages,
        allowedActions: parsed.data.allowedActions,
        escalationRules: { lowConfidenceThreshold: parsed.data.lowConfidenceThreshold, escalateOnAbuse: true },
        conversationSettings: { maxReminders: parsed.data.maxReminders, reminderDelayMinutes: 30 },
        whatsappTemplates: (parsed.data.whatsappTemplates ?? {}) as object,
        businessRules: (parsed.data.businessRules ?? { allowSundayDelivery: false, maxDaysAhead: 3 }) as object,
      },
      update: {
        tone: parsed.data.tone,
        supportedLanguages: parsed.data.supportedLanguages,
        allowedActions: parsed.data.allowedActions,
        escalationRules: { lowConfidenceThreshold: parsed.data.lowConfidenceThreshold, escalateOnAbuse: true },
        conversationSettings: { maxReminders: parsed.data.maxReminders, reminderDelayMinutes: 30 },
        whatsappTemplates: parsed.data.whatsappTemplates ? (parsed.data.whatsappTemplates as object) : undefined,
        businessRules: parsed.data.businessRules ? (parsed.data.businessRules as object) : undefined,
      },
    });
    return NextResponse.json({ brand });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to save brand config", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
