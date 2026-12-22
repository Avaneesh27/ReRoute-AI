import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { startEvalConversation } from "@/services/conversation.service";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestSchema = z.object({
  awb: z.string().min(3),
  tms_api_key: z.string().min(5),
});

export async function POST(request: NextRequest) {
  if (process.env.ENABLE_EVAL_ROUTES !== "true") {
    return NextResponse.json({ error: "Evaluation routes are disabled." }, { status: 403 });
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await startEvalConversation(parsed.data.awb, parsed.data.tms_api_key);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Eval start conversation failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Failed to start evaluation conversation", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 502 }
    );
  }
}
