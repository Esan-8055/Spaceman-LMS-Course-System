import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { listStudyMaterials } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { MaterialsManager } from "@/components/admin/materials-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminMaterialsContent() {
  await requirePageUser(["super_admin"]);
  const [courses, materials] = await Promise.all([
    listCourses({ publishedOnly: false }),
    listStudyMaterials({ publishedOnly: false }),
  ]);
  const units = (
    await Promise.all(courses.map((c) => listUnitsByCourse(c.id, { publishedOnly: false })))
  ).flat();

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Study Materials"
      subtitle="Upload and organize unit-wise PDF lecture notes"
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

export default function AdminMaterialsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminMaterialsContent />
    </Suspense>
  );
}

