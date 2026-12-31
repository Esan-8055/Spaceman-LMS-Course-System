import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const hex = process.env.ROUTE_ENCRYPTION_KEY;
  if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error(
      "ROUTE_ENCRYPTION_KEY must be a 64-character hex string (32 bytes) in server environment variables."
    );
  }
  return Buffer.from(hex, "hex");
}

interface EncryptedEnvelope<T> {
  d: T;
  /** Optional Unix timestamp (ms) expiration */
  e?: number;
}

/**
 * Encrypts sensitive route parameters (e.g. courseId, examId, attemptId, resultId)
 * into opaque, URL-safe, tamper-evident AES-256-GCM tokens.
 *
 * Format: base64url( IV [12] || AuthTag [16] || Ciphertext )
 */
export function encryptRouteToken<T>(
  data: T,
  options?: { ttlSeconds?: number }
): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const envelope: EncryptedEnvelope<T> = {
    d: data,
    ...(options?.ttlSeconds
      ? { e: Date.now() + options.ttlSeconds * 1000 }
      : {}),
  };

  const plaintext = Buffer.from(JSON.stringify(envelope), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
}

/**
 * Decrypts and authenticates an opaque URL token created by encryptRouteToken().
 * Returns null if malformed, tampered with, expired, or key mismatches.
 */
export function decryptRouteToken<T>(token: string): T | null {
  try {
    if (!token || typeof token !== "string" || token.length > 2048) {
      return null;
    }

    const key = getEncryptionKey();
    const raw = Buffer.from(token, "base64url");

    if (raw.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
      return null;
    }

    const iv = raw.subarray(0, IV_LENGTH);
    const authTag = raw.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const ciphertext = raw.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    const envelope = JSON.parse(
      decrypted.toString("utf8")
    ) as EncryptedEnvelope<T>;

    if (typeof envelope.e === "number" && Date.now() > envelope.e) {
      return null;
    }

    return envelope.d;
  } catch {
    return null;
  }
}

/**
 * Builds an encrypted dynamic route path such as `/r/<token>` or `/exams/<token>`.
 */
export function buildEncryptedRoute(
  prefix: string,
  payload: Record<string, string>,
  ttlSeconds?: number
): string {
  const token = encryptRouteToken(payload, { ttlSeconds });
  return `${prefix.replace(/\/$/, "")}/${token}`;
}

/**
 * Extracts a safe internal redirect path to prevent open-redirect vulnerabilities.
 */
export function sanitizeNextPath(raw: string | null | undefined, fallback: string): string {
  if (!raw || typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return fallback;
  }
  return raw;
}

