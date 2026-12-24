import { NextResponse } from "next/server";
import { getCurrentUser, getSupabaseAuthConfig } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  const { configured } = getSupabaseAuthConfig();
  return NextResponse.json({
    authenticated: Boolean(user),
    authConfigured: configured,
    demoLoginEnabled: process.env.ENABLE_DEMO_LOGIN === "true",
    user,
  });
}
