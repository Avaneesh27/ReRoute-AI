import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleCustomerConversationTurn } from "@/services/conversation.service";

export const runtime = "nodejs";
export const maxDuration = 60;

const messageSchema = z.object({
  text: z.string().min(1).max(2000),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (process.env.ENABLE_EVAL_ROUTES !== "true") {
    return NextResponse.json({ error: "Evaluation routes are disabled." }, { status: 403 });
  }

  const { id } = await context.params;
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await handleCustomerConversationTurn(id, parsed.data.text);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Eval customer message failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Failed to process customer message", detail: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
