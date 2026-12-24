import { NextRequest, NextResponse } from "next/server";

const rateBuckets = new Map<string, { windowStart: number; count: number }>();
const WINDOW_MS = 60_000;
const API_MAX_REQ_PER_MIN = Number(process.env.API_RATE_LIMIT_PER_MIN ?? 120);
const AUTH_MAX_REQ_PER_MIN = 15;

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/shipments",
  "/conversations",
  "/human-takeover",
  "/testing",
  "/chat",
  "/settings",
];

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

function checkRateLimit(
  bucketKey: string,
  limit: number
): { allowed: boolean; remaining: number; resetSec: number } {
  const now = Date.now();
  if (rateBuckets.size > 5_000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now - v.windowStart > WINDOW_MS) rateBuckets.delete(k);
    }
  }
  const entry = rateBuckets.get(bucketKey);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    rateBuckets.set(bucketKey, { windowStart: now, count: 1 });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetSec: 60 };
  }
  entry.count += 1;
  const resetSec = Math.max(1, Math.ceil((entry.windowStart + WINDOW_MS - now) / 1000));
  if (entry.count > limit) {
    return { allowed: false, remaining: 0, resetSec };
  }
  return { allowed: true, remaining: Math.max(0, limit - entry.count), resetSec };
}

function isOriginAllowed(origin: string, requestHost: string): boolean {
  try {
    const o = new URL(origin);
    if (o.host === requestHost) return true;
    const configured = (process.env.ALLOWED_CORS_ORIGINS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return configured.includes(o.origin);
  } catch {
    return false;
  }
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const proto = request.headers.get("x-forwarded-proto");
  const isLocalHost = host.startsWith("localhost") || host.startsWith("127.0.0.1");

  // 1. Force HTTPS in production behind proxy
  if (process.env.NODE_ENV === "production" && !isLocalHost && proto === "http") {
    const httpsUrl = request.nextUrl.clone();
    httpsUrl.protocol = "https:";
    return NextResponse.redirect(httpsUrl, 308);
  }

  // 2. Fast UX redirect for protected UI routes when no auth cookie is present.
  //    Authoritative server-side verification happens in protected layouts & API handlers.
  const isProtectedPage = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isProtectedPage) {
    const hasAccessCookie = Boolean(request.cookies.get("rr_access_token")?.value);
    if (!hasAccessCookie) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
      return NextResponse.redirect(loginUrl);
    }
  }

  // 3. API protection: CORS, CSRF Origin check, Rate limiting
  if (pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin");
    const isWebhookOrEval =
      pathname.startsWith("/api/whatsapp/webhook") ||
      pathname.startsWith("/api/eval/") ||
      pathname.startsWith("/api/ndr/sync") ||
      pathname.startsWith("/api/health");

    if (request.method === "OPTIONS") {
      if (origin && !isOriginAllowed(origin, host)) {
        return new NextResponse(null, { status: 403 });
      }
      const preflight = new NextResponse(null, { status: 204 });
      if (origin) {
        preflight.headers.set("Access-Control-Allow-Origin", origin);
        preflight.headers.set("Vary", "Origin");
      }
      preflight.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
      preflight.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, Idempotency-Key");
      preflight.headers.set("Access-Control-Max-Age", "86400");
      return preflight;
    }

    const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
    if (isMutation && !isWebhookOrEval && origin && !isOriginAllowed(origin, host)) {
      return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }

    const ip = getClientIp(request);
    if (!pathname.startsWith("/api/health")) {
      const isAuthEndpoint =
        pathname.startsWith("/api/auth/login") ||
        pathname.startsWith("/api/auth/forgot-password") ||
        pathname.startsWith("/api/auth/reset-password") ||
        pathname.startsWith("/api/auth/demo");

      const limit = isAuthEndpoint ? AUTH_MAX_REQ_PER_MIN : API_MAX_REQ_PER_MIN;
      const rl = checkRateLimit(isAuthEndpoint ? `auth:${ip}` : `api:${ip}`, limit);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: "Too many requests. Please slow down and try again." },
          {
            status: 429,
            headers: {
              "Retry-After": String(rl.resetSec),
              "X-RateLimit-Limit": String(limit),
              "X-RateLimit-Remaining": "0",
            },
          }
        );
      }
      const res = NextResponse.next();
      res.headers.set("X-RateLimit-Limit", String(limit));
      res.headers.set("X-RateLimit-Remaining", String(rl.remaining));
      if (origin && isOriginAllowed(origin, host)) {
        res.headers.set("Access-Control-Allow-Origin", origin);
        res.headers.set("Vary", "Origin");
      }
      return res;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|opengraph-image).*)"],
};
