import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { AppRole } from "./roles";

export const ACCESS_TOKEN_COOKIE = "rr_access_token";
export const REFRESH_TOKEN_COOKIE = "rr_refresh_token";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  isDemo: boolean;
}

export function getSupabaseAuthConfig() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return {
    url: url?.trim() || null,
    anonKey: anonKey?.trim() || null,
    configured: Boolean(
      url &&
        anonKey &&
        !url.includes("YOUR_PROJECT") &&
        !anonKey.includes("replace_with_")
    ),
  };
}

export function createSupabaseAuthClient() {
  const { url, anonKey, configured } = getSupabaseAuthConfig();
  if (!configured || !url || !anonKey) {
    return null;
  }
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function createSupabaseAdminClient() {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey || url.includes("YOUR_PROJECT") || serviceKey.includes("replace_with_")) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function setAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken: string,
  expiresIn = 3600
) {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: expiresIn,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearAuthCookies(response: NextResponse) {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Validates the HttpOnly access token against Supabase Auth on the server
 * and loads the authoritative RBAC profile from PostgreSQL.
 * Never trusts client-supplied roles or unverified JWT payloads.
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return null;

  const client = createSupabaseAuthClient() ?? createSupabaseAdminClient();
  if (!client) return null;

  try {
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data?.user?.id || !data.user.email) {
      return null;
    }

    const supaUser = data.user;
    let profile = await prisma.userProfile.findUnique({ where: { id: supaUser.id } });

    if (!profile) {
      // First authenticated sign-in: default to least-privilege OPERATOR role.
      // Never auto-grant ADMIN from client metadata!
      const isDemo = Boolean(
        process.env.DEMO_ACCOUNT_EMAIL &&
          supaUser.email!.toLowerCase() === process.env.DEMO_ACCOUNT_EMAIL.trim().toLowerCase()
      );
      profile = await prisma.userProfile.create({
        data: {
          id: supaUser.id,
          email: supaUser.email!,
          fullName:
            typeof supaUser.user_metadata?.full_name === "string"
              ? supaUser.user_metadata.full_name.slice(0, 100)
              : supaUser.email!.split("@")[0],
          role: "OPERATOR",
          isDemo,
        },
      });
    }

    if (!profile.active) return null;

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName ?? profile.email.split("@")[0],
      role: profile.role,
      isDemo: profile.isDemo,
    };
  } catch {
    return null;
  }
}

export async function requireApiAuth(
  allowedRoles?: readonly AppRole[]
): Promise<{ user: AuthenticatedUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json({ error: "Insufficient permissions." }, { status: 403 }),
    };
  }
  return { user };
}
