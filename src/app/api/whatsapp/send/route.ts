import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendWhatsAppReplyForConversation } from "@/services/whatsapp.service";

export const runtime = "nodejs";

const schema = z.object({
  conversationId: z.string().min(1),
  text: z.string().min(1).max(2000),
  templateName: z.string().optional(),
  langCode: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const res = await sendWhatsAppReplyForConversation(parsed.data.conversationId, parsed.data.text, {
      templateName: parsed.data.templateName,
      langCode: parsed.data.langCode,
    });
    return NextResponse.json(res, { status: res.ok ? 200 : 422 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to send WhatsApp message", detail: error instanceof Error ? error.message : "Unknown" },
      { status: 500 }
    );
  }
}
