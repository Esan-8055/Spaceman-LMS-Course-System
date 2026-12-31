import "server-only";

import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { encryptRouteToken } from "@/lib/security/route-token";
import type { ExamPart, ExamType, QuestionType } from "@/types/lms";
import type { ExamSectionRule } from "@/lib/validations/exams";
import type {
  QuestionOutcome,
  SectionScoreBreakdown,
  TopicScoreBreakdown,
} from "@/services/scoring";

export interface QuestionOptionDTO {
  id: string;
  text: string;
}

/**
 * Staff-only DTO (includes correctOptionIds & explanation from questionKeys).
 * NEVER returned to student browsers during an active exam.
 */
export interface AdminQuestionDTO {
  id: string;
  courseId: string;
  unitId: string;
  topicTag: string;
  examPart: ExamPart;
  type: QuestionType;
  prompt: string;
  options: QuestionOptionDTO[];
  correctOptionIds: string[];
  explanation: string;
  referenceLessonId: string;
  difficulty: "easy" | "medium" | "hard";
  defaultMarks: number;
  defaultNegativeMarks: number;
  isPyq: boolean;
  pyqYear: number | null;
}

/**
 * Student-safe DTO delivered during an active CBT attempt.
 * Strictly strips correctOptionIds, explanation, and referenceLessonId.
 */
export interface StudentQuestionDTO {
  questionId: string;
  sectionKey: ExamPart;
  type: QuestionType;
  prompt: string;
  options: QuestionOptionDTO[];
  marks: number;
  negativeMarks: number;
  order: number;
}

export interface ExamDTO {
  id: string;
  token: string;
  courseId: string;
  unitId: string;
  title: string;
  description: string;
  examType: ExamType;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  useNegativeMarking: boolean;
  startAtIso: string | null;
  endAtIso: string | null;
  maxAttempts: number;
  instructions: string;
  showAnswersAfterSubmit: boolean;
  isPublished: boolean;
  sections: ExamSectionRule[];
  questionIds: string[];
  statusLabel?: "live" | "upcoming" | "ended" | "draft";
  attemptsUsed?: number;
}

export interface ExamResultSummaryDTO {
  id: string;
  token: string;
  examId: string;
  examToken: string;
  examTitle: string;
  examType: string;
  courseId: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  overLimitCount: number;
  timeTakenSeconds: number;
  submittedAtIso: string | null;
  sectionBreakdown: SectionScoreBreakdown[];
  topicBreakdown: TopicScoreBreakdown[];
}

export interface ExamResultReviewItem {
  questionId: string;
  order: number;
  sectionKey: ExamPart;
  type: QuestionType;
  prompt: string;
  options: QuestionOptionDTO[];
  unitTitle: string;
  topicTag: string;
  outcome: QuestionOutcome;
  correctOptionIds: string[];
  explanation: string;
  referenceLessonToken: string | null;
}

export function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object" && value !== null && "toDate" in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === "function") {
      try {
        return fn().toISOString();
      } catch {
        return null;
      }
    }
  }
  if (value instanceof Date) return value.toISOString();
  return null;
}

export async function listAdminQuestions(options?: {
  courseId?: string;
  unitId?: string;
}): Promise<AdminQuestionDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  let q: FirebaseFirestore.Query = db.collection("questions");
  if (options?.courseId) {
    q = q.where("courseId", "==", options.courseId);
  }
  const snap = await q.get();

  const docs = snap.docs.filter((doc) =>
    options?.unitId ? doc.data().unitId === options.unitId : true
  );

  // Fetch matching answer keys strictly on server
  const keyRefs = docs.map((d) => db.collection("questionKeys").doc(d.id));
  const keySnaps = keyRefs.length > 0 ? await db.getAll(...keyRefs) : [];
  const keyMap = new Map<string, FirebaseFirestore.DocumentData>();
  keySnaps.forEach((ks) => {
    if (ks.exists) keyMap.set(ks.id, ks.data() ?? {});
  });

  return docs.map((doc) => {
    const d = doc.data();
    const k = keyMap.get(doc.id) ?? {};
    return {
      id: doc.id,
      courseId: String(d.courseId ?? ""),
      unitId: String(d.unitId ?? ""),
      topicTag: String(d.topicTag ?? ""),
      examPart: (d.examPart as ExamPart) ?? "general",
      type: (d.type as QuestionType) ?? "single_mcq",
      prompt: String(d.prompt ?? ""),
      options: Array.isArray(d.options)
        ? d.options.map((o) => ({
            id: String(o.id ?? ""),
            text: String(o.text ?? ""),
          }))
        : [],
      correctOptionIds: Array.isArray(k.correctOptionIds)
        ? k.correctOptionIds.map((id) => String(id))
        : [],
      explanation: String(k.explanation ?? ""),
      referenceLessonId: String(k.referenceLessonId ?? ""),
      difficulty: (d.difficulty as "easy" | "medium" | "hard") ?? "medium",
      defaultMarks: Number(d.defaultMarks ?? 2),
      defaultNegativeMarks: Number(d.defaultNegativeMarks ?? 0.5),
      isPyq: d.isPyq === true,
      pyqYear: typeof d.pyqYear === "number" ? d.pyqYear : null,
    };
  });
}

