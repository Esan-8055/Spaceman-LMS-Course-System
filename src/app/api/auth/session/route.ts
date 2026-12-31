import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import {
  getHomeRouteForRole,
  isValidRole,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
} from "@/lib/auth/permissions";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import type { UserRole } from "@/types/lms";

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
      bucket: "auth_session",
      identifier: ip,
      limit: 25,
      windowSeconds: 300,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a few minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = (await request.json()) as {
      idToken?: unknown;
      staffOnly?: unknown;
    };
    const idToken = typeof body.idToken === "string" ? body.idToken : "";
    const staffOnly = body.staffOnly === true;

    if (!idToken) {
      return NextResponse.json(
        { error: "Missing authentication token." },
        { status: 400 }
      );
    }

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    // Verify ID token cryptographically (checks revocation)
    const decoded = await adminAuth.verifyIdToken(idToken, true);

    // Ensure profile exists (if user was created directly in Firebase Auth console)
    const userRef = adminDb.collection("users").doc(decoded.uid);
    const userSnap = await userRef.get();

    let role: UserRole = isValidRole(decoded.role) ? decoded.role : "student";
    let displayName = decoded.name ?? decoded.email?.split("@")[0] ?? "Student";

    if (!userSnap.exists) {
      // Never grant privileged role on first auto-sync unless custom claim already exists server-side
      await userRef.set({
        uid: decoded.uid,
        displayName,
        email: (decoded.email ?? "").toLowerCase(),
        phone: "",
        photoURL: decoded.picture ?? "",
        role,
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
    } else {
      const data = userSnap.data() ?? {};
      if (data.status === "suspended") {
        return NextResponse.json(
          { error: "This account is suspended. Please contact support." },
          { status: 403 }
        );
      }
      if (!isValidRole(decoded.role) && isValidRole(data.role)) {
        role = data.role;
      }
      if (typeof data.displayName === "string" && data.displayName.trim()) {
        displayName = data.displayName;
      }
    }

    // Keep custom claim synced with server-verified role
    if (decoded.role !== role) {
      await adminAuth.setCustomUserClaims(decoded.uid, { role });
    }

    if (staffOnly && role === "student") {
      return NextResponse.json(
        {
          error:
            "This login is restricted to Faculty and Super Admin accounts. Please use the Student Sign In page.",
        },
        { status: 403 }
      );
    }

    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_DURATION_MS,
    });

    const response = NextResponse.json({
      ok: true,
      role,
      displayName,
      homeRoute: getHomeRouteForRole(role),
    });

    response.cookies.set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_MS / 1000,
    });

    return response;
  } catch (error) {
    console.error("[api/auth/session]", error);
    return NextResponse.json(
      { error: "Invalid or expired authentication token." },
      { status: 401 }
    );
  }
}

