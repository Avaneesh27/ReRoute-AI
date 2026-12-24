import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAuthClient, getSupabaseAuthConfig } from "@/lib/auth/session";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
});

export async function POST(request: NextRequest) {
  const { configured } = getSupabaseAuthConfig();
  if (!configured) {
    return NextResponse.json(
      { error: "Supabase Auth is not configured. Add SUPABASE_ANON_KEY to .env.local." },
      { status: 503 }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const client = createSupabaseAuthClient();
  if (!client) {
    return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
  await client.auth
    .resetPasswordForEmail(parsed.data.email.trim().toLowerCase(), {
      redirectTo: `${siteUrl}/reset-password`,
    })
    .catch(() => null);

  // Always return generic success message to prevent email enumeration
  return NextResponse.json({
    ok: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  });
}
