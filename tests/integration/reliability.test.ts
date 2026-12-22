import { afterEach, describe, expect, it, vi } from "vitest";
import { TmsClient, TmsError } from "@/lib/tms/client";
import { isValidReattemptDate } from "@/lib/agent/validators";
import { isStopMessage } from "@/lib/agent/safety";
import { extractIntentWithGemini } from "@/lib/agent/gemini";
import { prisma } from "@/lib/prisma";
import { GET as getHealth } from "@/app/api/health/route";
import { processCustomerMessage } from "@/lib/agent/orchestrator";

describe("Failure & Reliability Suite", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("handles TMS HTTP 429 with Retry-After and recovers", async () => {
    let calls = 0;
    const fetchMock = vi.fn(async () => {
      calls++;
      if (calls === 1) {
        return new Response(JSON.stringify({ error: "rate_limited" }), {
          status: 429,
          headers: { "retry-after": "1" },
        });
      }
      return new Response(JSON.stringify({ data: [], next_page: null }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new TmsClient("https://tms.example.com", "key-429");
    const page = await client.getNdrPage(1, 50, "open");
    expect(page.next_page).toBeNull();
    expect(calls).toBe(2);
  });

  it("retries network timeout with the exact same Idempotency-Key and never double-books", async () => {
    const keys: string[] = [];
    let calls = 0;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      calls++;
      const headers = init?.headers as Record<string, string>;
      if (headers["Idempotency-Key"]) keys.push(headers["Idempotency-Key"]);
      if (calls === 1) {
        throw new Error("The operation was aborted due to timeout");
      }
      return new Response(JSON.stringify({ ok: true, rescheduled: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new TmsClient("https://tms.example.com", "key-timeout");
    const result = await client.scheduleReattempt("AWB-TIMEOUT-1", {
      date: "2026-12-23",
      slot: "morning",
    });

    expect(result).toEqual({ ok: true, rescheduled: true });
    expect(calls).toBe(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it("throws TmsError after exhausting retries on persistent HTTP 500", async () => {
    const fetchMock = vi.fn(async () => new Response("Internal Error", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TmsClient("https://tms.example.com", "key-500");
    await expect(client.getShipment("AWB-500")).rejects.toBeInstanceOf(TmsError);
  }, 15_000);

  it("returns 503 degraded on /api/health when database connection fails", async () => {
    vi.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(new Error("Connection terminated"));
    const res = await getHealth();
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.status).toBe("degraded");
    expect(body.database).toBe("unavailable");
  });

  it("falls back deterministically when Gemini API times out or fails", async () => {
    process.env.GEMINI_API_KEY = "invalid-test-key";
    const res = await extractIntentWithGemini({
      customerMessage: "STOP",
      reasonCode: "CUSTOMER_NOT_REACHABLE",
      city: "Mumbai",
      currentLang: "en",
      history: [],
    });
    delete process.env.GEMINI_API_KEY;
    expect(res.extraction.intent).toBe("opt_out");
    expect(isStopMessage("STOP")).toBe(true);
  });

  it("rejects Sunday and out-of-window delivery dates", () => {
    expect(isValidReattemptDate("2026-12-27").valid).toBe(false); // Sunday
    expect(isValidReattemptDate("2020-01-01").valid).toBe(false); // Past date
  });

  it("prevents automated replies when conversation is opted out or under human takeover", async () => {
    vi.spyOn(prisma.conversation, "findUnique").mockResolvedValueOnce({
      id: "conv-opted-out",
      shipmentId: "ship-1",
      optedOut: true,
      humanTakeover: false,
      language: "en",
      shipment: { id: "ship-1", awb: "AWB-OPT", status: "opted_out" },
      messages: [],
    } as never);

    const optedOutRes = await processCustomerMessage("conv-opted-out", "Hello?");
    expect(optedOutRes.messages).toEqual([]);
    expect(optedOutRes.state).toBe("opted_out");

    vi.spyOn(prisma.conversation, "findUnique").mockResolvedValueOnce({
      id: "conv-human",
      shipmentId: "ship-2",
      optedOut: false,
      humanTakeover: true,
      language: "en",
      shipment: { id: "ship-2", awb: "AWB-HUM", status: "ndr_open" },
      messages: [],
    } as never);
    vi.spyOn(prisma.message, "create").mockResolvedValueOnce({} as never);
    vi.spyOn(prisma.shipmentTimeline, "create").mockResolvedValueOnce({} as never);

    const humanRes = await processCustomerMessage("conv-human", "Can someone call me?");
    expect(humanRes.messages).toEqual([]);
    expect(humanRes.state).toBe("human_takeover");
  });
});
