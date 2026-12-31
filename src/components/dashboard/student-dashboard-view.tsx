import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  Dna,
  FlaskConical,
  GraduationCap,
  Layers,
  Microscope,
  PlayCircle,
  Trophy,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import type { StudentDashboardData } from "@/services/dashboard";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { GamifiedAvatar } from "@/components/gamification/gamified-avatar";
import { StreakFireCard } from "@/components/gamification/streak-fire-badge";
import {
  DailyLearningActivityChart,
  WeeklyStatusChart,
} from "@/components/gamification/dashboard-analytics-charts";
import { cn } from "@/lib/utils";

function formatShortDate(iso: string | null): string {
  if (!iso) return "TBA";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "TBA";
  }
}

function formatExamType(type: string): string {
  switch (type) {
    case "daily":
      return "Daily Practice";
    case "weekly":
      return "Weekly Test";
    case "unit":
      return "Unit-Wise";
    case "monthly":
      return "Monthly Exam";
    case "pyq":
      return "PYQ Practice";
    case "mock":
      return "Full Mock";
    default:
      return type;
  }
}

const COURSE_TILE_STYLES = [
  {
    tile: "bg-[#EEF1FF] text-[#3B1DF7] border-[#D7DEFF]",
    bar: "from-[#3B1DF7] to-[#2457D6]",
    Icon: Dna,
  },
  {
    tile: "bg-[#E6FAFC] text-[#0891B2] border-[#B8F2F7]",
    bar: "from-[#06D6E0] to-[#0891B2]",
    Icon: Microscope,
  },
  {
    tile: "bg-[#ECF3FF] text-[#2457D6] border-[#D4E3FA]",
    bar: "from-[#2457D6] to-[#06D6E0]",
    Icon: FlaskConical,
  },
  {
    tile: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    bar: "from-emerald-500 to-[#06D6E0]",
    Icon: Layers,
  },
] as const;

interface StudentDashboardViewProps {
  user: SessionUser;
  data: StudentDashboardData;
}

