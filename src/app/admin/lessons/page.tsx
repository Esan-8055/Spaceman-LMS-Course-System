import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { decryptRouteToken } from "@/lib/security/route-token";
import {
  listCourses,
  listLessonsByCourse,
  listUnitsByCourse,
} from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { LessonsManager } from "@/components/admin/lessons-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminLessonsContent({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; unit?: string }>;
}) {
  await requirePageUser(["super_admin"]);
  const sp = await searchParams;
  const courses = await listCourses({ publishedOnly: false });

  let initialCourseId = courses[0]?.id ?? "";
  if (sp.course) {
    const decoded = decryptRouteToken<{ type: string; id: string }>(sp.course);
    if (decoded?.type === "course" && courses.some((c) => c.id === decoded.id)) {
      initialCourseId = decoded.id;
    }
  }

  const [initialUnits, initialLessons] = initialCourseId
    ? await Promise.all([
        listUnitsByCourse(initialCourseId, { publishedOnly: false }),
        listLessonsByCourse(initialCourseId, { publishedOnly: false }),
      ])
    : [[], []];

  let initialUnitId = initialUnits[0]?.id ?? "";
  if (sp.unit) {
    const decoded = decryptRouteToken<{ type: string; id: string }>(sp.unit);
    if (decoded?.type === "unit" && initialUnits.some((u) => u.id === decoded.id)) {
      initialUnitId = decoded.id;
    }
  }

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Lesson Management"
      subtitle="Attach YouTube videos, durations, and PDF lecture notes"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <LessonsManager
        courses={courses}
        initialCourseId={initialCourseId}
        initialUnits={initialUnits}
        initialUnitId={initialUnitId}
        initialLessons={initialLessons}
      />
    </AppShell>
  );
}

export default function AdminLessonsPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; unit?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminLessonsContent searchParams={searchParams} />
    </Suspense>
  );
}

