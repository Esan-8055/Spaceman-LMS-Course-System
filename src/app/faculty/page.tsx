import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarClock,
  Database,
  FileText,
  Layers,
  MessageSquare,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listCourses } from "@/services/courses";
import { listExams } from "@/services/exams";
import { getNavbarSummary } from "@/services/navbar";
import { listDoubtTickets, listStudyMaterials } from "@/services/operations";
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
import { FACULTY_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const COURSE_TILE_PALETTES = [
  "bg-[#EEF1FF] text-[#3B1DF7]",
  "bg-[#E6FAFC] text-[#0891B2]",
  "bg-[#ECF3FF] text-[#2457D6]",
  "bg-emerald-50 text-emerald-600",
] as const;

async function FacultyOverviewContent() {
  const user = await requirePageUser(["faculty", "super_admin"]);
  const scopeIds =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? user.assignedCourseIds
      : undefined;

  const [allCourses, materials, doubts, publishedExams, navbarData] = await Promise.all([
    listCourses({ publishedOnly: false }),
    listStudyMaterials({ publishedOnly: false, courseIds: scopeIds }),
    listDoubtTickets({ courseIds: scopeIds }),
    listExams({ publishedOnly: true }),
    getNavbarSummary(user),
  ]);

  const courses = scopeIds
    ? allCourses.filter((c) => scopeIds.includes(c.id))
    : allCourses;

  const scopedExams = scopeIds
    ? publishedExams.filter((e) => scopeIds.includes(e.courseId))
    : publishedExams;

  const calendarExams: CalendarExamMarker[] = scopedExams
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

  const pendingDoubts = doubts.filter((t) => t.status !== "resolved");
  const openDoubtsCount = pendingDoubts.length;

  const materialsByCourse = new Map<string, number>();
  for (const m of materials) {
    materialsByCourse.set(m.courseId, (materialsByCourse.get(m.courseId) ?? 0) + 1);
  }

  const pendingDoubtsByCourse = new Map<string, number>();
  for (const d of pendingDoubts) {
    pendingDoubtsByCourse.set(
      d.courseId,
      (pendingDoubtsByCourse.get(d.courseId) ?? 0) + 1
    );
  }

  const tier = getGamifiedTier(user.totalXp);

  const summaryKpis = [
    {
      label: "Assigned Courses",
      value: courses.length,
      icon: BookOpen,
      tileClass: "bg-[#EEF1FF] text-[#3B1DF7]",
    },
    {
      label: "Study Materials",
      value: materials.length,
      icon: FileText,
      tileClass: "bg-[#E6FAFC] text-[#0891B2]",
    },
    {
      label: "Pending Doubts",
      value: openDoubtsCount,
      icon: MessageSquare,
      tileClass:
        openDoubtsCount > 0
          ? "bg-amber-50 text-amber-600"
          : "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Scheduled Exams",
      value: calendarExams.length,
      icon: CalendarClock,
      tileClass: "bg-[#ECF3FF] text-[#2457D6]",
    },
  ];

  const shortcuts = [
    {
      label: "Assigned Courses",
      description: "Units & structure",
      href: "/faculty/courses",
      icon: BookOpen,
      tileClass: "bg-[#EEF1FF] text-[#3B1DF7]",
    },
    {
      label: "Video Lessons",
      description: "Publish & organize",
      href: "/faculty/lessons",
      icon: PlayCircle,
      tileClass: "bg-[#E6FAFC] text-[#0891B2]",
    },
    {
      label: "PDF Notes",
      description: "Study materials",
      href: "/faculty/materials",
      icon: FileText,
      tileClass: "bg-[#ECF3FF] text-[#2457D6]",
    },
    {
      label: "Question Bank",
      description: "Author CSIR items",
      href: "/faculty/questions",
      icon: Database,
      tileClass: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Performance",
      description: "Student exam scores",
      href: "/faculty/performance",
      icon: BarChart3,
      tileClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Doubt Support",
      description: "Reply to learners",
      href: "/faculty/doubts",
      icon: MessageSquare,
      tileClass:
        openDoubtsCount > 0
          ? "bg-amber-50 text-amber-600"
          : "bg-[#F2F6FA] text-slate-600",
    },
  ];

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={FACULTY_NAV_ITEMS}
      title="Faculty Workspace"
      subtitle={`Welcome, ${user.displayName}`}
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
                role={user.role}
                xp={user.totalXp}
                streakCount={user.streakCount}
                size="lg"
                showTierBadge
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="indigo">
                    <Sparkles className="h-3 w-3" />
                    Faculty Studio
                  </Badge>
                  <Badge variant="neutral">
                    Lv {tier.level} · {tier.tierName}
                  </Badge>
                  <Link href="/faculty/doubts">
                    <Badge variant={openDoubtsCount > 0 ? "warning" : "success"}>
                      <MessageSquare className="h-3 w-3" />
                      {openDoubtsCount} Pending Doubt
                      {openDoubtsCount === 1 ? "" : "s"}
                    </Badge>
                  </Link>
                </div>

                <h2 className="mt-2 text-xl font-bold tracking-tight text-[#101A36] sm:text-2xl">
                  Welcome back, {user.displayName}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Manage your assigned CSIR-NET modules, study notes, question
                  banks, and student doubts.
                </p>

                {courses.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {courses.slice(0, 3).map((course) => (
                      <Badge key={course.id} variant="cyan">
                        {course.title}
                      </Badge>
                    ))}
                    {courses.length > 3 ? (
                      <Badge variant="neutral">
                        +{courses.length - 3} more
                      </Badge>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/faculty/courses"
                className={cn(buttonVariants({ variant: "default", size: "sm" }))}
              >
                Open Courses
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/faculty/lessons"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                Manage Lessons
              </Link>
            </div>
          </div>
        </section>

        {/* KPI Summary Grid */}
        <section aria-label="Faculty summary metrics">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryKpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6ECF5] bg-white p-5 shadow-[0_12px_28px_-20px_rgba(16,26,54,0.12)]"
                >
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {kpi.label}
                    </p>
                    <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#101A36] tabular-nums">
                      {kpi.value}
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

        {/* Your Assigned Courses Shelf */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-semibold text-[#101A36]">
                Your Courses
              </h3>
              <Badge variant="default">
                {courses.length} {courses.length === 1 ? "Course" : "Courses"}
              </Badge>
            </div>
            <Link
              href="/faculty/courses"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2457D6] hover:underline"
            >
              Manage all courses
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCE5F0] bg-white p-8 text-center">
              <p className="text-sm font-medium text-[#101A36]">
                No courses assigned yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Contact a Super Admin to assign courses to your faculty profile.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {courses.map((course, idx) => {
                const tileClass =
                  COURSE_TILE_PALETTES[idx % COURSE_TILE_PALETTES.length];
                const noteCount = materialsByCourse.get(course.id) ?? 0;
                const courseDoubts = pendingDoubtsByCourse.get(course.id) ?? 0;

                return (
                  <div
                    key={course.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E6ECF5] bg-white p-5 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)] transition-all hover:border-[#C9D8EE]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                            tileClass
                          )}
                        >
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Badge variant="neutral">{course.examCategory}</Badge>
                          <Badge
                            variant={course.isPublished ? "success" : "warning"}
                          >
                            {course.isPublished ? "Published" : "Draft"}
                          </Badge>
                        </div>
                      </div>

                      <h4 className="mt-4 line-clamp-1 text-base font-semibold text-[#101A36]">
                        {course.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {course.description || "CSIR-NET curriculum track"}
                      </p>
                    </div>

                    <div className="mt-4 border-t border-[#EEF2F7] pt-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Layers className="h-3.5 w-3.5 text-[#2457D6]" />
                          {course.unitCount} Units
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <FileText className="h-3.5 w-3.5 text-[#0891B2]" />
                          {noteCount} PDF{noteCount === 1 ? "" : "s"}
                        </span>
                        {courseDoubts > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <MessageSquare className="h-3.5 w-3.5" />
                            {courseDoubts} Open
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <Link
                          href="/faculty/courses"
                          className={cn(
                            buttonVariants({ variant: "secondary", size: "sm" }),
                            "flex-1 justify-center"
                          )}
                        >
                          Open Courses
                        </Link>
                        <Link
                          href="/faculty/lessons"
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "flex-1 justify-center"
                          )}
                        >
                          Lessons
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Split Row: Shortcuts + Doubts Preview (7 cols) & Exam Calendar (5 cols) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            {/* Faculty Shortcuts */}
            <section className="rounded-2xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#101A36]">
                    Faculty Shortcuts
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Direct tools for content authoring and student mentoring
                  </p>
                </div>
                <Badge variant="neutral">{shortcuts.length} Shortcuts</Badge>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {shortcuts.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E6ECF5] bg-[#F8FAFC] p-3.5 transition-all hover:border-[#C9D8EE] hover:bg-white hover:shadow-[0_10px_22px_-14px_rgba(36,87,214,0.2)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
                            item.tileClass
                          )}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#101A36]">
                            {item.label}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2457D6]" />
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Pending Student Doubts Preview */}
            <section className="rounded-2xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <MessageSquare className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#101A36]">
                      Pending Student Doubts
                    </h3>
                    <p className="text-xs text-slate-500">
                      Open and in-progress learner questions awaiting resolution
                    </p>
                  </div>
                </div>
                <Link
                  href="/faculty/doubts"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2457D6] hover:underline"
                >
                  Open queue
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {pendingDoubts.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-[#DCE5F0] bg-[#F8FAFC] p-5 text-center">
                  <p className="text-sm font-medium text-[#101A36]">
                    All student doubts are resolved.
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    New learner questions for your courses will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {pendingDoubts.slice(0, 5).map((ticket) => (
                    <Link
                      key={ticket.id}
                      href="/faculty/doubts"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E6ECF5] bg-[#F8FAFC] px-4 py-3 transition-colors hover:border-[#C9D8EE] hover:bg-white"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#101A36]">
                          {ticket.subject}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {ticket.studentName} · {ticket.replyCount} repl
                          {ticket.replyCount === 1 ? "y" : "ies"}
                        </p>
                      </div>
                      <Badge
                        variant={
                          ticket.status === "open" ? "warning" : "default"
                        }
                        className="shrink-0 capitalize"
                      >
                        {ticket.status.replace("_", " ")}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="lg:col-span-5">
            <StudyCalendarWidget
              activeStudyDates={[]}
              upcomingExams={calendarExams}
              streakCount={user.streakCount}
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function FacultyPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <DashboardSkeleton />
        </div>
      }
    >
      <FacultyOverviewContent />
    </Suspense>
  );
}
