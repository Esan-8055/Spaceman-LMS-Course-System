import { z } from "zod";

export const EXAM_TYPES = [
  "daily",
  "weekly",
  "unit",
  "monthly",
  "pyq",
  "mock",
] as const;

export const EXAM_PARTS = ["general", "A", "B", "C"] as const;

export const QUESTION_TYPES = ["single_mcq", "multiple_mcq"] as const;

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;

export const questionOptionSchema = z.object({
  id: z.string().trim().min(1).max(20),
  text: z.string().trim().min(1, "Option text cannot be empty.").max(1000),
});

export const questionSchema = z
  .object({
    courseId: z.string().trim().min(1, "Course is required."),
    unitId: z.string().trim().optional().or(z.literal("")),
    topicTag: z.string().trim().max(80).optional().or(z.literal("")),
    examPart: z.enum(EXAM_PARTS).default("general"),
    type: z.enum(QUESTION_TYPES).default("single_mcq"),
    prompt: z.string().trim().min(5, "Question prompt is required.").max(4000),
    options: z
      .array(questionOptionSchema)
      .min(2, "Provide at least 2 options.")
      .max(6, "Maximum 6 options supported."),
    correctOptionIds: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least one correct option."),
    explanation: z.string().trim().max(4000).optional().or(z.literal("")),
    referenceLessonId: z.string().trim().optional().or(z.literal("")),
    difficulty: z.enum(DIFFICULTIES).default("medium"),
    defaultMarks: z.number().min(0.5).max(20).default(2),
    defaultNegativeMarks: z.number().min(0).max(10).default(0.5),
    isPyq: z.boolean().default(false),
    pyqYear: z.number().int().min(1990).max(2100).nullable().optional(),
  })
  .refine(
    (data) => {
      const validIds = new Set(data.options.map((o) => o.id));
      return data.correctOptionIds.every((id) => validIds.has(id));
    },
    { message: "All correct answers must match an option.", path: ["correctOptionIds"] }
  )
  .refine(
    (data) =>
      data.type === "multiple_mcq" || data.correctOptionIds.length === 1,
    {
      message: "Single-correct MCQ must have exactly 1 correct option.",
      path: ["correctOptionIds"],
    }
  );

export const examSectionRuleSchema = z.object({
  key: z.enum(EXAM_PARTS),
  label: z.string().trim().min(1).max(60),
  maxAttemptCount: z.number().int().min(1).max(200).nullable().optional(),
  marksPerQuestion: z.number().min(0.5).max(20).default(2),
  negativeMarksPerQuestion: z.number().min(0).max(10).default(0.5),
});

export const examSchema = z.object({
  courseId: z.string().trim().min(1, "Course is required."),
  unitId: z.string().trim().optional().or(z.literal("")),
  title: z.string().trim().min(3, "Exam title is required.").max(160),
  description: z.string().trim().max(2000).default(""),
  examType: z.enum(EXAM_TYPES).default("unit"),
  durationMinutes: z.number().int().min(1).max(360).default(60),
  useNegativeMarking: z.boolean().default(true),
  startAt: z.string().trim().optional().or(z.literal("")),
  endAt: z.string().trim().optional().or(z.literal("")),
  maxAttempts: z.number().int().min(1).max(50).default(1),
  instructions: z.string().trim().max(4000).default(""),
  showAnswersAfterSubmit: z.boolean().default(true),
  isPublished: z.boolean().default(false),
  questionIds: z.array(z.string().trim().min(1)).default([]),
  sections: z.array(examSectionRuleSchema).default([]),
});

export const saveAttemptAnswerSchema = z.object({
  questionId: z.string().trim().min(1),
  selectedOptionIds: z.array(z.string().trim().min(1)).max(6),
  markedForReview: z.boolean().default(false),
  visited: z.boolean().default(true),
  timeSpentSeconds: z.number().min(0).max(86400).default(0),
});

export type QuestionInput = z.infer<typeof questionSchema>;
export type ExamInput = z.infer<typeof examSchema>;
export type ExamSectionRule = z.infer<typeof examSectionRuleSchema>;
export type SaveAttemptAnswerInput = z.infer<typeof saveAttemptAnswerSchema>;

export const CSIR_NET_SECTION_PRESET: ExamSectionRule[] = [
  {
    key: "A",
    label: "Part A — General Aptitude",
    maxAttemptCount: 15,
    marksPerQuestion: 2,
    negativeMarksPerQuestion: 0.5,
  },
  {
    key: "B",
    label: "Part B — Subject Concepts",
    maxAttemptCount: 35,
    marksPerQuestion: 2,
    negativeMarksPerQuestion: 0.5,
  },
  {
    key: "C",
    label: "Part C — Analytical Skills",
    maxAttemptCount: 25,
    marksPerQuestion: 4,
    negativeMarksPerQuestion: 1,
  },
];