export function StudentDashboardView({ user, data }: StudentDashboardViewProps) {
  const isPremium = data.subscription.status === "active";

  return (
    <div className="space-y-6">
      {/* 1. "Your Courses" Horizontal Card Shelf */}
      <section aria-label="Your courses" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-tight text-[#101A36]">
              Your Courses
            </h2>
            <Badge variant={isPremium ? "glow" : "neutral"}>
              {isPremium ? "PREMIUM" : "FREE"}
            </Badge>
            <span className="rounded-full border border-[#E6ECF5] bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {data.courses.length}{" "}
              {data.courses.length === 1 ? "course" : "courses"} ·{" "}
              {data.totalCompletedLessons}/{data.totalPublishedLessons} lessons
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {data.continueLearning ? (
              <Link
                href={`/courses/${encodeURIComponent(data.continueLearning.courseToken)}/lessons/${encodeURIComponent(data.continueLearning.lessonToken)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3B1DF7] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2457D6]"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                <span className="max-w-[180px] truncate">
                  Resume: {data.continueLearning.lessonTitle}
                </span>
              </Link>
            ) : null}
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#2457D6] hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {data.courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="No courses available yet"
            description="Once the administrator creates and publishes courses (e.g. CSIR-NET Life Sciences), they will appear here with live progress tracking."
            action={
              user.role === "super_admin" ? (
                <Link
                  href="/admin/courses"
                  className={cn(buttonVariants({ variant: "default" }))}
                >
                  Create Courses
                </Link>
              ) : (
                <Link
                  href="/courses"
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  Browse Catalog
                </Link>
              )
            }
          />
        ) : (
          <div
            className={cn(
              "gap-4",
              data.courses.length > 3
                ? "grid auto-cols-[minmax(280px,1fr)] grid-flow-col overflow-x-auto pb-2 snap-x"
                : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            )}
          >
            {data.courses.map((course, idx) => {
              const style = COURSE_TILE_STYLES[idx % COURSE_TILE_STYLES.length];
              const TileIcon = style.Icon;
              const mentorLabel =
                data.mentors[idx % data.mentors.length]?.displayName ??
                "Spaceman Academy";

              return (
                <Card
                  key={course.token}
                  className="flex flex-col justify-between snap-start border-[#E6ECF5] bg-white p-5 hover:border-[#D4E3FA]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                          style.tile
                        )}
                      >
                        <TileIcon className="h-5 w-5" />
                      </div>
                      <Badge variant="default" className="shrink-0">
                        {course.examCategory}
                      </Badge>
                    </div>

                    <h4 className="mt-4 line-clamp-2 text-base font-semibold tracking-tight text-[#101A36]">
                      {course.title}
                    </h4>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E6ECF5] bg-[#F8FAFC] px-2 py-0.5 font-medium text-slate-600">
                        <GraduationCap className="h-3 w-3 text-[#2457D6]" />
                        {mentorLabel}
                      </span>
                      <span>{course.unitCount} units</span>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div>
                      <div className="mb-1.5 flex items-baseline justify-between text-xs">
                        <span className="font-bold text-[#101A36]">
                          {course.completionPercent}%
                        </span>
                        <span className="font-medium text-slate-500">
                          {course.completedLessons}/{course.totalLessons} lessons
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
                        <div
                          className={cn(
                            "h-full rounded-full bg-gradient-to-r transition-all duration-300",
                            style.bar
                          )}
                          style={{ width: `${course.completionPercent}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href={
                        course.resumeLesson
                          ? `/courses/${encodeURIComponent(course.resumeLesson.courseToken)}/lessons/${encodeURIComponent(course.resumeLesson.lessonToken)}`
                          : `/courses/${encodeURIComponent(course.token)}`
                      }
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "w-full justify-between rounded-xl border-[#E6ECF5] bg-[#F8FAFC] text-[#101A36] hover:bg-[#ECF3FF] hover:text-[#2457D6]"
                      )}
                    >
                      <span className="truncate">
                        {course.resumeLesson ? "Resume" : "Open Course"}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Analytics + Right Sidebar Grid (8 cols Analytics & Exams beside 4 cols Streak & Leaderboard Sidebar) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Daily Learning Activity + Weekly Status aligned right beside 0 Days Streak card */}
        <div className="min-w-0 space-y-5 lg:col-span-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="md:col-span-7 min-w-0">
              <DailyLearningActivityChart points={data.dailyActivity} />
            </div>
            <div className="md:col-span-5 min-w-0">
              <WeeklyStatusChart bars={data.weeklyStatus} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Upcoming Examinations */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CalendarClock className="h-4 w-4 text-[#2457D6]" />
                      Upcoming Examinations
                    </CardTitle>
                    <CardDescription>
                      Scheduled tests &amp; live mocks
                    </CardDescription>
                  </div>
                  <Link
                    href="/exams"
                    className="shrink-0 text-xs font-medium text-[#2457D6] hover:underline"
                  >
                    All exams →
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {data.upcomingExams.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E6ECF5] bg-[#F8FAFC] p-5 text-center text-xs text-slate-600">
                    No upcoming examinations scheduled right now.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {data.upcomingExams.map((exam) => (
                      <Link
                        key={exam.token}
                        href={`/exams/${encodeURIComponent(exam.token)}`}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E6ECF5] bg-[#F8FAFC]/70 p-3 transition-colors hover:border-[#D4E3FA] hover:bg-[#ECF3FF]/45"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={exam.isLive ? "success" : "default"}>
                              {exam.isLive ? "Live Now" : formatExamType(exam.examType)}
                            </Badge>
                            <span className="text-[11px] text-slate-500">
                              {exam.durationMinutes} min · {exam.totalMarks} pts
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-[#101A36]">
                            {exam.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            Starts: {formatShortDate(exam.startAtIso)}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Examination Results */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <BarChart3 className="h-4 w-4 text-[#0891B2]" />
                      Recent Exam Results
                    </CardTitle>
                    <CardDescription>
                      Latest server-scored attempts
                    </CardDescription>
                  </div>
                  <Link
                    href="/results"
                    className="shrink-0 text-xs font-medium text-[#2457D6] hover:underline"
                  >
                    Analytics →
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                {data.recentResults.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E6ECF5] bg-[#F8FAFC] p-5 text-center text-xs text-slate-600">
                    No examination results recorded yet. Once you complete a test,
                    your score and percentage will appear here.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {data.recentResults.map((res) => (
                      <Link
                        key={res.token}
                        href={`/results/${encodeURIComponent(res.token)}`}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E6ECF5] bg-[#F8FAFC]/70 p-3 transition-colors hover:border-[#D4E3FA] hover:bg-[#ECF3FF]/45"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#101A36]">
                            {res.examTitle}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatShortDate(res.submittedAtIso)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-bold text-[#101A36]">
                            {res.score} / {res.totalMarks}
                          </p>
                          <p className="text-xs font-semibold text-[#2457D6]">
                            {res.percentage}%
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Sidebar: Streak & XP + Weekly Leaderboard aligned alongside charts */}
        <aside
          aria-label="Streak and leaderboard sidebar"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:col-span-4 lg:grid-cols-1"
        >
          <StreakFireCard
            streakCount={user.streakCount}
            longestStreak={user.longestStreak}
            dailyGoalMinutes={user.dailyGoalMinutes}
            minutesToday={data.minutesStudiedTodayEstimate}
            totalXp={user.totalXp}
          />

          {/* Weekly Leaderboard Preview */}
          <Card className="flex flex-col">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    Weekly Leaderboard
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Top learners ({data.weekPeriodKey.replace("weekly_", "")})
                  </CardDescription>
                </div>
                <Link
                  href="/leaderboard"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#2457D6] hover:underline"
                >
                  Full board
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="flex-1">
              {data.weeklyLeaderboard.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E6ECF5] bg-[#F8FAFC] p-4 text-center text-xs text-slate-600">
                  No weekly leaderboard scores recorded yet. Complete lessons or
                  tests to earn server-validated XP.
                </div>
              ) : (
                <div className="space-y-2">
                  {data.weeklyLeaderboard.map((entry) => (
                    <div
                      key={entry.uid}
                      className={cn(
                        "flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-sm transition-colors",
                        entry.isCurrentUser
                          ? "border-[#D4E3FA] bg-[#ECF3FF]/75"
                          : "border-[#E6ECF5] bg-[#F8FAFC]/60"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                            entry.rank === 1
                              ? "bg-amber-100 text-amber-800"
                              : entry.rank === 2
                                ? "bg-slate-200 text-slate-700"
                                : entry.rank === 3
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-white text-slate-600 border border-[#E6ECF5]"
                          )}
                        >
                          {entry.rank}
                        </span>
                        <GamifiedAvatar
                          name={entry.displayName}
                          xp={entry.xp}
                          role="student"
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#101A36]">
                            {entry.displayName}
                            {entry.isCurrentUser ? " (You)" : ""}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {entry.testsCompleted}{" "}
                            {entry.testsCompleted === 1 ? "test" : "tests"}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={entry.isCurrentUser ? "indigo" : "default"}
                        className="shrink-0"
                      >
                        <Award className="h-3 w-3" />
                        {entry.xp.toLocaleString("en-IN")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
