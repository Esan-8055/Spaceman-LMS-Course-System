import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { listCourses } from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { CoursesManager } from "@/components/admin/courses-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminCoursesContent() {
  await requirePageUser(["super_admin"]);
  const courses = await listCourses({ publishedOnly: false });

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Course Management"
      subtitle="Create, edit, publish, and organize courses"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <CoursesManager initialCourses={courses} />
    </AppShell>
  );
}

export default function AdminCoursesPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminCoursesContent />
    </Suspense>
  );
}

