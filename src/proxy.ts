import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "__session";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/courses",
  "/materials",
  "/exams",
  "/results",
  "/leaderboard",
  "/doubts",
  "/subscription",
  "/profile",
  "/faculty",
  "/admin",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Next.js 16 Proxy guard.
 * Performs fast optimistic session-cookie presence checks and applies strict
 * private no-store caching headers on every protected route.
 * Authoritative cryptographic verification & RBAC run inside Server Components / API routes.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(
    request.cookies.get(SESSION_COOKIE_NAME)?.value
  );

  if (!hasSessionCookie) {
    const loginPath =
      pathname.startsWith("/admin") || pathname.startsWith("/faculty")
        ? "/staff-login"
        : "/login";
    const loginUrl = new URL(loginPath, request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    const response = NextResponse.redirect(loginUrl);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/courses/:path*",
    "/materials/:path*",
    "/exams/:path*",
    "/results/:path*",
    "/leaderboard/:path*",
    "/doubts/:path*",
    "/subscription/:path*",
    "/profile/:path*",
    "/faculty/:path*",
    "/admin/:path*",
  ],
};

