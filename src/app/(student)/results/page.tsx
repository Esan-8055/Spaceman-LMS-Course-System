import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listStudentResults } from "@/services/exams";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { AnalyticsCharts } from "@/components/exams/analytics-charts";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn, formatDuration } from "@/lib/utils";

async function ResultsAnalyticsContent() {
  const user = await requirePageUser();
  const results = await listStudentResults(user.uid);

  const totalTests = results.length;
  const averagePct =
    totalTests > 0
      ? Math.round(
          (results.reduce((sum, r) => sum + r.percentage, 0) / totalTests) * 10
        ) / 10
      : 0;
  const highestPct =
    totalTests > 0 ? Math.max(...results.map((r) => r.percentage)) : 0;

  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  const unitAgg = new Map<string, { title: string; correct: number; incorrect: number }>();

  for (const r of results) {
    correct += r.correctCount;
    incorrect += r.incorrectCount;
    unanswered += r.unansweredCount;
    for (const t of r.topicBreakdown) {
      const key = t.unitTitle || "General";
      const cur = unitAgg.get(key) ?? { title: key, correct: 0, incorrect: 0 };
      cur.correct += t.correct;
      cur.incorrect += t.incorrect;
      unitAgg.set(key, cur);
    }
  }

  const unitAccuracy = Array.from(unitAgg.values())
    .map((u) => {
      const denom = u.correct + u.incorrect;
      return {
        unit: u.title.length > 18 ? `${u.title.slice(0, 18)}…` : u.title,
        fullTitle: u.title,
        accuracy: denom > 0 ? Math.round((u.correct / denom) * 100) : 0,
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy);

  const weakTopics = unitAccuracy.filter((u) => u.accuracy < 60).slice(0, 4);

  const trend = [...results]
    .reverse()
    .slice(-10)
    .map((r, idx) => ({
      label: `#${idx + 1}`,
      percentage: r.percentage,
    }));

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Results & Performance Analytics"
      subtitle="Real examination history, unit accuracy, and weak topics"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      {results.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No examination results yet"
          description="Complete your first examination to unlock score trends, unit-wise accuracy charts, weak-topic insights, and detailed answer reviews."
          action={
            <Link href="/exams" className={cn(buttonVariants())}>
              Browse Examinations
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Tests Attempted</span>
                <ClipboardList className="h-4 w-4 text-[#2457D6]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#101A36]">{totalTests}</p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Average Score</span>
                <BarChart3 className="h-4 w-4 text-[#2457D6]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#101A36]">{averagePct}%</p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Highest Score</span>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#101A36]">{highestPct}%</p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Correct</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#101A36]">{correct}</p>
            </Card>
          </div>

          <AnalyticsCharts
            trend={trend}
            unitAccuracy={unitAccuracy.map((u) => ({
              unit: u.unit,
              accuracy: u.accuracy,
            }))}
            outcomes={{ correct, incorrect, unanswered }}
          />

          {weakTopics.length > 0 ? (
            <Card className="border-amber-200 bg-amber-50/50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Focus Areas (Below 60% Accuracy)
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {weakTopics.map((w) => (
                  <Badge key={w.fullTitle} variant="warning">
                    {w.fullTitle}: {w.accuracy}%
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Examination History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {results.map((r) => (
                <div
                  key={r.token}
                  className="clay-tile flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral">{r.examType.toUpperCase()}</Badge>
                      <span className="text-xs text-slate-500">
                        {formatDuration(r.timeTakenSeconds)}
                      </span>
                    </div>
                    <p className="mt-1 font-semibold text-[#101A36]">
                      {r.examTitle}
                    </p>
                    <p className="text-xs text-slate-500">
                      Correct: {r.correctCount} · Incorrect: {r.incorrectCount} ·
                      Unanswered: {r.unansweredCount}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-base font-bold text-[#101A36]">
                        {r.score} / {r.totalMarks}
                      </p>
                      <p className="text-xs font-semibold text-[#2457D6]">
                        {r.percentage}%
                      </p>
                    </div>
                    <Link
                      href={`/results/${encodeURIComponent(r.token)}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                    >
                      Review
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <ResultsAnalyticsContent />
    </Suspense>
  );
}

