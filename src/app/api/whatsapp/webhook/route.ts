import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decryptPii } from "@/lib/pii";
import { safeApiError, safeEqual } from "@/lib/security";
import { getWhatsAppProvider, processMetaWebhookEvents } from "@/services/whatsapp.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const sp = new URL(request.url).searchParams;
  const mode = sp.get("hub.mode");
  const token = sp.get("hub.verify_token");
  const challenge = sp.get("hub.challenge");

  const expectedEnvToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim() || null;
  const cfg = await prisma.integrationConfig
    .findUnique({ where: { provider: "whatsapp" } })
    .catch(() => null);

  let expectedDbToken: string | null = null;
  if (cfg?.verifyTokenEncrypted) {
    try {
      expectedDbToken = decryptPii(cfg.verifyTokenEncrypted);
    } catch {
      expectedDbToken = null;
    }
  }

  const matched =
    mode === "subscribe" &&
    Boolean(challenge) &&
    Boolean(token) &&
    (safeEqual(token, expectedEnvToken) || safeEqual(token, expectedDbToken));

  if (matched) {
    await prisma.integrationConfig
      .upsert({
        where: { provider: "whatsapp" },
        create: { provider: "whatsapp", webhookVerified: true },
        update: { webhookVerified: true },
      })
      .catch(() => null);
    return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }

  return NextResponse.json({ error: "Webhook verification failed" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  const { provider } = await getWhatsAppProvider();
  if (!provider.verifySignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  try {
    const summary = await processMetaWebhookEvents(payload);
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    return safeApiError("whatsapp_webhook", error, "Webhook processing failed", 500);
  }
}
