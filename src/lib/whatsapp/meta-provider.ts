import { createHmac, timingSafeEqual } from "node:crypto";
import type {
  IncomingWhatsAppMessage,
  IntegrationStatus,
  WhatsAppProvider,
  WhatsAppSendResult,
  WhatsAppStatusUpdate,
} from "./types";

export interface MetaCredentials {
  accessToken?: string;
  phoneNumberId?: string;
  businessAccountId?: string;
  verifyToken?: string;
  appSecret?: string;
}

export class MetaWhatsAppProvider implements WhatsAppProvider {
  readonly name = "meta_cloud_api";
  private readonly creds: MetaCredentials;

  constructor(creds?: MetaCredentials) {
    this.creds = {
      accessToken: creds?.accessToken ?? process.env.WHATSAPP_ACCESS_TOKEN?.trim(),
      phoneNumberId: creds?.phoneNumberId ?? process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
      businessAccountId: creds?.businessAccountId ?? process.env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim(),
      verifyToken: creds?.verifyToken ?? process.env.WHATSAPP_VERIFY_TOKEN?.trim(),
      appSecret: creds?.appSecret ?? process.env.WHATSAPP_APP_SECRET?.trim(),
    };
  }

  isConfigured(): boolean {
    return Boolean(this.creds.accessToken && this.creds.phoneNumberId);
  }

  missingEnvVars(): string[] {
    const missing: string[] = [];
    if (!this.creds.accessToken) missing.push("WHATSAPP_ACCESS_TOKEN");
    if (!this.creds.phoneNumberId) missing.push("WHATSAPP_PHONE_NUMBER_ID");
    if (!this.creds.businessAccountId) missing.push("WHATSAPP_BUSINESS_ACCOUNT_ID");
    if (!this.creds.verifyToken) missing.push("WHATSAPP_VERIFY_TOKEN");
    return missing;
  }

  verifySignature(rawBody: string, signatureHeader: string | null): boolean {
    if (!this.creds.appSecret) {
      // Allow when appSecret is not set in local dev, but fail closed if header is present & invalid
      return !signatureHeader;
    }
    if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
      return false;
    }
    const expected = createHmac("sha256", this.creds.appSecret).update(rawBody).digest("hex");
    const provided = signatureHeader.slice("sha256=".length);
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(provided, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async verifyConnection(): Promise<{ status: IntegrationStatus; detail: string; displayPhone?: string }> {
    if (!this.isConfigured()) {
      return {
        status: "not_configured",
        detail: `Missing: ${this.missingEnvVars().join(", ")}`,
      };
    }

    try {
      const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(this.creds.phoneNumberId!)}?fields=display_phone_number,verified_name`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${this.creds.accessToken}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (res.status === 401 || res.status === 403) {
        return { status: "auth_failed", detail: `Meta API returned HTTP ${res.status}` };
      }
      if (!res.ok) {
        return { status: "error", detail: `Meta API returned HTTP ${res.status}` };
      }
      const json = (await res.json()) as { display_phone_number?: string; verified_name?: string };
      return {
        status: "connected",
        detail: `Connected (${json.verified_name ?? "WhatsApp Business"})`,
        displayPhone: json.display_phone_number,
      };
    } catch (err) {
      return {
        status: "error",
        detail: err instanceof Error ? err.message : "Network error",
      };
    }
  }

  async sendText(toPhone: string, text: string): Promise<WhatsAppSendResult> {
    if (!this.isConfigured()) {
      return { ok: false, error: "WhatsApp Cloud API not configured", mode: "not_configured" };
    }

    const normalized = toPhone.replace(/\D/g, "");
    const to = normalized.length === 10 ? `91${normalized}` : normalized;

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(this.creds.phoneNumberId!)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.creds.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "text",
          text: { body: text },
        }),
        signal: AbortSignal.timeout(15_000),
      }
    );

    const json = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };
    if (!res.ok) {
      return {
        ok: false,
        error: json.error?.message ?? `HTTP ${res.status}`,
        mode: "live",
      };
    }
    return {
      ok: true,
      externalMessageId: json.messages?.[0]?.id,
      mode: "live",
    };
  }

  async sendTemplate(
    toPhone: string,
    templateName: string,
    langCode: string,
    params: string[]
  ): Promise<WhatsAppSendResult> {
    if (!this.isConfigured()) {
      return { ok: false, error: "WhatsApp Cloud API not configured", mode: "not_configured" };
    }

    const normalized = toPhone.replace(/\D/g, "");
    const to = normalized.length === 10 ? `91${normalized}` : normalized;

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(this.creds.phoneNumberId!)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.creds.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: langCode },
            components: params.length
              ? [{ type: "body", parameters: params.map((p) => ({ type: "text", text: p })) }]
              : undefined,
          },
        }),
        signal: AbortSignal.timeout(15_000),
      }
    );

    const json = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };
    if (!res.ok) {
      return {
        ok: false,
        error: json.error?.message ?? `HTTP ${res.status}`,
        mode: "live",
      };
    }
    return {
      ok: true,
      externalMessageId: json.messages?.[0]?.id,
      mode: "live",
    };
  }
}

export function parseMetaWebhookPayload(payload: unknown): {
  messages: IncomingWhatsAppMessage[];
  statuses: WhatsAppStatusUpdate[];
} {
  const messages: IncomingWhatsAppMessage[] = [];
  const statuses: WhatsAppStatusUpdate[] = [];
  const root = payload as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          messages?: Array<{
            id?: string;
            from?: string;
            timestamp?: string;
            type?: string;
            text?: { body?: string };
            button?: { text?: string };
          }>;
          statuses?: Array<{
            id?: string;
            status?: "sent" | "delivered" | "read" | "failed";
            errors?: Array<{ title?: string; message?: string }>;
          }>;
        };
      }>;
    }>;
  };

  for (const entry of root?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const val = change?.value;
      for (const m of val?.messages ?? []) {
        const text = m.text?.body ?? m.button?.text ?? "";
        if (m.id && m.from && text) {
          messages.push({
            externalMessageId: m.id,
            fromPhone: m.from,
            timestamp: m.timestamp ?? String(Math.floor(Date.now() / 1000)),
            text,
          });
        }
      }
      for (const s of val?.statuses ?? []) {
        if (s.id && s.status) {
          statuses.push({
            externalMessageId: s.id,
            status: s.status,
            errorReason: s.errors?.[0]?.message ?? s.errors?.[0]?.title,
          });
        }
      }
    }
  }

  return { messages, statuses };
}
