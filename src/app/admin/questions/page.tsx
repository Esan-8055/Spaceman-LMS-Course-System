import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import {
  listCourses,
  listLessonsByCourse,
  listUnitsByCourse,
} from "@/services/courses";
import { listAdminQuestions } from "@/services/exams";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { QuestionsManager } from "@/components/admin/questions-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminQuestionsContent() {
  await requirePageUser(["super_admin", "faculty"]);
  const courses = await listCourses({ publishedOnly: false });
  const initialCourseId = courses[0]?.id ?? "";

  const [initialUnits, initialLessons, initialQuestions] = initialCourseId
    ? await Promise.all([
        listUnitsByCourse(initialCourseId, { publishedOnly: false }),
        listLessonsByCourse(initialCourseId, { publishedOnly: false }),
        listAdminQuestions({ courseId: initialCourseId }),
      ])
    : [[], [], []];

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Question Bank"
      subtitle="Author single & multiple-correct MCQs with server-isolated answer keys"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <QuestionsManager
        courses={courses}
        initialCourseId={initialCourseId}
        initialUnits={initialUnits}
        initialLessons={initialLessons}
        initialQuestions={initialQuestions}
      />
    </AppShell>
  );
}

export default function AdminQuestionsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminQuestionsContent />
    </Suspense>
  );
}

