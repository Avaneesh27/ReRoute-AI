import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_ONLY } from "@/lib/auth/roles";
import { requireApiAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { encryptPii } from "@/lib/pii";
import { safeApiError } from "@/lib/security";
import { getWhatsAppProvider } from "@/services/whatsapp.service";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireApiAuth(ADMIN_ONLY);
  if (auth.errorResponse) return auth.errorResponse;

  // 1. Supabase PostgreSQL
  let dbStatus: "connected" | "error" = "error";
  let dbDetail = "Database unreachable";
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "connected";
    dbDetail = "Connected to Supabase PostgreSQL";
  } catch (e) {
    console.error("[INTEGRATION_HEALTH] db error:", e instanceof Error ? e.message : "unknown");
    dbDetail = "Database connection check failed.";
  }

  // 2. TMS Sandbox
  let tmsStatus: "connected" | "not_configured" | "auth_failed" | "error" = "not_configured";
  let tmsDetail = "Missing TMS_API_KEY";
  if (process.env.TMS_API_KEY && process.env.TMS_BASE_URL) {
    try {
      const res = await fetch(`${process.env.TMS_BASE_URL.replace(/\/$/, "")}/v1/ndr?status=open&page=1&per_page=1`, {
        headers: { Authorization: `Bearer ${process.env.TMS_API_KEY}` },
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) {
        tmsStatus = "connected";
        tmsDetail = "Authenticated with Dellivery TMS Sandbox (HTTP 200)";
      } else if (res.status === 401 || res.status === 403) {
        tmsStatus = "auth_failed";
        tmsDetail = `TMS authentication failed (HTTP ${res.status})`;
      } else {
        tmsStatus = "error";
        tmsDetail = `TMS returned HTTP ${res.status}`;
      }
    } catch (e) {
      console.error("[INTEGRATION_HEALTH] tms error:", e instanceof Error ? e.message : "unknown");
      tmsStatus = "error";
      tmsDetail = "TMS connection check failed.";
    }
  }

  // 3. Gemini API
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const geminiStatus = geminiConfigured ? "connected" : "not_configured";
  const geminiDetail = geminiConfigured
    ? "GEMINI_API_KEY configured (gemini-2.5-flash)"
    : "Missing GEMINI_API_KEY (running deterministic fallback)";

  // 4. WhatsApp Cloud API
  const { provider, sandboxTestPhone, webhookVerified } = await getWhatsAppProvider();
  const waCheck = await provider.verifyConnection();
  const waConfig = await prisma.integrationConfig.findUnique({ where: { provider: "whatsapp" } }).catch(() => null);

  return NextResponse.json({
    supabase: {
      status: dbStatus,
      detail: dbDetail,
      missingVars: !process.env.DATABASE_URL ? ["DATABASE_URL", "DIRECT_URL"] : [],
    },
    tms: {
      status: tmsStatus,
      detail: tmsDetail,
      missingVars: !process.env.TMS_API_KEY ? ["TMS_BASE_URL", "TMS_API_KEY"] : [],
    },
    gemini: {
      status: geminiStatus,
      detail: geminiDetail,
      missingVars: geminiConfigured ? [] : ["GEMINI_API_KEY"],
    },
    whatsapp: {
      status: waCheck.status,
      detail: waCheck.detail,
      displayPhone: waCheck.displayPhone ?? null,
      webhookVerified: webhookVerified || Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
      phoneNumberId: waConfig?.phoneNumberId ?? process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
      businessAccountId: waConfig?.businessAccountId ?? process.env.WHATSAPP_BUSINESS_ACCOUNT_ID ?? "",
      sandboxTestPhone: sandboxTestPhone ?? "",
      hasAccessToken: Boolean(waConfig?.accessTokenEncrypted || process.env.WHATSAPP_ACCESS_TOKEN),
      missingVars: provider.missingEnvVars(),
    },
  });
}

const configSchema = z.object({
  provider: z.enum(["whatsapp", "tms"]),
  phoneNumberId: z.string().optional(),
  businessAccountId: z.string().optional(),
  accessToken: z.string().optional(),
  verifyToken: z.string().optional(),
  sandboxTestPhone: z.string().optional(),
  autoSyncEnabled: z.boolean().optional(),
  autoSyncIntervalMins: z.number().int().min(5).max(120).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ONLY);
  if (auth.errorResponse) return auth.errorResponse;
  if (auth.user.isDemo) {
    return NextResponse.json({ error: "Demo users cannot modify integration settings." }, { status: 403 });
  }

  const parsed = configSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  try {
    await prisma.integrationConfig.upsert({
      where: { provider: d.provider },
      create: {
        provider: d.provider,
        enabled: true,
        phoneNumberId: d.phoneNumberId || null,
        businessAccountId: d.businessAccountId || null,
        accessTokenEncrypted: d.accessToken ? encryptPii(d.accessToken) : null,
        verifyTokenEncrypted: d.verifyToken ? encryptPii(d.verifyToken) : null,
        sandboxTestPhone: d.sandboxTestPhone || null,
        autoSyncEnabled: d.autoSyncEnabled ?? false,
        autoSyncIntervalMins: d.autoSyncIntervalMins ?? 15,
      },
      update: {
        phoneNumberId: d.phoneNumberId !== undefined ? d.phoneNumberId || null : undefined,
        businessAccountId: d.businessAccountId !== undefined ? d.businessAccountId || null : undefined,
        accessTokenEncrypted: d.accessToken ? encryptPii(d.accessToken) : undefined,
        verifyTokenEncrypted: d.verifyToken ? encryptPii(d.verifyToken) : undefined,
        sandboxTestPhone: d.sandboxTestPhone !== undefined ? d.sandboxTestPhone || null : undefined,
        autoSyncEnabled: d.autoSyncEnabled,
        autoSyncIntervalMins: d.autoSyncIntervalMins,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return safeApiError("integrations_config_save", error, "Failed to save integration configuration.", 500);
  }
}
