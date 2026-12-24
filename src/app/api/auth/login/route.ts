import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSupabaseAuthClient,
  getSupabaseAuthConfig,
  setAuthCookies,
} from "@/lib/auth/session";
import { safeApiError } from "@/lib/security";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export async function POST(request: NextRequest) {
  const { configured } = getSupabaseAuthConfig();
  if (!configured) {
    return NextResponse.json(
      {
        error:
          "Supabase Auth is not configured yet. Add SUPABASE_ANON_KEY to .env.local to enable email/password login.",
      },
      { status: 503 }
    );
  }

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid login credentials." },
      { status: 400 }
    );
  }

  const client = createSupabaseAuthClient();
  if (!client) {
    return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: parsed.data.email.trim().toLowerCase(),
      password: parsed.data.password,
    });

    if (error || !data.session || !data.user?.email) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const isDemo = Boolean(
      process.env.DEMO_ACCOUNT_EMAIL &&
        data.user.email.toLowerCase() === process.env.DEMO_ACCOUNT_EMAIL.trim().toLowerCase()
    );

    const profile = await prisma.userProfile.upsert({
      where: { id: data.user.id },
      create: {
        id: data.user.id,
        email: data.user.email,
        fullName:
          typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name.slice(0, 100)
            : data.user.email.split("@")[0],
        role: "OPERATOR",
        isDemo,
      },
      update: {
        email: data.user.email,
      },
    });

    if (!profile.active) {
      return NextResponse.json({ error: "This account has been deactivated." }, { status: 403 });
    }

    const res = NextResponse.json({
      ok: true,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName ?? profile.email.split("@")[0],
        role: profile.role,
        isDemo: profile.isDemo,
      },
    });
    setAuthCookies(res, data.session.access_token, data.session.refresh_token, data.session.expires_in);
    return res;
  } catch (error) {
    return safeApiError("auth_login", error, "Unable to sign in right now.", 500);
  }
}
