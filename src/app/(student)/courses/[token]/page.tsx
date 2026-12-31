import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Layers,
  Lock,
  PlayCircle,
  ShieldAlert,
} from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { decryptRouteToken } from "@/lib/security/route-token";
import { getStudentCourseDetail } from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { UnitShowcaseCard } from "@/components/courses/unit-showcase-card";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn, formatDuration } from "@/lib/utils";

async function CourseDetailContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const user = await requirePageUser();
  const isStaff = user.role === "super_admin" || user.role === "faculty";

  const payload = decryptRouteToken<{ type: string; id: string }>(token);
  if (!payload || payload.type !== "course" || !payload.id) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Course Unavailable"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-amber-600" />}
          title="Invalid or expired encrypted course link"
          description="Please open your course directly from the Courses page."
          action={
            <Link href="/courses" className={cn(buttonVariants())}>
              Back to Courses
            </Link>
          }
        />
      </AppShell>
    );
  }

  const detail = await getStudentCourseDetail(user.uid, payload.id, isStaff);
  if (!detail) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Course Not Found"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="Course not found or unpublished"
          description="This course may have been removed or is not yet published."
          action={
            <Link href="/courses" className={cn(buttonVariants())}>
              Back to Courses
            </Link>
          }
        />
      </AppShell>
    );
  }

  const {
    course,
    hasAccess,
    units,
    totalLessons,
    completedLessons,
    completionPercent,
    resumeLesson,
  } = detail;

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title={course.title}
      subtitle={`${course.examCategory} · ${units.length} units`}
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <div className="space-y-6">
        <Link
          href="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#101A36]"
        >
          <ArrowLeft className="h-4 w-4" />
          All Courses
        </Link>

        {/* Course Progress Header */}
        <Card className="clay-navy overflow-hidden border-0">
          <div className="p-6 text-white sm:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <Badge className="mb-3 bg-white/15 text-white border-white/20">
                  {course.examCategory}
                </Badge>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {course.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {course.description}
                </p>
              </div>

              {hasAccess && resumeLesson ? (
                <Link
                  href={`/courses/${encodeURIComponent(token)}/lessons/${encodeURIComponent(resumeLesson.lessonToken)}`}
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "shrink-0 bg-[#2457D6] hover:bg-[#1D46B0]"
                  )}
                >
                  <PlayCircle className="h-4 w-4" />
                  {completedLessons > 0 ? "Resume Learning" : "Start Learning"}
                </Link>
              ) : !hasAccess ? (
                <Link
                  href="/subscription"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "shrink-0 bg-[#2457D6] hover:bg-[#1D46B0]"
                  )}
                >
                  <Lock className="h-4 w-4" />
                  Subscribe to Unlock Videos
                </Link>
              ) : null}
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-300">
                <span>
                  Overall Progress: {completedLessons} / {totalLessons} lessons completed
                </span>
                <span className="text-white">{completionPercent}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#2457D6] transition-all duration-300"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Units Grid */}
        {units.length === 0 ? (
          <EmptyState
            icon={<Layers className="h-6 w-6" />}
            title="No syllabus units added yet"
            description="Once the administrator configures the units for this course, they will appear here."
          />
        ) : (
          <div className="clay-well rounded-[32px] p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {units.map((unit) => {
                const previewLesson = unit.lessons.find((l) => l.isPreview);
                const nextLesson = hasAccess
                  ? (unit.lessons.find(
                      (l) => !unit.completedLessonIds.includes(l.id)
                    ) ?? unit.lessons[0])
                  : previewLesson;
                const isUnitDone =
                  hasAccess &&
                  unit.lessons.length > 0 &&
                  unit.completionPercent === 100;
                const padded = String(unit.unitNumber).padStart(2, "0");
                const lessonHref = nextLesson
                  ? `/courses/${encodeURIComponent(token)}/lessons/${encodeURIComponent(nextLesson.token)}`
                  : !hasAccess && unit.lessons.length > 0
                    ? "/subscription"
                    : undefined;

                return (
                  <UnitShowcaseCard
                    key={unit.token}
                    unitNumber={unit.unitNumber}
                    badgeText={
                      isUnitDone
                        ? `Unit ${padded} · Completed`
                        : !hasAccess && unit.lessons.length > 0 && !previewLesson
                          ? `Unit ${padded} · Paid`
                          : `Unit ${padded}`
                    }
                    title={unit.title}
                    subtitle={`${unit.lessons.length} Lessons · ${unit.objectives.length} Objectives`}
                    description={
                      unit.description ||
                      "Structured video lectures, reference notes, and progress tracking for this syllabus unit."
                    }
                    thumbnailUrl={unit.thumbnailUrl || undefined}
                    metricLabel={
                      !hasAccess
                        ? previewLesson
                          ? "Free Preview"
                          : "Paid Plan"
                        : isUnitDone
                          ? "100% Done"
                          : `${unit.completionPercent}% Done`
                    }
                    ctaLabel={
                      !hasAccess
                        ? previewLesson
                          ? "Watch Preview"
                          : unit.lessons.length > 0
                            ? "Unlock"
                            : "Coming Soon"
                        : !nextLesson
                          ? "Coming Soon"
                          : isUnitDone
                            ? "Review"
                            : unit.completedLessonIds.length > 0
                              ? "Continue"
                              : "Start Unit"
                    }
                    ctaHref={lessonHref}
                    completed={isUnitDone}
                    totalDots={Math.max(3, Math.min(6, unit.lessons.length || 4))}
                    activeDots={
                      isUnitDone
                        ? Math.max(3, Math.min(6, unit.lessons.length || 4))
                        : Math.max(
                            unit.completedLessonIds.length > 0 ? 1 : 0,
                            Math.round(
                              (unit.completionPercent / 100) *
                                Math.max(3, Math.min(6, unit.lessons.length || 4))
                            )
                          )
                    }
                  >
                    {unit.objectives.length > 0 ? (
                      <div className="clay-well rounded-2xl p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                          Learning Objectives
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                          {unit.objectives.slice(0, 2).map((obj, idx) => (
                            <li key={idx} className="line-clamp-1">
                              {obj}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {unit.lessons.length === 0 ? (
                      <p className="text-xs italic text-slate-500">
                        Lessons for this unit will be published soon.
                      </p>
                    ) : (
                      <div className="space-y-1.5 border-t border-[#E3EAF2] pt-2.5">
                        {unit.lessons.slice(0, 4).map((lesson) => {
                          const done = unit.completedLessonIds.includes(
                            lesson.id
                          );
                          const lessonLocked = !hasAccess && !lesson.isPreview;
                          return (
                            <Link
                              key={lesson.token}
                              href={
                                lessonLocked
                                  ? "/subscription"
                                  : `/courses/${encodeURIComponent(token)}/lessons/${encodeURIComponent(lesson.token)}`
                              }
                              className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E3EAF2] bg-[#F8FAFD] px-3 py-2 text-xs transition-colors hover:bg-[#EEF4FB]"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                {lessonLocked ? (
                                  <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                ) : done ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                ) : (
                                  <PlayCircle className="h-3.5 w-3.5 shrink-0 text-[#0F172A]" />
                                )}
                                <span className="truncate font-medium text-[#0F172A]">
                                  {lesson.title}
                                </span>
                              </span>
                              <span className="shrink-0 text-[11px] text-slate-500">
                                {lessonLocked
                                  ? "Paid"
                                  : lesson.durationSeconds > 0
                                    ? formatDuration(lesson.durationSeconds)
                                    : "Open"}
                              </span>
                            </Link>
                          );
                        })}
                        {unit.lessons.length > 4 ? (
                          <p className="px-1 text-[11px] font-medium text-slate-500">
                            +{unit.lessons.length - 4} more lessons inside unit
                          </p>
                        ) : null}
                      </div>
                    )}
                  </UnitShowcaseCard>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function CourseDetailPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <CourseDetailContent params={params} />
    </Suspense>
  );
}

