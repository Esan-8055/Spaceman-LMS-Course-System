import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { decryptRouteToken, encryptRouteToken } from "@/lib/security/route-token";
import { toIso, type StudentQuestionDTO } from "@/services/exams";
import type { StudentAnswerState } from "@/services/scoring";
import type { ExamPart, QuestionType } from "@/types/lms";
import { CbtExamClient } from "@/components/exams/cbt-exam-client";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

async function ExamAttemptContent({
  params,
}: {
  params: Promise<{ attemptToken: string }>;
}) {
  const { attemptToken } = await params;
  const user = await requirePageUser();
  const payload = decryptRouteToken<{ type: string; id: string; examId: string }>(
    attemptToken
  );

  if (!payload || payload.type !== "attempt" || !payload.id) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FBFD] clay-canvas p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-amber-600" />
          <h1 className="text-lg font-bold text-[#0F172A]">Invalid Attempt Link</h1>
          <Link href="/exams" className={cn(buttonVariants(), "mt-5")}>
            Back to Examinations
          </Link>
        </Card>
      </div>
    );
  }

  const db = getAdminDb();
  const attemptDoc = await db.collection("examAttempts").doc(payload.id).get();
  if (!attemptDoc.exists) {
    redirect("/exams");
  }
  const attempt = attemptDoc.data()!;
  if (attempt.uid !== user.uid) {
    redirect("/unauthorized");
  }

  if (attempt.status !== "in_progress" && typeof attempt.resultId === "string") {
    const resToken = encryptRouteToken({ type: "result", id: attempt.resultId });
    redirect(`/results/${encodeURIComponent(resToken)}`);
  }

  const examId = String(attempt.examId ?? payload.examId);
  const [examDoc, itemsSnap] = await Promise.all([
    db.collection("exams").doc(examId).get(),
    db.collection("exams").doc(examId).collection("items").orderBy("order", "asc").get(),
  ]);

  if (!examDoc.exists) {
    redirect("/exams");
  }

  // Strictly fetch ONLY `questions` collection — NEVER `questionKeys`!
  const qIds = itemsSnap.docs.map((d) => d.id);
  const qRefs = qIds.map((id) => db.collection("questions").doc(id));
  const qSnaps = qRefs.length > 0 ? await db.getAll(...qRefs) : [];
  const qMap = new Map<string, FirebaseFirestore.DocumentData>();
  qSnaps.forEach((s) => s.exists && qMap.set(s.id, s.data() ?? {}));

  const studentQuestions: StudentQuestionDTO[] = [];
  for (const itemDoc of itemsSnap.docs) {
    const q = qMap.get(itemDoc.id);
    if (!q) continue;
    const item = itemDoc.data();
    studentQuestions.push({
      questionId: itemDoc.id,
      sectionKey: (item.sectionKey as ExamPart) ?? "general",
      type: (q.type as QuestionType) ?? "single_mcq",
      prompt: String(q.prompt ?? ""),
      options: Array.isArray(q.options)
        ? q.options.map((o) => ({
            id: String(o.id ?? ""),
            text: String(o.text ?? ""),
          }))
        : [],
      marks: Number(item.marks ?? q.defaultMarks ?? 2),
      negativeMarks: Number(item.negativeMarks ?? q.defaultNegativeMarks ?? 0.5),
      order: Number(item.order ?? studentQuestions.length + 1),
    });
  }

  const expIso = toIso(attempt.expiresAt);
  const startIso = toIso(attempt.startedAt);
  const durationMs = Math.max(1, Number(examDoc.data()?.durationMinutes ?? 60)) * 60_000;
  const expiresAtMs = expIso
    ? new Date(expIso).getTime()
    : startIso
      ? new Date(startIso).getTime() + durationMs
      : 0;

  return (
    <CbtExamClient
      attemptToken={attemptToken}
      examTitle={String(examDoc.data()?.title ?? "Examination")}
      expiresAtMs={expiresAtMs}
      questions={studentQuestions}
      initialAnswers={(attempt.answers ?? {}) as Record<string, StudentAnswerState>}
    />
  );
}

export default function ExamAttemptPage({
  params,
}: {
  params: Promise<{ attemptToken: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <ExamAttemptContent params={params} />
    </Suspense>
  );
}

