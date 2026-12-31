import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses } from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { FACULTY_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

async function FacultyCoursesContent() {
  const user = await requirePageUser(["faculty", "super_admin"]);
  const all = await listCourses({ publishedOnly: false });
  const courses =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? all.filter((c) => user.assignedCourseIds.includes(c.id))
      : all;

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={FACULTY_NAV_ITEMS}
      title="Assigned Courses"
      subtitle="Courses assigned by your Super Admin"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      {courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No assigned courses yet"
          description="Ask the Super Admin to assign courses to your faculty account."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {courses.map((c) => (
            <Card key={c.id}>
              <CardHeader>
                <CardTitle>{c.title}</CardTitle>
                <CardDescription>{c.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/courses/${encodeURIComponent(c.token)}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  Open Course View
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}

export default function FacultyCoursesPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <FacultyCoursesContent />
    </Suspense>
  );
}