export async function listExams(options?: {
  publishedOnly?: boolean;
  uid?: string;
}): Promise<ExamDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = options?.publishedOnly
    ? await db.collection("exams").where("isPublished", "==", true).get()
    : await db.collection("exams").get();

  const attemptCounts = new Map<string, number>();
  if (options?.uid) {
    const attSnap = await db
      .collection("examAttempts")
      .where("uid", "==", options.uid)
      .get();
    for (const ad of attSnap.docs) {
      const eid = String(ad.data().examId ?? "");
      if (eid) attemptCounts.set(eid, (attemptCounts.get(eid) ?? 0) + 1);
    }
  }

  const nowMs = Date.now();
  return snap.docs
    .map((doc) => {
      const d = doc.data();
      const startAtIso = toIso(d.startAt);
      const endAtIso = toIso(d.endAt);
      const startMs = startAtIso ? new Date(startAtIso).getTime() : 0;
      const endMs = endAtIso
        ? new Date(endAtIso).getTime()
        : Number.MAX_SAFE_INTEGER;
      const isPublished = d.isPublished === true;

      let statusLabel: ExamDTO["statusLabel"] = "draft";
      if (isPublished) {
        if (nowMs < startMs) statusLabel = "upcoming";
        else if (nowMs > endMs) statusLabel = "ended";
        else statusLabel = "live";
      }

      return {
        id: doc.id,
        token: encryptRouteToken({ type: "exam", id: doc.id }),
        courseId: String(d.courseId ?? ""),
        unitId: String(d.unitId ?? ""),
        title: String(d.title ?? ""),
        description: String(d.description ?? ""),
        examType: (d.examType as ExamType) ?? "unit",
        durationMinutes: Number(d.durationMinutes ?? 60),
        totalQuestions: Number(d.totalQuestions ?? 0),
        totalMarks: Number(d.totalMarks ?? 0),
        useNegativeMarking: d.useNegativeMarking !== false,
        startAtIso,
        endAtIso,
        maxAttempts: Number(d.maxAttempts ?? 1),
        instructions: String(d.instructions ?? ""),
        showAnswersAfterSubmit: d.showAnswersAfterSubmit !== false,
        isPublished,
        sections: Array.isArray(d.sections) ? (d.sections as ExamSectionRule[]) : [],
        questionIds: Array.isArray(d.questionIds)
          ? d.questionIds.map((id) => String(id))
          : [],
        statusLabel,
        attemptsUsed: options?.uid ? attemptCounts.get(doc.id) ?? 0 : undefined,
      };
    })
    .sort((a, b) => {
      const order = { live: 0, upcoming: 1, ended: 2, draft: 3 };
      const diff = (order[a.statusLabel ?? "draft"] ?? 3) - (order[b.statusLabel ?? "draft"] ?? 3);
      if (diff !== 0) return diff;
      return a.title.localeCompare(b.title);
    });
}

