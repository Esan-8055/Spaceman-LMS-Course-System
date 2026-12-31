import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Layers } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses } from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

async function StudentCoursesContent() {
  const user = await requirePageUser();
  const isStaff = user.role === "super_admin" || user.role === "faculty";
  const courses = await listCourses({ publishedOnly: !isStaff });

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Courses"
      subtitle="Browse your structured preparation courses"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      {courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No published courses yet"
          description="Your academy administrator has not published courses yet. Check back soon or contact Spaceman Academy support."
          action={
            isStaff ? (
              <Link
                href="/admin/courses"
                className={cn(buttonVariants({ variant: "default" }))}
              >
                Open Course Management
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Card key={course.token} className="flex flex-col overflow-hidden">
              <div className="clay-navy px-5 py-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    {course.examCategory}
                  </span>
                  {!course.isPublished ? (
                    <Badge variant="warning">Draft</Badge>
                  ) : null}
                </div>
                <h2 className="mt-2 text-lg font-bold leading-snug">
                  {course.title}
                </h2>
              </div>
              <CardHeader className="flex-1">
                <CardDescription className="line-clamp-3">
                  {course.description}
                </CardDescription>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Layers className="h-3.5 w-3.5 text-[#2457D6]" />
                  {course.unitCount} Syllabus Units
                </div>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/courses/${encodeURIComponent(course.token)}`}
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "w-full justify-between"
                  )}
                >
                  Open Course
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export default function StudentCoursesPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <StudentCoursesContent />
    </Suspense>
  );
}

