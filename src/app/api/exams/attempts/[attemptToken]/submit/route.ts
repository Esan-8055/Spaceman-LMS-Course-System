import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { decryptRouteToken, encryptRouteToken } from "@/lib/security/route-token";
import {
  scoreExamAttempt,
  type ScoringQuestionItem,
  type StudentAnswerState,
} from "@/services/scoring";
import { toIso } from "@/services/exams";
import { awardXpIdempotent } from "@/services/gamification";
import type { ExamPart, QuestionType } from "@/types/lms";
import type { ExamSectionRule } from "@/lib/validations/exams";

/**
 * Authoritative, transactional, idempotent server-side exam submission & scoring.
 * - Reads answer keys strictly from server-only `questionKeys` collection.
 * - Prevents duplicate submissions safely.
 * - Locks attempt permanently once submitted.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ attemptToken: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const { attemptToken } = await context.params;
    const payload = decryptRouteToken<{ type: string; id: string; examId: string }>(
      attemptToken
    );
    if (!payload || payload.type !== "attempt" || !payload.id) {
      return NextResponse.json({ error: "Invalid attempt token." }, { status: 400 });
    }

    let autoSubmitted = false;
    try {
      const body = (await request.json()) as { autoSubmitted?: unknown };
      autoSubmitted = body.autoSubmitted === true;
    } catch {
      // Optional JSON body
    }

    const db = getAdminDb();
    const attemptRef = db.collection("examAttempts").doc(payload.id);

    // First check existing state & fetch exam/items/questions/keys
    const preAttemptDoc = await attemptRef.get();
    if (!preAttemptDoc.exists) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }
    const preAttempt = preAttemptDoc.data()!;
    if (preAttempt.uid !== user.uid) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (preAttempt.status !== "in_progress" && typeof preAttempt.resultId === "string") {
      return NextResponse.json({
        ok: true,
        alreadySubmitted: true,
        resultToken: encryptRouteToken({ type: "result", id: preAttempt.resultId }),
      });
    }

    const examId = String(preAttempt.examId ?? payload.examId);
    const courseId = String(preAttempt.courseId ?? "");
    const examDoc = await db.collection("exams").doc(examId).get();
    if (!examDoc.exists) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }
    const exam = examDoc.data()!;

    const [itemsSnap, unitsSnap] = await Promise.all([
      db.collection("exams").doc(examId).collection("items").orderBy("order", "asc").get(),
      courseId
        ? db.collection("units").where("courseId", "==", courseId).get()
        : Promise.resolve(null),
    ]);

    const unitTitleMap = new Map<string, string>();
    unitsSnap?.docs.forEach((u) => {
      unitTitleMap.set(u.id, String(u.data().title ?? "General"));
    });

    const qIds = itemsSnap.docs.map((d) => d.id);
    const qRefs = qIds.map((id) => db.collection("questions").doc(id));
    const kRefs = qIds.map((id) => db.collection("questionKeys").doc(id));

    const [qSnaps, kSnaps] =
      qIds.length > 0
        ? await Promise.all([db.getAll(...qRefs), db.getAll(...kRefs)])
        : [[], []];

    const qMap = new Map<string, FirebaseFirestore.DocumentData>();
    qSnaps.forEach((s) => s.exists && qMap.set(s.id, s.data() ?? {}));
    const kMap = new Map<string, FirebaseFirestore.DocumentData>();
    kSnaps.forEach((s) => s.exists && kMap.set(s.id, s.data() ?? {}));

    const scoringItems: ScoringQuestionItem[] = [];
    for (const itemDoc of itemsSnap.docs) {
      const qData = qMap.get(itemDoc.id);
      const kData = kMap.get(itemDoc.id);
      if (!qData || !kData) continue;
      const itemData = itemDoc.data();
      const unitId = String(qData.unitId ?? "");

      scoringItems.push({
        questionId: itemDoc.id,
        sectionKey: (itemData.sectionKey as ExamPart) ?? "general",
        type: (qData.type as QuestionType) ?? "single_mcq",
        unitId,
        unitTitle: unitTitleMap.get(unitId) ?? "General",
        topicTag: String(qData.topicTag ?? "General"),
        marks: Number(itemData.marks ?? qData.defaultMarks ?? 2),
        negativeMarks: Number(
          itemData.negativeMarks ?? qData.defaultNegativeMarks ?? 0.5
        ),
        correctOptionIds: Array.isArray(kData.correctOptionIds)
          ? kData.correctOptionIds.map((id) => String(id))
          : [],
      });
    }

    const resultRef = db.collection("examResults").doc();

    // Atomic transaction guarantees no duplicate submission or editing after submit
    const txOutcome = await db.runTransaction(async (tx) => {
      const freshAttempt = await tx.get(attemptRef);
      if (!freshAttempt.exists) {
        throw new Error("ATTEMPT_MISSING");
      }
      const att = freshAttempt.data()!;
      if (att.status !== "in_progress") {
        return {
          alreadySubmitted: true,
          resultId: String(att.resultId ?? ""),
        };
      }

      const answers = (att.answers ?? {}) as Record<string, StudentAnswerState>;
      const scoreSummary = scoreExamAttempt({
        items: scoringItems,
        answers,
        useNegativeMarking: exam.useNegativeMarking !== false,
        sections: Array.isArray(exam.sections)
          ? (exam.sections as ExamSectionRule[])
          : [],
      });

      const startedIso = toIso(att.startedAt);
      const nowMs = Date.now();
      const startedMs = startedIso ? new Date(startedIso).getTime() : nowMs;
      const timeTakenSeconds = Math.max(
        1,
        Math.round((nowMs - startedMs) / 1000)
      );

      tx.update(attemptRef, {
        status: autoSubmitted ? "auto_submitted" : "submitted",
        submittedAt: new Date(nowMs),
        resultId: resultRef.id,
        updatedAt: FieldValue.serverTimestamp(),
      });

      tx.set(resultRef, {
        attemptId: attemptRef.id,
        examId,
        examTitle: String(exam.title ?? "Examination"),
        examType: String(exam.examType ?? "unit"),
        courseId,
        uid: user.uid,
        score: scoreSummary.score,
        totalMarks: scoreSummary.totalMarks,
        percentage: scoreSummary.percentage,
        correctCount: scoreSummary.correctCount,
        incorrectCount: scoreSummary.incorrectCount,
        unansweredCount: scoreSummary.unansweredCount,
        overLimitCount: scoreSummary.overLimitCount,
        timeTakenSeconds,
        sectionBreakdown: scoreSummary.sectionBreakdown,
        topicBreakdown: scoreSummary.topicBreakdown,
        questionOutcomes: scoreSummary.questionOutcomes,
        submittedAt: new Date(nowMs),
        createdAt: FieldValue.serverTimestamp(),
      });

      return {
        alreadySubmitted: false,
        resultId: resultRef.id,
        percentage: scoreSummary.percentage,
      };
    });

    if (!txOutcome.alreadySubmitted) {
      const bonus = Math.round(((txOutcome.percentage ?? 0) / 100) * 25);
      await awardXpIdempotent({
        uid: user.uid,
        eventKey: `exam_${examId}`,
        sourceType: "exam",
        sourceId: examId,
        points: 25 + bonus,
        incrementTestsCompleted: true,
      }).catch((e) => console.error("[awardXp exam]", e));
    }

    return NextResponse.json({
      ok: true,
      alreadySubmitted: txOutcome.alreadySubmitted,
      resultToken: encryptRouteToken({ type: "result", id: txOutcome.resultId }),
    });
  } catch (err) {
    console.error("[api/exams/attempts/submit POST]", err);
    return NextResponse.json(
      { error: "Unable to submit examination." },
      { status: 500 }
    );
  }
}

