import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";

const inMemoryWindows = new Map<string, { windowStartMs: number; count: number }>();

function hasValidSupabaseConfig(): boolean {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes("YOUR_PROJECT") &&
      !key.includes("replace_with_")
  );
}

async function acquireMemorySlot(keyHash: string): Promise<void> {
  const now = Date.now();
  const entry = inMemoryWindows.get(keyHash);
  if (!entry || now - entry.windowStartMs >= 60_000) {
    inMemoryWindows.set(keyHash, { windowStartMs: now, count: 1 });
    return;
  }
  if (entry.count < 30) {
    entry.count += 1;
    return;
  }
  const waitMs = Math.max(1000, entry.windowStartMs + 60_000 - now);
  await new Promise((resolve) => setTimeout(resolve, waitMs));
  return acquireMemorySlot(keyHash);
}

export async function acquireTmsSlot(apiKey: string): Promise<void> {
  const keyHash = createHash("sha256").update(apiKey).digest("hex");

  if (!hasValidSupabaseConfig()) {
    return acquireMemorySlot(keyHash);
  }

  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  const { data, error } = await supabase.rpc("consume_tms_rate_limit", {
    p_api_key_hash: keyHash,
  });
  if (error) throw new Error(`TMS rate limiter failed: ${error.message}`);
  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.allowed) {
    const wait = Number(result?.retry_after_seconds ?? 2);
    await new Promise((resolve) => setTimeout(resolve, Math.max(1, wait) * 1000));
    return acquireTmsSlot(apiKey);
  }
}
