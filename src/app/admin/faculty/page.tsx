import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { listCourses } from "@/services/courses";
import { listUsersByRole } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { UsersManager } from "@/components/admin/users-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminFacultyContent() {
  await requirePageUser(["super_admin"]);
  const [users, courses] = await Promise.all([
    listUsersByRole("faculty"),
    listCourses({ publishedOnly: false }),
  ]);

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Faculty Management"
      subtitle="Create authorized instructors and assign courses"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <UsersManager mode="faculty" initialUsers={users} courses={courses} />
    </AppShell>
  );
}

export default function AdminFacultyPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminFacultyContent />
    </Suspense>
  );
}

