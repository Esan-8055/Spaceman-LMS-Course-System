import { z } from "zod";

export const createFacultySchema = z.object({
  displayName: z.string().trim().min(2, "Full name is required.").max(80),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128)
    .regex(/[A-Z]/, "Include an uppercase letter.")
    .regex(/[a-z]/, "Include a lowercase letter.")
    .regex(/[0-9]/, "Include a number."),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  assignedCourseIds: z.array(z.string().trim().min(1)).default([]),
});

export const updateUserAccessSchema = z.object({
  uid: z.string().trim().min(1, "User ID is required."),
  status: z.enum(["active", "suspended"]).optional(),
  assignedCourseIds: z.array(z.string().trim().min(1)).optional(),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(140),
  body: z.string().trim().min(5, "Announcement text is required.").max(2500),
  priority: z.enum(["normal", "high"]).default("normal"),
  pinned: z.boolean().default(false),
  courseId: z.string().trim().optional().or(z.literal("")),
  expiresAt: z.string().trim().optional().or(z.literal("")),
});

export const studyMaterialSchema = z.object({
  courseId: z.string().trim().min(1, "Course is required."),
  unitId: z.string().trim().optional().or(z.literal("")),
  topicTag: z.string().trim().max(80).optional().or(z.literal("")),
  title: z.string().trim().min(2, "Title is required.").max(160),
  description: z.string().trim().max(1000).default(""),
  fileUrl: z.string().trim().url("Valid PDF file URL is required."),
  fileSize: z.number().min(0).max(50 * 1024 * 1024).default(0),
  downloadable: z.boolean().default(true),
  isPublished: z.boolean().default(true),
});

export const doubtTicketSchema = z.object({
  courseId: z.string().trim().min(1, "Select a course."),
  unitId: z.string().trim().optional().or(z.literal("")),
  subject: z.string().trim().min(4, "Subject is required.").max(160),
  description: z.string().trim().min(10, "Describe your doubt clearly.").max(3000),
});

export const doubtReplySchema = z.object({
  body: z.string().trim().min(2, "Reply cannot be empty.").max(3000),
  status: z.enum(["open", "in_progress", "resolved"]).optional(),
});

export const doubtStatusSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved"]),
});

