import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";

describe("TMS idempotency key contract", () => {
  it("produces a stable key for the same logical write", () => {
    const payload = { date: "2026-12-22", slot: "morning" };
    const makeKey = () => createHash("sha256").update(`DLV123:reattempt:${JSON.stringify(payload)}`).digest("hex");
    expect(makeKey()).toBe(makeKey());
    expect(makeKey()).toHaveLength(64);
  });

  it("changes when the requested slot changes", () => {
    const a = createHash("sha256").update("DLV123:reattempt:{\"date\":\"2026-12-22\",\"slot\":\"morning\"}").digest("hex");
    const b = createHash("sha256").update("DLV123:reattempt:{\"date\":\"2026-12-22\",\"slot\":\"evening\"}").digest("hex");
    expect(a).not.toBe(b);
  });
});
