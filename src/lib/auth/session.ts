import "server-only";

import { cookies } from "next/headers";
import { io } from "next/cache";
import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { isValidRole, SESSION_COOKIE_NAME } from "@/lib/auth/permissions";
import type { AccountStatus, UserProfile, UserRole } from "@/types/lms";

export interface SessionUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  status: AccountStatus;
  assignedCourseIds: string[];
  assignedUnitIds: string[];
  dailyGoalMinutes: number;
  streakCount: number;
  longestStreak: number;
  totalXp: number;
  phone?: string;
}

/**
 * Cryptographically verifies the HTTP-only __session cookie via Firebase Admin SDK,
 * checks revocation, and loads authoritative role/status from custom claims + Firestore.
 * NEVER trusts any role value sent by the client.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    await io();
    const decoded = await getAdminAuth().verifySessionCookie(
      sessionCookie,
      true
    );

    const userDoc = await getAdminDb().collection("users").doc(decoded.uid).get();
    if (!userDoc.exists) {
      return null;
    }

    const data = userDoc.data() as Partial<UserProfile>;
    const status: AccountStatus =
      data.status === "suspended" ? "suspended" : "active";

    if (status === "suspended") {
      return null;
    }

    // Prefer Firebase Auth custom claim role; fall back to server-controlled Firestore doc only if missing
    const role: UserRole = isValidRole(decoded.role)
      ? decoded.role
      : isValidRole(data.role)
        ? data.role
        : "student";

    return {
      uid: decoded.uid,
      email: decoded.email ?? data.email ?? "",
      displayName: data.displayName ?? decoded.name ?? "Student",
      photoURL: data.photoURL ?? decoded.picture,
      role,
      status,
      assignedCourseIds: Array.isArray(data.assignedCourseIds)
        ? data.assignedCourseIds
        : [],
      assignedUnitIds: Array.isArray(data.assignedUnitIds)
        ? data.assignedUnitIds
        : [],
      dailyGoalMinutes:
        typeof data.dailyGoalMinutes === "number" ? data.dailyGoalMinutes : 60,
      streakCount: typeof data.streakCount === "number" ? data.streakCount : 0,
      longestStreak:
        typeof data.longestStreak === "number" ? data.longestStreak : 0,
      totalXp: typeof data.totalXp === "number" ? data.totalXp : 0,
      phone: data.phone,
    };
  } catch {
    return null;
  }
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

