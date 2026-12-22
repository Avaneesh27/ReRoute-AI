import { createHash } from "node:crypto";
import { acquireTmsSlot } from "./rate-limiter";
import type { DeliverySlot, NdrPage, PincodeResponse } from "./types";

export class TmsError extends Error {
  constructor(message: string, public status?: number, public responseBody?: unknown) {
    super(message);
    this.name = "TmsError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  idempotencyKey?: string;
  retries?: number;
};

export class TmsClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(baseUrl = process.env.TMS_BASE_URL, apiKey = process.env.TMS_API_KEY) {
    if (!baseUrl || !apiKey) throw new Error("TMS_BASE_URL and TMS_API_KEY are required.");
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const method = options.method ?? "GET";
    const retries = options.retries ?? 4;
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt++) {
      await acquireTmsSlot(this.apiKey);
      try {
        const response = await fetch(`${this.baseUrl}${path}`, {
          method,
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: "application/json",
            ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
            ...(options.idempotencyKey ? { "Idempotency-Key": options.idempotencyKey } : {}),
          },
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        });

        if (response.ok) {
          if (response.status === 204) return undefined as T;
          return (await response.json()) as T;
        }

        const text = await response.text();
        let body: unknown = text;
        try { body = text ? JSON.parse(text) : null; } catch { /* keep raw response */ }
        const retryable = response.status === 429 || response.status >= 500;
        if (!retryable || attempt === retries) {
          throw new TmsError(`TMS request failed (${response.status}) for ${path}`, response.status, body);
        }
        const retryAfter = Number(response.headers.get("retry-after"));
        const delayMs = response.status === 429 && Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : Math.min(8_000, 500 * 2 ** attempt) + Math.floor(Math.random() * 250);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      } catch (error) {
        if (error instanceof TmsError) throw error;
        lastError = error;
        if (attempt === retries) break;
        const delayMs = Math.min(8_000, 500 * 2 ** attempt) + Math.floor(Math.random() * 250);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    throw new TmsError(`TMS request exhausted retries: ${String(lastError)}`);
  }

  async getNdrPage(page = 1, perPage = 50, status: "open" | "closed" = "open") {
    return this.request<NdrPage>(`/v1/ndr?status=${status}&page=${page}&per_page=${perPage}`);
  }

  async getNdrByAwb(awb: string) {
    return this.request<NdrPage>(`/v1/ndr?awb=${encodeURIComponent(awb)}`);
  }

  async getShipment<T = Record<string, unknown>>(awb: string) {
    return this.request<T>(`/v1/shipments/${encodeURIComponent(awb)}`);
  }

  async getPincode(pincode: string) {
    return this.request<PincodeResponse>(`/v1/pincodes/${encodeURIComponent(pincode)}`);
  }

  async registerWebhook(url: string) {
    return this.request(`/v1/webhooks`, { method: "POST", body: { url } });
  }

  async createSandboxNdr(input: { reason_code: string; language?: string; customer_name?: string }) {
    return this.request(`/v1/sandbox/ndr`, { method: "POST", body: input });
  }

  private key(awb: string, action: string, payload: unknown) {
    return createHash("sha256").update(`${awb}:${action}:${JSON.stringify(payload)}`).digest("hex");
  }

  async scheduleReattempt(awb: string, input: { date: string; slot: DeliverySlot; note?: string }) {
    return this.request(`/v1/shipments/${encodeURIComponent(awb)}/reattempt`, {
      method: "POST", body: input, idempotencyKey: this.key(awb, "reattempt", input),
    });
  }

  async updateAddress(awb: string, input: { line1: string; landmark: string; city: string; pincode: string }) {
    return this.request(`/v1/shipments/${encodeURIComponent(awb)}/address`, {
      method: "POST", body: input, idempotencyKey: this.key(awb, "address", input),
    });
  }

  async switchToPrepaid(awb: string) {
    const body = { mode: "prepaid" };
    return this.request(`/v1/shipments/${encodeURIComponent(awb)}/payment-mode`, {
      method: "POST", body, idempotencyKey: this.key(awb, "payment-mode", body),
    });
  }

  async confirmRto(awb: string, reason: string) {
    const body = { reason };
    return this.request(`/v1/shipments/${encodeURIComponent(awb)}/rto`, {
      method: "POST", body, idempotencyKey: this.key(awb, "rto", body),
    });
  }

  async optOut(awb: string) {
    const body = {};
    return this.request(`/v1/shipments/${encodeURIComponent(awb)}/opt-out`, {
      method: "POST", body, idempotencyKey: this.key(awb, "opt-out", body),
    });
  }
}
