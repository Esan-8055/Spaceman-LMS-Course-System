import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { listDoubtTickets } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { DoubtsClient } from "@/components/doubts/doubts-client";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { FACULTY_NAV_ITEMS } from "@/lib/navigation";

async function FacultyDoubtsContent() {
  const user = await requirePageUser(["faculty", "super_admin"]);
  const scopeIds =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? user.assignedCourseIds
      : undefined;

  const [allCourses, tickets] = await Promise.all([
    listCourses({ publishedOnly: false }),
    listDoubtTickets({ courseIds: scopeIds }),
  ]);
  const courses = scopeIds
    ? allCourses.filter((c) => scopeIds.includes(c.id))
    : allCourses;
  const units = (
    await Promise.all(courses.map((c) => listUnitsByCourse(c.id, { publishedOnly: false })))
  ).flat();

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={FACULTY_NAV_ITEMS}
      title="Doubt Management"
      subtitle="Respond to student doubts for your assigned courses"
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

export default function FacultyDoubtsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <FacultyDoubtsContent />
    </Suspense>
  );
}

