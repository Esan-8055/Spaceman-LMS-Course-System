import { Suspense } from "react";
import { Download, ExternalLink, FileText } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses, listUnitsByCourse } from "@/services/courses";
import { listStudyMaterials } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

async function StudentMaterialsContent() {
  const user = await requirePageUser();
  const isStaff = user.role === "super_admin" || user.role === "faculty";
  const [materials, courses] = await Promise.all([
    listStudyMaterials({ publishedOnly: !isStaff }),
    listCourses({ publishedOnly: !isStaff }),
  ]);

  const unitsAll = (
    await Promise.all(courses.map((c) => listUnitsByCourse(c.id, { publishedOnly: !isStaff })))
  ).flat();
  const unitMap = new Map(
    unitsAll.map((u) => [u.id, `Unit ${String(u.unitNumber).padStart(2, "0")}: ${u.title}`])
  );

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Study Materials"
      subtitle="Unit-wise and topic-wise PDF lecture notes"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      {materials.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No study materials published yet"
          description="Unit-wise PDF notes and reference handouts uploaded by faculty will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {materials.map((m) => (
            <Card key={m.id} className="flex flex-col p-5 gap-3">
              <div className="flex flex-wrap gap-1.5">
                {m.unitId ? <Badge>{unitMap.get(m.unitId) ?? "Unit"}</Badge> : null}
                {m.topicTag ? <Badge variant="neutral">{m.topicTag}</Badge> : null}
              </div>
              <h2 className="text-base font-semibold text-[#101A36]">{m.title}</h2>
              {m.description ? (
                <p className="text-xs leading-relaxed text-slate-600 flex-1">
                  {m.description}
                </p>
              ) : (
                <div className="flex-1" />
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={m.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview PDF
                </a>
                {m.downloadable ? (
                  <a
                    href={m.fileUrl}
                    download
                    className={cn(buttonVariants({ variant: "default", size: "sm" }))}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export default function StudentMaterialsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <StudentMaterialsContent />
    </Suspense>
  );
}

