export type UserRole = "super_admin" | "faculty" | "student";

export type AccountStatus = "active" | "suspended";

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  role: UserRole;
  status: AccountStatus;
  assignedCourseIds: string[];
  assignedUnitIds: string[];
  dailyGoalMinutes: number;
  streakCount: number;
  longestStreak: number;
  lastActiveDate?: string;
  totalXp: number;
  activeSubscriptionId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnailUrl?: string;
  examCategory: string;
  isPublished: boolean;
  unitCount: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseUnit {
  id: string;
  courseId: string;
  unitNumber: number;
  title: string;
  description: string;
  thumbnailUrl?: string;
  objectives: string[];
  order: number;
  isPublished: boolean;
  lessonCount: number;
}

export interface LessonPdfAttachment {
  label: string;
  filePath: string;
  fileSize?: number;
}

export interface Lesson {
  id: string;
  courseId: string;
  unitId: string;
  title: string;
  description: string;
  youtubeVideoId: string;
  durationSeconds: number;
  pdfAttachments: LessonPdfAttachment[];
  order: number;
  isPublished: boolean;
  isPreview: boolean;
}

export type ExamType =
  | "daily"
  | "weekly"
  | "unit"
  | "monthly"
  | "pyq"
  | "mock";

export type ExamPart = "A" | "B" | "C" | "general";

export type QuestionType = "single_mcq" | "multiple_mcq";

export type DoubtStatus = "open" | "in_progress" | "resolved";

export interface NavItem {
  title: string;
  href: string;
  icon: string;
  badge?: string;
}

