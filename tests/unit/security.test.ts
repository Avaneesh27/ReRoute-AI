import { describe, expect, it } from "vitest";
import {
  assertSafeOutboundUrl,
  isInternalAuthorized,
  safeEqual,
  sanitizePathSegment,
  validateFileUpload,
} from "@/lib/security";

describe("Security Utilities", () => {
  it("performs constant-time secret comparison", () => {
    expect(safeEqual("abc123", "abc123")).toBe(true);
    expect(safeEqual("abc123", "abc124")).toBe(false);
    expect(safeEqual("short", "much-longer-value")).toBe(false);
    expect(safeEqual(null, "abc")).toBe(false);
  });

  it("validates internal bearer authorization header", () => {
    process.env.INTERNAL_API_SECRET = "super-secret-token";
    expect(isInternalAuthorized("Bearer super-secret-token")).toBe(true);
    expect(isInternalAuthorized("Bearer wrong-token")).toBe(false);
    expect(isInternalAuthorized(null)).toBe(false);
    delete process.env.INTERNAL_API_SECRET;
  });

  it("blocks SSRF targets (HTTP, localhost, private RFC1918, metadata IPs)", () => {
    expect(assertSafeOutboundUrl("https://d2fx6o52qv8n2b.cloudfront.net/v1/ndr").hostname).toBe(
      "d2fx6o52qv8n2b.cloudfront.net"
    );
    expect(() => assertSafeOutboundUrl("http://example.com")).toThrow();
    expect(() => assertSafeOutboundUrl("https://localhost:3000/api")).toThrow();
    expect(() => assertSafeOutboundUrl("https://127.0.0.1/secret")).toThrow();
    expect(() => assertSafeOutboundUrl("https://169.254.169.254/latest/meta-data")).toThrow();
    expect(() => assertSafeOutboundUrl("https://10.0.0.5/internal")).toThrow();
    expect(() => assertSafeOutboundUrl("https://192.168.1.1/admin")).toThrow();
  });

  it("sanitizes path traversal attempts", () => {
    expect(sanitizePathSegment("report-2026.csv")).toBe("report-2026.csv");
    expect(() => sanitizePathSegment("../.env")).toThrow();
    expect(() => sanitizePathSegment("foo/bar")).toThrow();
    expect(() => sanitizePathSegment("..")).toThrow();
  });

  it("validates uploaded files by size, MIME type, and extension", () => {
    expect(validateFileUpload({ name: "ndrs.csv", type: "text/csv", size: 1024 }).valid).toBe(true);
    expect(validateFileUpload({ name: "shell.exe", type: "application/x-msdownload", size: 1024 }).valid).toBe(false);
    expect(validateFileUpload({ name: "big.csv", type: "text/csv", size: 10 * 1024 * 1024 }).valid).toBe(false);
    expect(validateFileUpload({ name: "empty.csv", type: "text/csv", size: 0 }).valid).toBe(false);
  });
});