export async function getExamById(
  examId: string,
  options?: { uid?: string }
): Promise<ExamDTO | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const db = getAdminDb();

  const doc = await db.collection("exams").doc(examId).get();
  if (!doc.exists) return null;
  const d = doc.data()!;

  let attemptsUsed: number | undefined;
  if (options?.uid) {
    const countSnap = await db
      .collection("examAttempts")
      .where("uid", "==", options.uid)
      .where("examId", "==", examId)
      .count()
      .get();
    attemptsUsed = countSnap.data().count;
  }

  const startAtIso = toIso(d.startAt);
  const endAtIso = toIso(d.endAt);
  const nowMs = Date.now();
  const startMs = startAtIso ? new Date(startAtIso).getTime() : 0;
  const endMs = endAtIso ? new Date(endAtIso).getTime() : Number.MAX_SAFE_INTEGER;
  const isPublished = d.isPublished === true;
  let statusLabel: ExamDTO["statusLabel"] = "draft";
  if (isPublished) {
    if (nowMs < startMs) statusLabel = "upcoming";
    else if (nowMs > endMs) statusLabel = "ended";
    else statusLabel = "live";
  }

  return {
    id: doc.id,
    token: encryptRouteToken({ type: "exam", id: doc.id }),
    courseId: String(d.courseId ?? ""),
    unitId: String(d.unitId ?? ""),
    title: String(d.title ?? ""),
    description: String(d.description ?? ""),
    examType: (d.examType as ExamType) ?? "unit",
    durationMinutes: Number(d.durationMinutes ?? 60),
    totalQuestions: Number(d.totalQuestions ?? 0),
    totalMarks: Number(d.totalMarks ?? 0),
    useNegativeMarking: d.useNegativeMarking !== false,
    startAtIso,
    endAtIso,
    maxAttempts: Number(d.maxAttempts ?? 1),
    instructions: String(d.instructions ?? ""),
    showAnswersAfterSubmit: d.showAnswersAfterSubmit !== false,
    isPublished,
    sections: Array.isArray(d.sections) ? (d.sections as ExamSectionRule[]) : [],
    questionIds: Array.isArray(d.questionIds)
      ? d.questionIds.map((id) => String(id))
      : [],
    statusLabel,
    attemptsUsed,
  };
}

export async function listStudentResults(
  uid: string
): Promise<ExamResultSummaryDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = await db
    .collection("examResults")
    .where("uid", "==", uid)
    .get();

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      const examId = String(d.examId ?? "");
      return {
        id: doc.id,
        token: encryptRouteToken({ type: "result", id: doc.id }),
        examId,
        examToken: encryptRouteToken({ type: "exam", id: examId }),
        examTitle: String(d.examTitle ?? "Examination"),
        examType: String(d.examType ?? "unit"),
        courseId: String(d.courseId ?? ""),
        score: Number(d.score ?? 0),
        totalMarks: Number(d.totalMarks ?? 0),
        percentage: Number(d.percentage ?? 0),
        correctCount: Number(d.correctCount ?? 0),
        incorrectCount: Number(d.incorrectCount ?? 0),
        unansweredCount: Number(d.unansweredCount ?? 0),
        overLimitCount: Number(d.overLimitCount ?? 0),
        timeTakenSeconds: Number(d.timeTakenSeconds ?? 0),
        submittedAtIso: toIso(d.submittedAt),
        sectionBreakdown: Array.isArray(d.sectionBreakdown)
          ? (d.sectionBreakdown as SectionScoreBreakdown[])
          : [],
        topicBreakdown: Array.isArray(d.topicBreakdown)
          ? (d.topicBreakdown as TopicScoreBreakdown[])
          : [],
      };
    })
    .sort((a, b) => {
      const am = a.submittedAtIso ? new Date(a.submittedAtIso).getTime() : 0;
      const bm = b.submittedAtIso ? new Date(b.submittedAtIso).getTime() : 0;
      return bm - am;
    });
}

