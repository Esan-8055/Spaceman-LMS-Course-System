import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { registerSchema } from "@/lib/validations/auth";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Server authentication is not configured yet." },
      { status: 503 }
    );
  }

  try {
    const ip = getClientIp(request);
    const rate = await checkRateLimit({
      bucket: "auth_register",
      identifier: ip,
      limit: 10,
      windowSeconds: 600,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid registration data.",
        },
        { status: 400 }
      );
    }

    const { displayName, email, phone, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    // Always force student role server-side — never trust client input
    const userRecord = await adminAuth.createUser({
      email: normalizedEmail,
      password,
      displayName,
      emailVerified: false,
    });

    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: "student",
    });

    await adminDb
      .collection("users")
      .doc(userRecord.uid)
      .set({
        uid: userRecord.uid,
        displayName,
        email: normalizedEmail,
        phone: phone || "",
        photoURL: "",
        role: "student",
        status: "active",
        assignedCourseIds: [],
        assignedUnitIds: [],
        dailyGoalMinutes: 60,
        streakCount: 0,
        longestStreak: 0,
        lastActiveDate: null,
        totalXp: 0,
        activeSubscriptionId: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

    return NextResponse.json(
      { ok: true, uid: userRecord.uid },
      { status: 201 }
    );
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "";

    if (code === "auth/email-already-exists") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    if (code === "auth/invalid-password") {
      return NextResponse.json(
        { error: "Password does not meet security requirements." },
        { status: 400 }
      );
    }

    console.error("[api/auth/register]", error);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
