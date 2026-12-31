import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { listDoubtTickets } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { DoubtsClient } from "@/components/doubts/doubts-client";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminDoubtsContent() {
  await requirePageUser(["super_admin"]);
  const [courses, tickets] = await Promise.all([
    listCourses({ publishedOnly: false }),
    listDoubtTickets(),
  ]);
  const units = (
    await Promise.all(courses.map((c) => listUnitsByCourse(c.id, { publishedOnly: false })))
  ).flat();

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Doubt Management"
      subtitle="Review and resolve student questions across all courses"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <DoubtsClient
        mode="staff"
        courses={courses}
        units={units}
        initialTickets={tickets}
      />
    </AppShell>
  );
}

export default function AdminDoubtsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminDoubtsContent />
    </Suspense>
  );
}

