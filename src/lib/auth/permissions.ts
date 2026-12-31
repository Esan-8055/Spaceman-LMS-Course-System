import type { UserRole } from "@/types/lms";

export const SESSION_COOKIE_NAME = "__session";
export const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 5; // 5 days

export function isValidRole(value: unknown): value is UserRole {
  return value === "super_admin" || value === "faculty" || value === "student";
}

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case "super_admin":
      return "/admin";
    case "faculty":
      return "/faculty";
    case "student":
    default:
      return "/dashboard";
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "faculty":
      return "Faculty";
    case "student":
    default:
      return "Student";
  }
}

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  student: 1,
  faculty: 2,
  super_admin: 3,
};

