import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, Clock, Layers } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listExams } from "@/services/exams";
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
  CardTitle,
} from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function formatType(type: string): string {
  switch (type) {
    case "daily":
      return "Daily Practice";
    case "weekly":
      return "Weekly Test";
    case "unit":
      return "Unit-Wise Test";
    case "monthly":
      return "Monthly Exam";
    case "pyq":
      return "PYQ Practice";
    case "mock":
      return "Full-Length Mock";
    default:
      return type;
  }
}

async function StudentExamsContent() {
  const user = await requirePageUser();
  const isStaff = user.role === "super_admin" || user.role === "faculty";
  const exams = await listExams({ publishedOnly: !isStaff, uid: user.uid });

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Examinations"
      subtitle="Practice tests, unit quizzes, PYQs, and full-length mock exams"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      {exams.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="No examinations available yet"
          description="Published practice tests, weekly exams, and full-length mocks will appear here once scheduled by your academy."
          action={
            isStaff ? (
              <Link href="/admin/exams" className={cn(buttonVariants())}>
                Open Exam Builder
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {exams.map((exam) => {
            const used = exam.attemptsUsed ?? 0;
            const exhausted = !isStaff && used >= exam.maxAttempts;
            return (
              <Card key={exam.token} className="flex flex-col">
                <CardHeader className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        exam.statusLabel === "live"
                          ? "success"
                          : exam.statusLabel === "upcoming"
                            ? "default"
                            : "neutral"
                      }
                    >
                      {exam.statusLabel === "live"
                        ? "Live Now"
                        : exam.statusLabel === "upcoming"
                          ? "Upcoming"
                          : exam.statusLabel === "ended"
                            ? "Ended"
                            : "Draft"}
                    </Badge>
                    <Badge variant="neutral">{formatType(exam.examType)}</Badge>
                  </div>
                  <CardTitle>{exam.title}</CardTitle>
                  {exam.description ? (
                    <CardDescription className="line-clamp-2">
                      {exam.description}
                    </CardDescription>
                  ) : null}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-[#2457D6]" />
                      {exam.totalQuestions} Q · {exam.totalMarks} marks
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#2457D6]" />
                      {exam.durationMinutes} min
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Attempts: {used} / {exam.maxAttempts}
                  </p>
                </CardHeader>
                <CardContent>
                  <Link
                    href={`/exams/${encodeURIComponent(exam.token)}`}
                    className={cn(
                      buttonVariants({
                        variant: exhausted || exam.statusLabel === "ended" ? "outline" : "default",
                      }),
                      "w-full justify-between"
                    )}
                  >
                    {exhausted
                      ? "View Details"
                      : exam.statusLabel === "upcoming"
                        ? "View Instructions"
                        : "Open Exam"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

export default function StudentExamsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <StudentExamsContent />
    </Suspense>
  );
}

