import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { GET as verifyWebhook, POST as receiveWebhook } from "@/app/api/whatsapp/webhook/route";
import { MetaWhatsAppProvider, parseMetaWebhookPayload } from "@/lib/whatsapp/meta-provider";
import { processMetaWebhookEvents } from "@/services/whatsapp.service";
import { clearDemoData } from "@/services/demo.service";
import { prisma } from "@/lib/prisma";

describe("WhatsApp Integration & Demo Isolation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.WHATSAPP_VERIFY_TOKEN;
    delete process.env.WHATSAPP_APP_SECRET;
  });

  it("verifies Meta webhook hub.challenge when verify_token matches", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "dellivery-verify-123";
    vi.spyOn(prisma.integrationConfig, "findUnique").mockResolvedValueOnce(null);
    vi.spyOn(prisma.integrationConfig, "upsert").mockResolvedValueOnce({} as never);

    const req = new NextRequest(
      "http://localhost:3000/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=dellivery-verify-123&hub.challenge=CHALLENGE_OK"
    );
    const res = await verifyWebhook(req);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("CHALLENGE_OK");
  });

  it("rejects Meta webhook verification with wrong token", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "dellivery-verify-123";
    vi.spyOn(prisma.integrationConfig, "findUnique").mockResolvedValueOnce(null);

    const req = new NextRequest(
      "http://localhost:3000/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=CHALLENGE_OK"
    );
    const res = await verifyWebhook(req);
    expect(res.status).toBe(403);
  });

  it("verifies x-hub-signature-256 HMAC signatures", () => {
    const provider = new MetaWhatsAppProvider({ appSecret: "my-secret" });
    const body = JSON.stringify({ object: "whatsapp_business_account" });
    const sig = "sha256=" + createHmac("sha256", "my-secret").update(body).digest("hex");
    expect(provider.verifySignature(body, sig)).toBe(true);
    expect(provider.verifySignature(body, "sha256=deadbeef")).toBe(false);
  });

  it("rejects POST webhook with invalid signature", async () => {
    process.env.WHATSAPP_APP_SECRET = "my-secret";
    vi.spyOn(prisma.integrationConfig, "findUnique").mockResolvedValueOnce(null);

    const req = new NextRequest("http://localhost:3000/api/whatsapp/webhook", {
      method: "POST",
      headers: { "x-hub-signature-256": "sha256=invalid" },
      body: JSON.stringify({ entry: [] }),
    });
    const res = await receiveWebhook(req);
    expect(res.status).toBe(401);
  });

  it("parses and deduplicates Meta webhook status updates", async () => {
    const payload = {
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [{ id: "wamid.123", status: "delivered" }],
              },
            },
          ],
        },
      ],
    };
    const parsed = parseMetaWebhookPayload(payload);
    expect(parsed.statuses).toHaveLength(1);
    expect(parsed.statuses[0].status).toBe("delivered");

    vi.spyOn(prisma.whatsAppWebhookEvent, "findUnique").mockResolvedValueOnce({ id: "dup" } as never);
    vi.spyOn(prisma.integrationConfig, "findUnique").mockResolvedValueOnce(null);

    const summary = await processMetaWebhookEvents(payload);
    expect(summary.duplicateEvents).toBe(1);
    expect(summary.processedStatuses).toBe(0);
  });

  it("clearDemoData deletes only isDemo=true shipments", async () => {
    const deleteSpy = vi.spyOn(prisma.shipment, "deleteMany").mockResolvedValueOnce({ count: 200 });
    const res = await clearDemoData();
    expect(deleteSpy).toHaveBeenCalledWith({ where: { isDemo: true } });
    expect(res.deletedShipments).toBe(200);
  });
});
