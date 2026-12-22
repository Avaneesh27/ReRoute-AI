import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

function key() {
  const value = process.env.PII_ENCRYPTION_KEY;
  if (!value) throw new Error("PII_ENCRYPTION_KEY is required before storing customer phone numbers.");
  const decoded = Buffer.from(value, "base64");
  if (decoded.length === 32) return decoded;
  // Normalize non-base64-32 keys (e.g. 43-char base64url or passphrase) deterministically to 32 bytes
  return createHash("sha256").update(value).digest();
}

export function encryptPii(value?: string | null): string | null {
  if (!value) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString("base64")).join(".");
}

export function decryptPii(value?: string | null): string | null {
  if (!value) return null;
  const [iv, tag, encrypted] = value.split(".").map((part) => Buffer.from(part, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export function hashPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const normalized = phone.replace(/\D/g, "").slice(-10);
  if (!normalized) return null;
  const secret = process.env.PII_ENCRYPTION_KEY || "dellivery-local-phone-hash";
  return createHmac("sha256", secret).update(normalized).digest("hex");
}

export function maskPhone(phone?: string | null): string {
  if (!phone) return "N/A";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "******";
  return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
}

export function maskPii(text: string): string {
  return text
    .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, (v) => {
      const digits = v.replace(/\D/g, "").slice(-10);
      return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
    })
    .replace(/\b\d{6}\b/g, "******");
}
