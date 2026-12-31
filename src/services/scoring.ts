import type { ExamPart, QuestionType } from "@/types/lms";
import type { ExamSectionRule } from "@/lib/validations/exams";

export interface ScoringQuestionItem {
  questionId: string;
  sectionKey: ExamPart;
  type: QuestionType;
  unitId: string;
  unitTitle: string;
  topicTag: string;
  marks: number;
  negativeMarks: number;
  correctOptionIds: string[];
}

export interface StudentAnswerState {
  selectedOptionIds: string[];
  markedForReview: boolean;
  visited: boolean;
  timeSpentSeconds: number;
  answeredAtMs?: number;
}

export interface SectionScoreBreakdown {
  sectionKey: ExamPart;
  label: string;
  totalQuestions: number;
  attempted: number;
  countedAttempts: number;
  ignoredOverLimit: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  score: number;
  maxScore: number;
}

export interface TopicScoreBreakdown {
  key: string;
  unitId: string;
  unitTitle: string;
  topicTag: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracyPercent: number;
}

export interface QuestionOutcome {
  questionId: string;
  status: "correct" | "incorrect" | "unanswered" | "over_limit";
  awardedMarks: number;
  selectedOptionIds: string[];
  timeSpentSeconds: number;
}

export interface ExamScoreSummary {
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  overLimitCount: number;
  sectionBreakdown: SectionScoreBreakdown[];
  topicBreakdown: TopicScoreBreakdown[];
  questionOutcomes: Record<string, QuestionOutcome>;
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

function setsEqual(a: string[], b: string[]): boolean {
  const sa = new Set(a);
  const sb = new Set(b);
  if (sa.size !== sb.size) return false;
  for (const val of sa) {
    if (!sb.has(val)) return false;
  }
  return true;
}

/**
 * Pure server-side exam scoring engine.
 * - Single MCQ and exact-set Multiple MCQ evaluation
 * - Optional negative marking
 * - Optional NTA CSIR-NET per-section attempt caps (first N attempted answers sequentially counted)
 * - Section-wise & unit/topic-wise accuracy breakdowns
 */
export function scoreExamAttempt(params: {
  items: ScoringQuestionItem[];
  answers: Record<string, StudentAnswerState | undefined>;
  useNegativeMarking: boolean;
  sections?: ExamSectionRule[];
}): ExamScoreSummary {
  const { items, answers, useNegativeMarking, sections = [] } = params;
  const sectionRuleMap = new Map<ExamPart, ExamSectionRule>();
  for (const rule of sections) {
    sectionRuleMap.set(rule.key, rule);
  }

  const sectionAccum = new Map<ExamPart, SectionScoreBreakdown>();
  const topicAccum = new Map<string, TopicScoreBreakdown>();
  const questionOutcomes: Record<string, QuestionOutcome> = {};

  let totalScore = 0;
  let totalMaxMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let overLimitCount = 0;

  // Track total max marks respecting optional section caps
  const sectionGroups = new Map<ExamPart, ScoringQuestionItem[]>();
  for (const item of items) {
    const arr = sectionGroups.get(item.sectionKey) ?? [];
    arr.push(item);
    sectionGroups.set(item.sectionKey, arr);
  }

  for (const [secKey, groupItems] of sectionGroups.entries()) {
    const rule = sectionRuleMap.get(secKey);
    const label =
      rule?.label ??
      (secKey === "general" ? "General Section" : `Part ${secKey}`);
    const cap =
      rule?.maxAttemptCount && rule.maxAttemptCount > 0
        ? rule.maxAttemptCount
        : null;

    const unitMax = rule?.marksPerQuestion ?? groupItems[0]?.marks ?? 2;
    const sectionMax = cap
      ? roundScore(Math.min(cap, groupItems.length) * unitMax)
      : roundScore(groupItems.reduce((sum, q) => sum + q.marks, 0));

    totalMaxMarks += sectionMax;

    const breakdown: SectionScoreBreakdown = {
      sectionKey: secKey,
      label,
      totalQuestions: groupItems.length,
      attempted: 0,
      countedAttempts: 0,
      ignoredOverLimit: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
      score: 0,
      maxScore: sectionMax,
    };

    for (const item of groupItems) {
      const ans = answers[item.questionId];
      const selected = Array.isArray(ans?.selectedOptionIds)
        ? Array.from(new Set(ans.selectedOptionIds))
        : [];
      const timeSpent = Math.max(0, Number(ans?.timeSpentSeconds ?? 0));
      const isAttempted = selected.length > 0;

      const topicKey = `${item.unitId || "general"}::${item.topicTag || "General"}`;
      const topic = topicAccum.get(topicKey) ?? {
        key: topicKey,
        unitId: item.unitId || "general",
        unitTitle: item.unitTitle || "General",
        topicTag: item.topicTag || "General",
        total: 0,
        correct: 0,
        incorrect: 0,
        unanswered: 0,
        accuracyPercent: 0,
      };
      topic.total += 1;

      if (!isAttempted) {
        breakdown.unanswered += 1;
        unansweredCount += 1;
        topic.unanswered += 1;
        questionOutcomes[item.questionId] = {
          questionId: item.questionId,
          status: "unanswered",
          awardedMarks: 0,
          selectedOptionIds: [],
          timeSpentSeconds: timeSpent,
        };
        topicAccum.set(topicKey, topic);
        continue;
      }

      breakdown.attempted += 1;

      // Enforce per-section attempt limit (e.g., CSIR-NET Part A max 15 of 20)
      if (cap !== null && breakdown.countedAttempts >= cap) {
        breakdown.ignoredOverLimit += 1;
        overLimitCount += 1;
        questionOutcomes[item.questionId] = {
          questionId: item.questionId,
          status: "over_limit",
          awardedMarks: 0,
          selectedOptionIds: selected,
          timeSpentSeconds: timeSpent,
        };
        topicAccum.set(topicKey, topic);
        continue;
      }

      breakdown.countedAttempts += 1;
      const isCorrect = setsEqual(selected, item.correctOptionIds);

      if (isCorrect) {
        breakdown.correct += 1;
        breakdown.score = roundScore(breakdown.score + item.marks);
        totalScore = roundScore(totalScore + item.marks);
        correctCount += 1;
        topic.correct += 1;
        questionOutcomes[item.questionId] = {
          questionId: item.questionId,
          status: "correct",
          awardedMarks: item.marks,
          selectedOptionIds: selected,
          timeSpentSeconds: timeSpent,
        };
      } else {
        const penalty = useNegativeMarking ? item.negativeMarks : 0;
        breakdown.incorrect += 1;
        breakdown.score = roundScore(breakdown.score - penalty);
        totalScore = roundScore(totalScore - penalty);
        incorrectCount += 1;
        topic.incorrect += 1;
        questionOutcomes[item.questionId] = {
          questionId: item.questionId,
          status: "incorrect",
          awardedMarks: penalty > 0 ? -penalty : 0,
          selectedOptionIds: selected,
          timeSpentSeconds: timeSpent,
        };
      }

      topicAccum.set(topicKey, topic);
    }

    sectionAccum.set(secKey, breakdown);
  }

  const topicBreakdown = Array.from(topicAccum.values())
    .map((t) => {
      const denom = t.correct + t.incorrect;
      return {
        ...t,
        accuracyPercent: denom > 0 ? Math.round((t.correct / denom) * 100) : 0,
      };
    })
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  const percentage =
    totalMaxMarks > 0
      ? Math.max(0, roundScore((totalScore / totalMaxMarks) * 100))
      : 0;

  return {
    score: roundScore(totalScore),
    totalMarks: roundScore(totalMaxMarks),
    percentage,
    correctCount,
    incorrectCount,
    unansweredCount,
    overLimitCount,
    sectionBreakdown: Array.from(sectionAccum.values()),
    topicBreakdown,
    questionOutcomes,
  };
}

