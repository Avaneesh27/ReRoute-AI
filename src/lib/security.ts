import { timingSafeEqual } from "node:crypto";
import path from "node:path";
import { NextResponse } from "next/server";

/**
 * Constant-time string comparison to prevent timing side-channel attacks
 * on bearer secrets, webhook tokens, and HMAC signatures.
 */
export function safeEqual(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Validates that an outbound URL uses HTTPS (or HTTP only for explicitly allowed local dev)
 * and does not target loopback, link-local, or private RFC1918 IP ranges (SSRF guard).
 */
export function assertSafeOutboundUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "https:") {
    throw new Error("Outbound requests must use HTTPS.");
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname === "0.0.0.0" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname === "[::1]" ||
    /^127\./.test(hostname) ||
    /^10\./.test(hostname) ||
    /^169\.254\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
  ) {
    throw new Error("Outbound request target is blocked (private/metadata address).");
  }
  return parsed;
}

/**
 * Prevents path traversal by stripping directory components and disallowing `..` or separators.
 */
export function sanitizePathSegment(segment: string): string {
  const base = path.basename(segment).trim();
  if (!base || base === "." || base === ".." || /[\\/]/.test(segment) || !/^[a-zA-Z0-9._-]+$/.test(base)) {
    throw new Error("Invalid path segment.");
  }
  return base;
}

/**
 * Validates uploaded files by MIME type, extension allowlist, and maximum size.
 */
export function validateFileUpload(
  file: { name: string; type: string; size: number },
  options: { allowedMimeTypes?: string[]; allowedExtensions?: string[]; maxBytes?: number } = {}
): { valid: boolean; reason?: string } {
  const allowedMime = options.allowedMimeTypes ?? ["text/csv", "application/json", "application/pdf", "image/png", "image/jpeg", "image/webp"];
  const allowedExt = options.allowedExtensions ?? [".csv", ".json", ".pdf", ".png", ".jpg", ".jpeg", ".webp"];
  const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;

  if (file.size <= 0) return { valid: false, reason: "File is empty." };
  if (file.size > maxBytes) return { valid: false, reason: `File exceeds maximum size of ${Math.round(maxBytes / (1024 * 1024))} MB.` };
  if (!allowedMime.includes(file.type)) return { valid: false, reason: "Unsupported file MIME type." };

  const ext = path.extname(file.name).toLowerCase();
  if (!allowedExt.includes(ext)) return { valid: false, reason: "Unsupported file extension." };
  return { valid: true };
}

/**
 * Strips potential sensitive details from error messages returned to API clients,
 * while logging full context on the server.
 */
export function safeApiError(
  context: string,
  error: unknown,
  publicMessage = "An unexpected error occurred.",
  status = 500
): NextResponse {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`[API_ERROR] ${context}:`, detail);
  return NextResponse.json({ error: publicMessage }, { status });
}

/**
 * Verifies Authorization: Bearer <INTERNAL_API_SECRET> in constant time.
 */
export function isInternalAuthorized(authHeader: string | null): boolean {
  const secret = process.env.INTERNAL_API_SECRET?.trim();
  if (!secret || !authHeader || !authHeader.startsWith("Bearer ")) return false;
  return safeEqual(authHeader.slice("Bearer ".length).trim(), secret);
}
