import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import type { NavbarSummaryData } from "@/lib/navbar-types";
import { getStudentDashboardData } from "@/services/dashboard";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { StudentDashboardView } from "@/components/dashboard/student-dashboard-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";

async function StudentDashboardContent() {
  const user = await requirePageUser(["student", "faculty", "super_admin"]);
  const data = await getStudentDashboardData(user);

  const navbarData: NavbarSummaryData = {
    role: user.role,
    displayName: user.displayName,
    streakCount: user.streakCount,
    totalXp: user.totalXp,
    activeStudyDates: data.activeStudyDates,
    upcomingExams: data.upcomingExams
      .filter((exam) => Boolean(exam.startAtIso || exam.endAtIso))
      .map((exam) => ({
        title: exam.title,
        dateIso: exam.startAtIso ?? exam.endAtIso ?? "",
        examType: exam.examType,
        isLive: exam.isLive,
        token: exam.token,
      })),
    announcements: data.announcements.map((item) => ({
      id: item.id,
      title: item.title,
      body: item.body,
      priority: item.priority === "high" ? "high" : "normal",
      pinned: item.pinned,
      publishedAtIso: item.publishedAtIso,
    })),
    subscription:
      user.role === "super_admin" || user.role === "faculty"
        ? {
            status: "staff",
            planName: getRoleLabel(user.role),
            endAtIso: null,
          }
        : data.subscription,
  };

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Courses Dashboard"
      subtitle={`Hello ${user.displayName}, welcome back!`}
      displayName={user.displayName}
      streakCount={user.streakCount}
      totalXp={user.totalXp}
      navbarData={navbarData}
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <StudentDashboardView user={user} data={data} />
    </AppShell>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <DashboardSkeleton />
        </div>
      }
    >
      <StudentDashboardContent />
    </Suspense>
  );
}