export async function getExamResultDetail(params: {
  resultId: string;
  viewerUid: string;
  isStaff: boolean;
}): Promise<{
  summary: ExamResultSummaryDTO;
  showAnswers: boolean;
  reviewItems: ExamResultReviewItem[];
  courseToken: string | null;
} | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const db = getAdminDb();

  const resDoc = await db.collection("examResults").doc(params.resultId).get();
  if (!resDoc.exists) return null;
  const d = resDoc.data()!;

  if (!params.isStaff && d.uid !== params.viewerUid) {
    return null;
  }

  const examId = String(d.examId ?? "");
  const courseId = String(d.courseId ?? "");
  const examDoc = await db.collection("exams").doc(examId).get();
  const showAnswers = examDoc.exists
    ? examDoc.data()?.showAnswersAfterSubmit !== false || params.isStaff
    : params.isStaff;

  const summary: ExamResultSummaryDTO = {
    id: resDoc.id,
    token: encryptRouteToken({ type: "result", id: resDoc.id }),
    examId,
    examToken: encryptRouteToken({ type: "exam", id: examId }),
    examTitle: String(d.examTitle ?? "Examination"),
    examType: String(d.examType ?? "unit"),
    courseId,
    score: Number(d.score ?? 0),
    totalMarks: Number(d.totalMarks ?? 0),
    percentage: Number(d.percentage ?? 0),
    correctCount: Number(d.correctCount ?? 0),
    incorrectCount: Number(d.incorrectCount ?? 0),
    unansweredCount: Number(d.unansweredCount ?? 0),
    overLimitCount: Number(d.overLimitCount ?? 0),
    timeTakenSeconds: Number(d.timeTakenSeconds ?? 0),
    submittedAtIso: toIso(d.submittedAt),
    sectionBreakdown: Array.isArray(d.sectionBreakdown)
      ? (d.sectionBreakdown as SectionScoreBreakdown[])
      : [],
    topicBreakdown: Array.isArray(d.topicBreakdown)
      ? (d.topicBreakdown as TopicScoreBreakdown[])
      : [],
  };

  const reviewItems: ExamResultReviewItem[] = [];
  if (showAnswers) {
    const outcomes = (d.questionOutcomes ?? {}) as Record<string, QuestionOutcome>;
    const itemsSnap = await db
      .collection("exams")
      .doc(examId)
      .collection("items")
      .orderBy("order", "asc")
      .get();

    const qIds = itemsSnap.docs.map((doc) => doc.id);
    if (qIds.length > 0) {
      const qRefs = qIds.map((id) => db.collection("questions").doc(id));
      const kRefs = qIds.map((id) => db.collection("questionKeys").doc(id));
      const [qSnaps, kSnaps, unitsSnap] = await Promise.all([
        db.getAll(...qRefs),
        db.getAll(...kRefs),
        courseId
          ? db.collection("units").where("courseId", "==", courseId).get()
          : Promise.resolve(null),
      ]);

      const unitTitles = new Map<string, string>();
      unitsSnap?.docs.forEach((u) => {
        unitTitles.set(u.id, String(u.data().title ?? "General"));
      });

      const qMap = new Map<string, FirebaseFirestore.DocumentData>();
      qSnaps.forEach((s) => s.exists && qMap.set(s.id, s.data() ?? {}));
      const kMap = new Map<string, FirebaseFirestore.DocumentData>();
      kSnaps.forEach((s) => s.exists && kMap.set(s.id, s.data() ?? {}));

      for (const itemDoc of itemsSnap.docs) {
        const qData = qMap.get(itemDoc.id);
        if (!qData) continue;
        const kData = kMap.get(itemDoc.id) ?? {};
        const itemData = itemDoc.data();
        const refLessonId = String(kData.referenceLessonId ?? "");
        const unitId = String(qData.unitId ?? "");

        reviewItems.push({
          questionId: itemDoc.id,
          order: Number(itemData.order ?? reviewItems.length + 1),
          sectionKey: (itemData.sectionKey as ExamPart) ?? "general",
          type: (qData.type as QuestionType) ?? "single_mcq",
          prompt: String(qData.prompt ?? ""),
          options: Array.isArray(qData.options)
            ? qData.options.map((o) => ({
                id: String(o.id ?? ""),
                text: String(o.text ?? ""),
              }))
            : [],
          unitTitle: unitTitles.get(unitId) ?? "General",
          topicTag: String(qData.topicTag ?? "General"),
          outcome: outcomes[itemDoc.id] ?? {
            questionId: itemDoc.id,
            status: "unanswered",
            awardedMarks: 0,
            selectedOptionIds: [],
            timeSpentSeconds: 0,
          },
          correctOptionIds: Array.isArray(kData.correctOptionIds)
            ? kData.correctOptionIds.map((id) => String(id))
            : [],
          explanation: String(kData.explanation ?? ""),
          referenceLessonToken: refLessonId && courseId
            ? encryptRouteToken({
                type: "lesson",
                id: refLessonId,
                courseId,
                unitId,
              })
            : null,
        });
      }
    }
  }

  return {
    summary,
    showAnswers,
    reviewItems,
    courseToken: courseId
      ? encryptRouteToken({ type: "course", id: courseId })
      : null,
  };
}

