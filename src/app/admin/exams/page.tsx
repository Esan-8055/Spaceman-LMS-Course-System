import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { listAdminQuestions, listExams } from "@/services/exams";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { ExamsManager } from "@/components/admin/exams-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminExamsContent() {
  await requirePageUser(["super_admin"]);
  const courses = await listCourses({ publishedOnly: false });
  const firstCourseId = courses[0]?.id ?? "";

  const [initialUnits, initialQuestions, initialExams] = await Promise.all([
    firstCourseId ? listUnitsByCourse(firstCourseId, { publishedOnly: false }) : [],
    firstCourseId ? listAdminQuestions({ courseId: firstCourseId }) : [],
    listExams({ publishedOnly: false }),
  ]);

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Examinations"
      subtitle="Create and schedule tests with server-enforced rules and scoring"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <ExamsManager
        courses={courses}
        initialUnits={initialUnits}
        initialQuestions={initialQuestions}
        initialExams={initialExams}
      />
    </AppShell>
  );
}

export default function AdminExamsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminExamsContent />
    </Suspense>
  );
}

