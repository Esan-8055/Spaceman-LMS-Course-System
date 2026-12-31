import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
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
import { FACULTY_NAV_ITEMS } from "@/lib/navigation";

async function FacultyQuestionsContent() {
  const user = await requirePageUser(["faculty", "super_admin"]);
  const all = await listCourses({ publishedOnly: false });
  const courses =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? all.filter((c) => user.assignedCourseIds.includes(c.id))
      : all;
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
      roleLabel={getRoleLabel(user.role)}
      items={FACULTY_NAV_ITEMS}
      title="Question Bank"
      subtitle="Add and manage questions for assigned courses"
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

export default function FacultyQuestionsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <FacultyQuestionsContent />
    </Suspense>
  );
}

