import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  clearAuthCookies,
  createSupabaseAuthClient,
  getSupabaseAuthConfig,
} from "@/lib/auth/session";

export const runtime = "nodejs";

const schema = z.object({
  accessToken: z.string().min(10, "Recovery token is missing or invalid."),
  password: z.string().min(8, "Password must be at least 8 characters."),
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
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid password reset request." },
      { status: 400 }
    );
  }

  const client = createSupabaseAuthClient();
  if (!client) {
    return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
  }

  try {
    const { data: userData, error: userErr } = await client.auth.getUser(parsed.data.accessToken);
    if (userErr || !userData?.user) {
      return NextResponse.json({ error: "Reset link is invalid or has expired." }, { status: 401 });
    }

    // Use admin client strictly for updating verified recovery user's password
    const { createSupabaseAdminClient } = await import("@/lib/auth/session");
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        { error: "Password reset service is not fully configured on the server." },
        { status: 503 }
      );
    }

    const { error: updateErr } = await admin.auth.admin.updateUserById(userData.user.id, {
      password: parsed.data.password,
    });
    if (updateErr) {
      return NextResponse.json({ error: "Unable to update password. Please request a new link." }, { status: 400 });
    }

    const res = NextResponse.json({ ok: true, message: "Password updated. You can now sign in." });
    clearAuthCookies(res);
    return res;
  } catch {
    return NextResponse.json({ error: "Password reset failed." }, { status: 500 });
  }
}
