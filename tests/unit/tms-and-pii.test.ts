import { beforeEach, describe, expect, it, vi } from "vitest";
import { decryptPii, encryptPii, hashPhone, maskPhone, maskPii } from "../../src/lib/pii";
import { TmsClient } from "../../src/lib/tms/client";

describe("PII encryption and masking", () => {
  beforeEach(() => {
    process.env.PII_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  });

  it("encrypts and decrypts customer PII with AES-256-GCM", () => {
    const cipher = encryptPii("9876543210");
    expect(cipher).toBeTruthy();
    expect(cipher).not.toContain("9876543210");
    expect(decryptPii(cipher)).toBe("9876543210");
  });

  it("masks phone numbers and 6-digit pincodes in text", () => {
    const masked = maskPii("Call me at +91 9876543210, pincode 560038");
    expect(masked).not.toContain("9876543210");
    expect(masked).not.toContain("560038");
    expect(masked).toContain("98******10");
    expect(masked).toContain("******");
  });

  it("hashes normalized 10-digit phones deterministically", () => {
    expect(hashPhone("+91 9876543210")).toBe(hashPhone("9876543210"));
    expect(maskPhone("9876543210")).toBe("98******10");
  });
});

describe("TmsClient resilience", () => {
  it("retries 500 errors and sends deterministic Idempotency-Key", async () => {
    const seenKeys: string[] = [];
    let calls = 0;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      calls++;
      const headers = init?.headers as Record<string, string>;
      if (headers["Idempotency-Key"]) seenKeys.push(headers["Idempotency-Key"]);
      if (calls === 1) {
        return new Response(JSON.stringify({ error: "flaky" }), { status: 500 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new TmsClient("https://tms.example.com", "test-key");
    const res = await client.scheduleReattempt("AWB123", {
      date: "2026-12-22",
      slot: "morning",
    });

    expect(res).toEqual({ ok: true });
    expect(calls).toBe(2);
    expect(seenKeys[0]).toBe(seenKeys[1]);
    expect(seenKeys[0]).toHaveLength(64);
    vi.unstubAllGlobals();
  });
});
