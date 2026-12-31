import "server-only";

import { NextResponse } from "next/server";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";
import { getHomeRouteForRole } from "@/lib/auth/permissions";
import type { UserRole } from "@/types/lms";

/**
 * Server Component guard. Always verifies session cookie cryptographically.
 * - Unauthenticated -> redirects to /login
 * - Wrong role -> redirects to /unauthorized (never leaks protected content)
 */
export async function requirePageUser(
  allowedRoles?: UserRole[]
): Promise<SessionUser> {
  await io();
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    redirect("/unauthorized");
  }

  return user;
}

/**
 * Helper for auth pages (e.g. /login, /register) to redirect already signed-in users
 * to their role-specific workspace.
 */
export async function redirectIfAuthenticated(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    redirect(getHomeRouteForRole(user.role));
  }
}

/**
 * API Route Handler guard. Returns either `{ user }` or an immediate 401/403 NextResponse.
 */
export async function requireApiUser(
  allowedRoles?: UserRole[]
): Promise<
  | { user: SessionUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }

  return { user, errorResponse: null };
}

