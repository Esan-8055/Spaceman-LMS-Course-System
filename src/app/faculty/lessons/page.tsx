import { Suspense } from "react";
import Link from "next/link";
import { PlayCircle } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses, listLessonsByCourse } from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { FACULTY_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

async function FacultyLessonsContent() {
  const user = await requirePageUser(["faculty", "super_admin"]);
  const all = await listCourses({ publishedOnly: false });
  const courses =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? all.filter((c) => user.assignedCourseIds.includes(c.id))
      : all;

  const grouped = await Promise.all(
    courses.map(async (c) => ({
      course: c,
      lessons: await listLessonsByCourse(c.id, { publishedOnly: false }),
    }))
  );

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={FACULTY_NAV_ITEMS}
      title="Assigned Lessons"
      subtitle="Review video lessons across your assigned courses"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      {grouped.every((g) => g.lessons.length === 0) ? (
        <EmptyState
          icon={<PlayCircle className="h-6 w-6" />}
          title="No lessons available"
          description="Lessons published in your assigned courses will appear here."
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(({ course, lessons }) =>
            lessons.length === 0 ? null : (
              <div key={course.id} className="space-y-2.5">
                <h2 className="text-base font-semibold text-[#101A36]">
                  {course.title}
                </h2>
                <div className="space-y-2">
                  {lessons.map((l) => (
                    <Card key={l.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant={l.isPublished ? "success" : "warning"}>
                            {l.isPublished ? "Published" : "Draft"}
                          </Badge>
                          <span className="font-medium text-sm text-[#101A36]">
                            {l.title}
                          </span>
                        </div>
                      </div>
                      <Link
                        href={`/courses/${encodeURIComponent(course.token)}/lessons/${encodeURIComponent(l.token)}`}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                      >
                        Preview Lesson
                      </Link>
                    </Card>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </AppShell>
  );
}

export default function FacultyLessonsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <FacultyLessonsContent />
    </Suspense>
  );
}

