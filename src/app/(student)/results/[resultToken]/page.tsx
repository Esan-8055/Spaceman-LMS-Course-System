import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  MinusCircle,
  PlayCircle,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { decryptRouteToken } from "@/lib/security/route-token";
import { getExamResultDetail } from "@/services/exams";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn, formatDuration } from "@/lib/utils";

async function ResultDetailContent({
  params,
}: {
  params: Promise<{ resultToken: string }>;
}) {
  const { resultToken } = await params;
  const user = await requirePageUser();
  const isStaff = user.role === "super_admin" || user.role === "faculty";

  const payload = decryptRouteToken<{ type: string; id: string }>(resultToken);
  if (!payload || payload.type !== "result" || !payload.id) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Result Unavailable"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-amber-600" />}
          title="Invalid or expired encrypted result link"
          description="Open your results from the Results & Analytics page."
          action={
            <Link href="/results" className={cn(buttonVariants())}>
              Back to Results
            </Link>
          }
        />
      </AppShell>
    );
  }

  const detail = await getExamResultDetail({
    resultId: payload.id,
    viewerUid: user.uid,
    isStaff,
  });

  if (!detail) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Result Not Found"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6" />}
          title="Result not found or access denied"
          description="Students may only view their own examination results."
          action={
            <Link href="/results" className={cn(buttonVariants())}>
              Back to Results
            </Link>
          }
        />
      </AppShell>
    );
  }

  const { summary, showAnswers, reviewItems, courseToken } = detail;

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title={summary.examTitle}
      subtitle="Server-scored examination summary"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <div className="space-y-6">
        <Link
          href="/results"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#101A36]"
        >
          <ArrowLeft className="h-4 w-4" />
          All Results &amp; Analytics
        </Link>

        {/* Score Hero Card */}
        <Card className="overflow-hidden border-0">
          <div className="clay-navy p-6 text-white sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Badge className="bg-white/15 text-white border-white/20">
                  {summary.examType.toUpperCase()}
                </Badge>
                <h2 className="mt-2 text-2xl font-bold">{summary.examTitle}</h2>
                <p className="mt-1 text-sm text-slate-300">
                  Time taken: {formatDuration(summary.timeTakenSeconds)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 px-6 py-4 text-center">
                <p className="text-3xl font-bold">
                  {summary.score} / {summary.totalMarks}
                </p>
                <p className="text-sm font-semibold text-blue-300">
                  {summary.percentage}%
                </p>
              </div>
            </div>
          </div>

          <CardContent className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 p-3.5 text-emerald-800">
              <p className="text-xs font-medium">Correct</p>
              <p className="mt-1 text-xl font-bold">{summary.correctCount}</p>
            </div>
            <div className="rounded-xl bg-red-50 p-3.5 text-red-800">
              <p className="text-xs font-medium">Incorrect</p>
              <p className="mt-1 text-xl font-bold">{summary.incorrectCount}</p>
            </div>
            <div className="rounded-xl bg-[#F2F6FA] p-3.5 text-slate-700">
              <p className="text-xs font-medium">Unanswered</p>
              <p className="mt-1 text-xl font-bold">{summary.unansweredCount}</p>
            </div>
            <div className="rounded-xl bg-[#EEF3FF] p-3.5 text-[#2457D6]">
              <p className="text-xs font-medium">Percentage</p>
              <p className="mt-1 text-xl font-bold">{summary.percentage}%</p>
            </div>
          </CardContent>
        </Card>

        {/* Section & Topic Breakdown */}
        {summary.topicBreakdown.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Topic-Wise Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {summary.topicBreakdown.map((t) => (
                <div key={t.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#101A36]">
                      {t.unitTitle} · {t.topicTag}
                    </span>
                    <span className="text-slate-600">
                      {t.correct}✓ / {t.incorrect}✗ / {t.unanswered}— ({t.accuracyPercent}%)
                    </span>
                  </div>
                  <div className="clay-track h-2 w-full overflow-hidden rounded-full">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        t.accuracyPercent >= 70
                          ? "bg-emerald-600"
                          : t.accuracyPercent >= 40
                            ? "bg-amber-500"
                            : "bg-red-500"
                      )}
                      style={{ width: `${t.accuracyPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {/* Answer Key Review */}
        {showAnswers && reviewItems.length > 0 ? (
          <section className="space-y-4">
            <h3 className="text-lg font-semibold text-[#101A36]">
              Detailed Answer Review
            </h3>
            {reviewItems.map((item) => {
              const status = item.outcome.status;
              return (
                <Card key={item.questionId} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="navy">Q{item.order}</Badge>
                      <Badge variant="neutral">{item.unitTitle}</Badge>
                      {status === "correct" ? (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Correct (+{item.outcome.awardedMarks})
                        </Badge>
                      ) : status === "incorrect" ? (
                        <Badge variant="danger">
                          <XCircle className="h-3 w-3" />
                          Incorrect ({item.outcome.awardedMarks})
                        </Badge>
                      ) : status === "over_limit" ? (
                        <Badge variant="warning">Over Section Limit (0)</Badge>
                      ) : (
                        <Badge variant="neutral">
                          <MinusCircle className="h-3 w-3" />
                          Unanswered (0)
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-slate-500">
                      Time: {formatDuration(item.outcome.timeSpentSeconds)}
                    </span>
                  </div>

                  <p className="text-sm font-medium leading-relaxed text-[#101A36] whitespace-pre-line">
                    {item.prompt}
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {item.options.map((opt) => {
                      const isCorrect = item.correctOptionIds.includes(opt.id);
                      const isSelected =
                        item.outcome.selectedOptionIds.includes(opt.id);
                      return (
                        <div
                          key={opt.id}
                          className={cn(
                            "rounded-xl border px-3.5 py-2.5 text-xs",
                            isCorrect
                              ? "border-emerald-500 bg-emerald-50 text-emerald-900 font-medium"
                              : isSelected && !isCorrect
                                ? "border-red-400 bg-red-50 text-red-900"
                                : "border-[#E3EAF2] bg-white text-slate-700"
                          )}
                        >
                          <strong>{opt.id}.</strong> {opt.text}
                          {isCorrect ? " (Correct)" : ""}
                          {isSelected && !isCorrect ? " (Your Answer)" : ""}
                        </div>
                      );
                    })}
                  </div>

                  {item.explanation ? (
                    <div className="rounded-xl bg-[#EEF3FF]/60 p-3.5 text-xs leading-relaxed text-[#101A36]">
                      <strong className="text-[#2457D6]">Explanation:</strong>{" "}
                      {item.explanation}
                    </div>
                  ) : null}

                  {item.referenceLessonToken && courseToken ? (
                    <Link
                      href={`/courses/${encodeURIComponent(courseToken)}/lessons/${encodeURIComponent(item.referenceLessonToken)}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "w-fit"
                      )}
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-[#2457D6]" />
                      Revise Related Lesson
                    </Link>
                  ) : null}
                </Card>
              );
            })}
          </section>
        ) : (
          <Card className="p-6 text-center text-sm text-slate-600">
            Answer keys are hidden by the administrator for this examination.
          </Card>
        )}
      </div>
    </AppShell>
  );
}

export default function ResultDetailPage({
  params,
}: {
  params: Promise<{ resultToken: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <ResultDetailContent params={params} />
    </Suspense>
  );
}

