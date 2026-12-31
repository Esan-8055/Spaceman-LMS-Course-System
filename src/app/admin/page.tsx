import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  CreditCard,
  Database,
  GraduationCap,
  Layers,
  Megaphone,
  MessageSquare,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { listExams } from "@/services/exams";
import { getNavbarSummary } from "@/services/navbar";
import { getAdminOverviewStats, listAuditLogs } from "@/services/operations";
import {
  GamifiedAvatar,
  getGamifiedTier,
} from "@/components/gamification/gamified-avatar";
import {
  StudyCalendarWidget,
  type CalendarExamMarker,
} from "@/components/gamification/study-calendar-widget";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function formatAuditTime(iso: string | null): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

async function AdminOverviewContent() {
  const user = await requirePageUser(["super_admin"]);
  const [stats, recentLogs, publishedExams, navbarData] = await Promise.all([
    getAdminOverviewStats(),
    listAuditLogs(8),
    listExams({ publishedOnly: true }),
    getNavbarSummary(user),
  ]);

  const calendarExams: CalendarExamMarker[] = publishedExams
    .filter(
      (exam) =>
        Boolean(exam.startAtIso) &&
        (exam.statusLabel === "live" || exam.statusLabel === "upcoming")
    )
    .map((exam) => ({
      title: exam.title,
      dateIso: exam.startAtIso!,
      examType: exam.examType,
      isLive: exam.statusLabel === "live",
    }));

  const liveExamCount = publishedExams.filter(
    (exam) => exam.statusLabel === "live"
  ).length;

  const tier = getGamifiedTier(user.totalXp);

  const kpis = [
    {
      label: "Total Students",
      value: stats.totalStudents,
      icon: Users,
      tileClass: "bg-[#EEF1FF] text-[#3B1DF7]",
    },
    {
      label: "Active Students",
      value: stats.activeStudents,
      icon: ShieldCheck,
      tileClass: "bg-[#E6FAFC] text-[#0891B2]",
    },
    {
      label: "Faculty Members",
      value: stats.totalFaculty,
      icon: GraduationCap,
      tileClass: "bg-[#ECF3FF] text-[#2457D6]",
    },
    {
      label: "Total Courses",
      value: stats.totalCourses,
      icon: BookOpen,
      tileClass: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Published Lessons",
      value: stats.publishedLessons,
      icon: PlayCircle,
      tileClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Examinations",
      value: stats.totalExams,
      icon: ClipboardCheck,
      tileClass: "bg-[#EEF1FF] text-[#3B1DF7]",
    },
    {
      label: "Exam Attempts",
      value: stats.totalAttempts,
      icon: CalendarClock,
      tileClass: "bg-[#E6FAFC] text-[#0891B2]",
    },
    {
      label: "Active Subscriptions",
      value: stats.activeSubscriptions,
      icon: CreditCard,
      tileClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Open Doubts",
      value: stats.openDoubts,
      icon: MessageSquare,
      tileClass:
        stats.openDoubts > 0
          ? "bg-amber-50 text-amber-600"
          : "bg-[#F2F6FA] text-slate-600",
    },
  ];

  const quickActions = [
    {
      label: "Manage Courses",
      description: "Catalog & publishing",
      href: "/admin/courses",
      icon: BookOpen,
      tileClass: "bg-[#EEF1FF] text-[#3B1DF7]",
    },
    {
      label: "14-Unit Syllabus",
      description: "Curriculum structure",
      href: "/admin/units",
      icon: Layers,
      tileClass: "bg-[#E6FAFC] text-[#0891B2]",
    },
    {
      label: "Question Bank",
      description: "Part A, B & C items",
      href: "/admin/questions",
      icon: Database,
      tileClass: "bg-[#ECF3FF] text-[#2457D6]",
    },
    {
      label: "Exam Builder",
      description: "CBT schedule & rules",
      href: "/admin/exams",
      icon: ClipboardCheck,
      tileClass: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Faculty Accounts",
      description: "Course assignments",
      href: "/admin/faculty",
      icon: GraduationCap,
      tileClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Announcements",
      description: "Broadcast updates",
      href: "/admin/announcements",
      icon: Bell,
      tileClass: "bg-amber-50 text-amber-600",
    },
    {
      label: "Doubt Management",
      description: "Student ticket queue",
      href: "/admin/doubts",
      icon: MessageSquare,
      tileClass: "bg-[#E6FAFC] text-[#0891B2]",
    },
    {
      label: "Subscriptions",
      description: "Plans & active access",
      href: "/admin/subscriptions",
      icon: CreditCard,
      tileClass: "bg-[#EEF1FF] text-[#3B1DF7]",
    },
  ];

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Administration Overview"
      subtitle={`Signed in as ${user.displayName}`}
      displayName={user.displayName}
      navbarData={navbarData}
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <div className="space-y-6">
        {/* Welcome Banner */}
        <section className="rounded-2xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start sm:items-center gap-4">
              <GamifiedAvatar
                name={user.displayName}
                role="super_admin"
                xp={user.totalXp}
                streakCount={user.streakCount}
                size="lg"
                showTierBadge
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="indigo">
                    <Sparkles className="h-3 w-3" />
                    Admin Control Studio
                  </Badge>
                  <Badge variant="neutral">
                    Lv {tier.level} · {tier.tierName}
                  </Badge>
                </div>
                <h2 className="mt-2 text-xl font-bold tracking-tight text-[#101A36] sm:text-2xl">
                  Welcome back, {user.displayName}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Real-time snapshot of Spaceman Academy courses, CBT examinations,
                  and student operations.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge variant="cyan">
                    {stats.activeStudents} / {stats.totalStudents} Active Students
                  </Badge>
                  <Badge variant="default">
                    {stats.publishedLessons} Published Lessons
                  </Badge>
                  <Badge variant={liveExamCount > 0 ? "success" : "neutral"}>
                    {liveExamCount} Live Exam{liveExamCount === 1 ? "" : "s"}
                  </Badge>
                  <Badge variant={stats.openDoubts > 0 ? "warning" : "neutral"}>
                    {stats.openDoubts} Open Doubt{stats.openDoubts === 1 ? "" : "s"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/admin/courses"
                className={cn(buttonVariants({ variant: "default", size: "sm" }))}
              >
                Manage Courses
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/admin/exams"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Exam Builder
              </Link>
            </div>
          </div>
        </section>

        {/* KPI Metric Grid */}
        <section aria-label="Platform key metrics">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6ECF5] bg-white p-5 shadow-[0_12px_28px_-20px_rgba(16,26,54,0.12)] transition-colors hover:border-[#D2DFEE]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      {kpi.label}
                    </p>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#101A36] tabular-nums">
                      {kpi.value.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                      kpi.tileClass
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Split Row: Quick Actions + Study/Exam Calendar */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)] lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#101A36]">
                  Quick Actions
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Jump directly to core academic and operational consoles
                </p>
              </div>
              <Badge variant="neutral">{quickActions.length} Tools</Badge>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E6ECF5] bg-[#F8FAFC] p-3.5 transition-all hover:border-[#C9D8EE] hover:bg-white hover:shadow-[0_10px_22px_-14px_rgba(36,87,214,0.22)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
                          action.tileClass
                        )}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#101A36]">
                          {action.label}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {action.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2457D6]" />
                  </Link>
                );
              })}
            </div>
          </section>

          <div className="lg:col-span-5">
            <StudyCalendarWidget
              activeStudyDates={[]}
              upcomingExams={calendarExams}
              streakCount={user.streakCount}
            />
          </div>
        </div>

        {/* Recent Audit Logs */}
        <section className="rounded-2xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF1FF] text-[#3B1DF7]">
                <Megaphone className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#101A36]">
                  Recent Audit Logs
                </h3>
                <p className="text-xs text-slate-500">
                  Server-recorded administrative and publishing activity
                </p>
              </div>
            </div>
            <Link
              href="/admin/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2457D6] hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentLogs.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#DCE5F0] bg-[#F8FAFC] p-6 text-center">
              <p className="text-sm text-slate-500">
                No administrative audit logs recorded yet.
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#EEF2F7] rounded-xl border border-[#E6ECF5] bg-[#F8FAFC]/60">
              {recentLogs.map((log) => {
                const formattedTime = formatAuditTime(log.createdAtIso);
                return (
                  <div
                    key={log.id}
                    className="flex flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <Badge variant="default" className="shrink-0 font-mono text-[11px]">
                        {log.action}
                      </Badge>
                      <span className="truncate font-medium text-[#101A36]">
                        {log.summary}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11px] text-slate-500">
                      <Badge variant="neutral" className="capitalize">
                        {log.actorRole.replace("_", " ")}
                      </Badge>
                      {formattedTime ? <span>{formattedTime}</span> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <DashboardSkeleton />
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
