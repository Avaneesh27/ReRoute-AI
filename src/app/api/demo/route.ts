import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_ONLY } from "@/lib/auth/roles";
import { requireApiAuth } from "@/lib/auth/session";
import { clearDemoData, generateDemoData, getDemoStats } from "@/services/demo.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const stats = await getDemoStats();
    return NextResponse.json(
      auth.user.isDemo ? { demoShipments: stats.demoShipments, realShipments: 0 } : stats
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to read demo stats", detail: error instanceof Error ? error.message : "Unknown" },
      { status: 500 }
    );
  }
}

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate"),
    count: z.number().int().min(1).max(500).default(200),
  }),
  z.object({
    action: z.literal("reset"),
    count: z.number().int().min(1).max(500).default(200),
  }),
  z.object({
    action: z.literal("clear"),
  }),
]);

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ONLY);
  if (auth.errorResponse) return auth.errorResponse;
  if (auth.user.isDemo) {
    return NextResponse.json({ error: "Demo users cannot modify global demo datasets." }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    if (parsed.data.action === "clear") {
      const res = await clearDemoData();
      return NextResponse.json({ ok: true, ...res, ...(await getDemoStats()) });
    }
    const resetFirst = parsed.data.action === "reset";
    const res = await generateDemoData(parsed.data.count, resetFirst);
    return NextResponse.json({ ok: true, ...res });
  } catch (error) {
    return NextResponse.json(
      { error: "Demo operation failed", detail: error instanceof Error ? error.message : "Unknown" },
      { status: 500 }
    );
  }
}
