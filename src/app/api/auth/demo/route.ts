import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSupabaseAuthClient,
  getSupabaseAuthConfig,
  setAuthCookies,
} from "@/lib/auth/session";
import { safeApiError } from "@/lib/security";

export const runtime = "nodejs";

/**
 * Controlled demo login endpoint.
 * Never uses a hardcoded password — requires ENABLE_DEMO_LOGIN=true,
 * DEMO_ACCOUNT_EMAIL, and DEMO_ACCOUNT_PASSWORD configured server-side.
 * Demo accounts are always marked isDemo=true and restricted from admin settings & real TMS writes.
 */
export async function POST() {
  if (process.env.ENABLE_DEMO_LOGIN !== "true") {
    return NextResponse.json(
      { error: "Demo login is disabled. Set ENABLE_DEMO_LOGIN=true to enable controlled demo access." },
      { status: 403 }
    );
  }

  const demoEmail = process.env.DEMO_ACCOUNT_EMAIL?.trim();
  const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD?.trim();
  const { configured } = getSupabaseAuthConfig();

  if (!configured || !demoEmail || !demoPassword) {
    return NextResponse.json(
      {
        error:
          "Demo account credentials are not configured. Set SUPABASE_ANON_KEY, DEMO_ACCOUNT_EMAIL, and DEMO_ACCOUNT_PASSWORD.",
      },
      { status: 503 }
    );
  }

  const client = createSupabaseAuthClient();
  if (!client) {
    return NextResponse.json({ error: "Authentication service unavailable." }, { status: 503 });
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: demoEmail,
      password: demoPassword,
    });
    if (error || !data.session || !data.user?.email) {
      return NextResponse.json({ error: "Demo account sign-in failed." }, { status: 401 });
    }

    const profile = await prisma.userProfile.upsert({
      where: { id: data.user.id },
      create: {
        id: data.user.id,
        email: data.user.email,
        fullName: "Demo Presenter",
        role: "OPERATIONS_MANAGER",
        isDemo: true,
      },
      update: {
        role: "OPERATIONS_MANAGER",
        isDemo: true,
      },
    });

    const res = NextResponse.json({
      ok: true,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName ?? "Demo Presenter",
        role: profile.role,
        isDemo: true,
      },
    });
    setAuthCookies(res, data.session.access_token, data.session.refresh_token, data.session.expires_in);
    return res;
  } catch (error) {
    return safeApiError("auth_demo_login", error, "Unable to sign in to demo mode.", 500);
  }
}
