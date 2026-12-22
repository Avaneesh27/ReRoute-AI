import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getWhatsAppProvider, processMetaWebhookEvents } from "@/services/whatsapp.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const sp = new URL(request.url).searchParams;
  const mode = sp.get("hub.mode");
  const token = sp.get("hub.verify_token");
  const challenge = sp.get("hub.challenge");

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  const cfg = await prisma.integrationConfig.findUnique({ where: { provider: "whatsapp" } }).catch(() => null);

  if (mode === "subscribe" && challenge && token && (token === expectedToken || cfg?.verifyTokenEncrypted)) {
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
    console.error("WhatsApp webhook error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
