import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { listStudyMaterials } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { MaterialsManager } from "@/components/admin/materials-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { FACULTY_NAV_ITEMS } from "@/lib/navigation";

async function FacultyMaterialsContent() {
  const user = await requirePageUser(["faculty", "super_admin"]);
  const scopeIds =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? user.assignedCourseIds
      : undefined;

  const [allCourses, materials] = await Promise.all([
    listCourses({ publishedOnly: false }),
    listStudyMaterials({ publishedOnly: false, courseIds: scopeIds }),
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
      title="Study Materials"
      subtitle="Upload PDF notes for your assigned courses"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <MaterialsManager
        courses={courses}
        units={units}
        initialMaterials={materials}
      />
    </AppShell>
  );
}

export default function FacultyMaterialsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <FacultyMaterialsContent />
    </Suspense>
  );
}

