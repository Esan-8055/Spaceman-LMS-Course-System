import { z } from "zod";
import { extractYouTubeVideoId } from "@/lib/utils";

export const courseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Course title must be at least 3 characters.")
    .max(120, "Course title is too long."),
  description: z
    .string()
    .trim()
    .min(10, "Add a brief description (at least 10 characters).")
    .max(1500, "Description is too long."),
  examCategory: z
    .string()
    .trim()
    .min(2, "Exam category is required.")
    .max(60),
  thumbnailUrl: z
    .string()
    .trim()
    .url("Enter a valid image URL.")
    .optional()
    .or(z.literal("")),
  isPublished: z.boolean().default(false),
  order: z.number().int().min(1).max(999).default(1),
});

export const unitSchema = z.object({
  courseId: z.string().trim().min(1, "Course is required."),
  unitNumber: z.number().int().min(1).max(100),
  title: z
    .string()
    .trim()
    .min(2, "Unit title must be at least 2 characters.")
    .max(140),
  description: z.string().trim().max(1500).default(""),
  thumbnailUrl: z
    .string()
    .trim()
    .url("Enter a valid image URL.")
    .optional()
    .or(z.literal("")),
  objectivesText: z.string().trim().max(2000).default(""),
  order: z.number().int().min(1).max(999).default(1),
  isPublished: z.boolean().default(false),
});

export const lessonSchema = z.object({
  courseId: z.string().trim().min(1, "Course is required."),
  unitId: z.string().trim().min(1, "Unit is required."),
  title: z
    .string()
    .trim()
    .min(2, "Lesson title must be at least 2 characters.")
    .max(160),
  description: z.string().trim().max(2000).default(""),
  youtubeUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || extractYouTubeVideoId(val) !== null,
      "Enter a valid YouTube video URL or 11-character video ID."
    ),
  durationMinutes: z.number().int().min(0).max(600).default(0),
  pdfNotesUrl: z
    .string()
    .trim()
    .url("Enter a valid PDF URL.")
    .optional()
    .or(z.literal("")),
  pdfNotesLabel: z.string().trim().max(120).optional().or(z.literal("")),
  order: z.number().int().min(1).max(999).default(1),
  isPublished: z.boolean().default(false),
  isPreview: z.boolean().default(false),
});

export const lessonProgressSchema = z.object({
  courseId: z.string().trim().min(1),
  unitId: z.string().trim().min(1),
  lessonId: z.string().trim().min(1),
  completed: z.boolean(),
});

export type CourseInput = z.infer<typeof courseSchema>;
export type UnitInput = z.infer<typeof unitSchema>;
export type LessonInput = z.infer<typeof lessonSchema>;

