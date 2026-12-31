import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { listDoubtTickets } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { DoubtsClient } from "@/components/doubts/doubts-client";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";

async function StudentDoubtsContent() {
  const user = await requirePageUser();
  const [courses, tickets] = await Promise.all([
    listCourses({ publishedOnly: true }),
    listDoubtTickets({ uid: user.uid }),
  ]);
  const units = (
    await Promise.all(courses.map((c) => listUnitsByCourse(c.id, { publishedOnly: true })))
  ).flat();

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Doubt Support"
      subtitle="Ask questions and track faculty replies"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <DoubtsClient
        mode="student"
        courses={courses}
        units={units}
        initialTickets={tickets}
      />
    </AppShell>
  );
}

export default function StudentDoubtsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <StudentDoubtsContent />
    </Suspense>
  );
}

