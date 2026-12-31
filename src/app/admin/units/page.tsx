import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { decryptRouteToken } from "@/lib/security/route-token";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { UnitsManager } from "@/components/admin/units-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminUnitsContent({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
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

  const initialUnits = initialCourseId
    ? await listUnitsByCourse(initialCourseId, { publishedOnly: false })
    : [];

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Unit Management"
      subtitle="Dynamically create, edit, reorder, and delete syllabus units"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <UnitsManager
        courses={courses}
        initialCourseId={initialCourseId}
        initialUnits={initialUnits}
      />
    </AppShell>
  );
}

export default function AdminUnitsPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminUnitsContent searchParams={searchParams} />
    </Suspense>
  );
}

