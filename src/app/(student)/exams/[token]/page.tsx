import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert, ShieldCheck } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { decryptRouteToken } from "@/lib/security/route-token";
import { getExamById } from "@/services/exams";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { StartExamButton } from "@/components/exams/start-exam-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

async function ExamInstructionsContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const user = await requirePageUser();
  const isStaff = user.role === "super_admin" || user.role === "faculty";

  const payload = decryptRouteToken<{ type: string; id: string }>(token);
  if (!payload || payload.type !== "exam" || !payload.id) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Exam Unavailable"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-amber-600" />}
          title="Invalid or expired encrypted exam link"
          description="Please open this examination from your Examinations page."
          action={
            <Link href="/exams" className={cn(buttonVariants())}>
              Back to Examinations
            </Link>
          }
        />
      </AppShell>
    );
  }

  const exam = await getExamById(payload.id, { uid: user.uid });
  if (!exam || (!isStaff && !exam.isPublished)) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Exam Not Found"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6" />}
          title="Examination not found or unpublished"
          description="This examination may have been removed or is not yet open."
          action={
            <Link href="/exams" className={cn(buttonVariants())}>
              Back to Examinations
            </Link>
          }
        />
      </AppShell>
    );
  }

  const attemptsUsed = exam.attemptsUsed ?? 0;
  const blocked =
    !isStaff &&
    (attemptsUsed >= exam.maxAttempts ||
      exam.statusLabel === "upcoming" ||
      exam.statusLabel === "ended" ||
      exam.totalQuestions === 0);

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title={exam.title}
      subtitle="Examination Instructions & Eligibility"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <div className="space-y-6 max-w-4xl">
        <Link
          href="/exams"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#101A36]"
        >
          <ArrowLeft className="h-4 w-4" />
          All Examinations
        </Link>

        <Card className="overflow-hidden">
          <div className="clay-navy p-6 text-white">
            <div className="flex flex-wrap gap-2">
              <Badge className="bg-white/15 text-white border-white/20">
                {exam.examType.toUpperCase()}
              </Badge>
              <Badge
                variant={
                  exam.statusLabel === "live"
                    ? "success"
                    : exam.statusLabel === "upcoming"
                      ? "default"
                      : "neutral"
                }
              >
                {exam.statusLabel?.toUpperCase()}
              </Badge>
            </div>
            <h2 className="mt-3 text-2xl font-bold">{exam.title}</h2>
            {exam.description ? (
              <p className="mt-2 text-sm text-slate-300">{exam.description}</p>
            ) : null}
          </div>

          <CardContent className="space-y-6 p-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="clay-well rounded-2xl p-3.5">
                <p className="text-xs text-slate-500">Duration</p>
                <p className="mt-1 text-lg font-bold text-[#101A36]">
                  {exam.durationMinutes} min
                </p>
              </div>
              <div className="clay-well rounded-2xl p-3.5">
                <p className="text-xs text-slate-500">Questions</p>
                <p className="mt-1 text-lg font-bold text-[#101A36]">
                  {exam.totalQuestions}
                </p>
              </div>
              <div className="clay-well rounded-2xl p-3.5">
                <p className="text-xs text-slate-500">Total Marks</p>
                <p className="mt-1 text-lg font-bold text-[#101A36]">
                  {exam.totalMarks}
                </p>
              </div>
              <div className="clay-well rounded-2xl p-3.5">
                <p className="text-xs text-slate-500">Attempts</p>
                <p className="mt-1 text-lg font-bold text-[#101A36]">
                  {attemptsUsed} / {exam.maxAttempts}
                </p>
              </div>
            </div>

            {exam.sections.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#101A36]">
                  Section Rules
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {exam.sections.map((sec) => (
                    <div
                      key={sec.key}
                      className="clay-tile rounded-2xl p-3 text-xs"
                    >
                      <p className="font-semibold text-[#2457D6]">{sec.label}</p>
                      <p className="mt-1 text-slate-600">
                        Max counted: {sec.maxAttemptCount ?? "All"} · +
                        {sec.marksPerQuestion} / -
                        {exam.useNegativeMarking ? sec.negativeMarksPerQuestion : 0}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#101A36]">
                Instructions
              </h3>
              <p className="clay-well rounded-2xl p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {exam.instructions ||
                  "Select your answer and click Save & Next. You can flag questions for review at any time. The exam submits automatically when the server countdown timer ends."}
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Answer keys are strictly isolated on the server and are never
                sent to your browser during the examination. Final marks are
                calculated server-side upon submission.
              </span>
            </div>

            <CardHeader className="p-0 pt-2">
              <CardTitle className="sr-only">Start Exam Action</CardTitle>
              <div className="flex flex-wrap items-center gap-3">
                <StartExamButton
                  examToken={token}
                  disabled={blocked}
                  label={
                    exam.totalQuestions === 0
                      ? "No Questions Added Yet"
                      : attemptsUsed >= exam.maxAttempts && !isStaff
                        ? "Maximum Attempts Reached"
                        : exam.statusLabel === "upcoming"
                          ? "Exam Not Started Yet"
                          : exam.statusLabel === "ended" && !isStaff
                            ? "Exam Window Closed"
                            : "Start / Resume Examination"
                  }
                />
              </div>
            </CardHeader>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

export default function ExamInstructionsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <ExamInstructionsContent params={params} />
    </Suspense>
  );
}

