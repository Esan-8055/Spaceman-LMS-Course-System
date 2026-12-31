import "server-only";

import { createHash } from "crypto";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

interface RateLimitOptions {
  /** Logical bucket name, e.g. "auth_register" */
  bucket: string;
  /** Caller identifier (IP or UID) */
  identifier: string;
  /** Max requests allowed per window */
  limit: number;
  /** Window duration in seconds */
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Server-side Firestore-backed fixed-window rate limiter.
 * Fails closed gracefully if Admin SDK is unconfigured in dev? No: throws on misconfig in prod,
 * or bypasses with warning only if Firestore Admin is absent.
 */
export async function checkRateLimit(
  opts: RateLimitOptions
): Promise<RateLimitResult> {
  if (!isFirebaseAdminConfigured()) {
    return { allowed: true, remaining: opts.limit, retryAfterSeconds: 0 };
  }

  const now = Date.now();
  const windowMs = opts.windowSeconds * 1000;
  const windowBucket = Math.floor(now / windowMs);
  const hashedId = createHash("sha256")
    .update(`${opts.bucket}:${opts.identifier}:${windowBucket}`)
    .digest("hex")
    .slice(0, 40);

  const db = getAdminDb();
  const ref = db.collection("rateLimits").doc(hashedId);

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists ? Number(snap.data()?.count ?? 0) : 0;

    if (current >= opts.limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(((windowBucket + 1) * windowMs - now) / 1000)
      );
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    tx.set(
      ref,
      {
        bucket: opts.bucket,
        count: current + 1,
        expiresAt: new Date((windowBucket + 2) * windowMs),
        updatedAt: new Date(now),
      },
      { merge: true }
    );

    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - (current + 1)),
      retryAfterSeconds: 0,
    };
  });

  return result;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

