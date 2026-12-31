import "server-only";

import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { encryptRouteToken } from "@/lib/security/route-token";
import { getStudentCourseDetail, listCourses } from "@/services/courses";
import type { SessionUser } from "@/lib/auth/session";
import type {
  DailyActivityPoint,
  WeeklyStatusPoint,
} from "@/components/gamification/dashboard-analytics-charts";

export type { DailyActivityPoint, WeeklyStatusPoint };

export interface DashboardCourseProgress {
  token: string;
  title: string;
  examCategory: string;
  unitCount: number;
  totalLessons: number;
  completedLessons: number;
  completionPercent: number;
  resumeLesson: {
    courseToken: string;
    lessonToken: string;
    lessonTitle: string;
    unitTitle: string;
  } | null;
}

export interface DashboardExamItem {
  token: string;
  title: string;
  examType: string;
  durationMinutes: number;
  totalMarks: number;
  startAtIso: string | null;
  endAtIso: string | null;
  isLive: boolean;
}

export interface DashboardResultItem {
  token: string;
  examTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  submittedAtIso: string | null;
}

export interface DashboardAnnouncementItem {
  id: string;
  title: string;
  body: string;
  priority: string;
  pinned: boolean;
  publishedAtIso: string | null;
}

export interface DashboardSubscriptionInfo {
  status: "active" | "expired" | "none";
  planName: string | null;
  endAtIso: string | null;
}

export interface DashboardLeaderboardEntry {
  uid: string;
  displayName: string;
  xp: number;
  testsCompleted: number;
  rank: number;
  isCurrentUser: boolean;
}

export interface DashboardMentorItem {
  uid: string;
  displayName: string;
  specialization: string;
  photoURL?: string;
}

export interface StudentDashboardData {
  courses: DashboardCourseProgress[];
  totalCompletedLessons: number;
  totalPublishedLessons: number;
  overallProgressPercent: number;
  lessonsCompletedToday: number;
  minutesStudiedTodayEstimate: number;
  continueLearning: {
    courseTitle: string;
    courseToken: string;
    lessonToken: string;
    lessonTitle: string;
    unitTitle: string;
    courseCompletionPercent: number;
  } | null;
  upcomingExams: DashboardExamItem[];
  recentResults: DashboardResultItem[];
  announcements: DashboardAnnouncementItem[];
  subscription: DashboardSubscriptionInfo;
  weeklyLeaderboard: DashboardLeaderboardEntry[];
  weekPeriodKey: string;
  dailyActivity: DailyActivityPoint[];
  weeklyStatus: WeeklyStatusPoint[];
  activeStudyDates: string[];
  mentors: DashboardMentorItem[];
}

function toIsoDate(value: unknown): string | null {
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

export function getIsoWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `weekly_${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function getUtcDateString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function buildTrailingUtcDates(days: number, now: Date = new Date()): Date[] {
  const baseUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const list: Date[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    list.push(new Date(baseUtc - i * 86_400_000));
  }
  return list;
}

function buildEmptyDailyActivity(now: Date = new Date()): DailyActivityPoint[] {
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return buildTrailingUtcDates(14, now).map((date) => ({
    dateKey: getUtcDateString(date),
    label: fmt.format(date),
    studyMinutes: 0,
    lessonsCompleted: 0,
  }));
}

function buildEmptyWeeklyStatus(now: Date = new Date()): WeeklyStatusPoint[] {
  const fmt = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  });
  return buildTrailingUtcDates(7, now).map((date) => ({
    label: fmt.format(date),
    minutes: 0,
    isHighlight: false,
  }));
}

/**
 * Loads all real-time Firestore data for the Student Dashboard in parallel.
 * Uses zero hardcoded/mock student metrics — empty collections produce empty arrays or zeroes.
 */
export async function getStudentDashboardData(
  user: SessionUser
): Promise<StudentDashboardData> {
  const now = new Date();
  const weekPeriodKey = getIsoWeekKey(now);
  const empty: StudentDashboardData = {
    courses: [],
    totalCompletedLessons: 0,
    totalPublishedLessons: 0,
    overallProgressPercent: 0,
    lessonsCompletedToday: 0,
    minutesStudiedTodayEstimate: 0,
    continueLearning: null,
    upcomingExams: [],
    recentResults: [],
    announcements: [],
    subscription: { status: "none", planName: null, endAtIso: null },
    weeklyLeaderboard: [],
    weekPeriodKey,
    dailyActivity: buildEmptyDailyActivity(now),
    weeklyStatus: buildEmptyWeeklyStatus(now),
    activeStudyDates: [],
    mentors: [],
  };

  if (!isFirebaseAdminConfigured()) {
    return empty;
  }

  const db = getAdminDb();
  const isStaff = user.role === "super_admin" || user.role === "faculty";
  const nowMs = now.getTime();
  const todayUtc = getUtcDateString(now);

  const [
    publishedCourses,
    enrollmentsSnap,
    progressSnap,
    examsSnap,
    resultsSnap,
    announcementsSnap,
    subscriptionsSnap,
    leaderboardSnap,
    facultySnap,
  ] = await Promise.all([
    listCourses({ publishedOnly: !isStaff }),
    db.collection("courseEnrollments").where("uid", "==", user.uid).get().catch(() => null),
    db
      .collection("lessonProgress")
      .doc(user.uid)
      .collection("items")
      .where("completed", "==", true)
      .get()
      .catch(() => null),
    db.collection("exams").where("isPublished", "==", true).limit(16).get().catch(() => null),
    db
      .collection("examResults")
      .where("uid", "==", user.uid)
      .limit(50)
      .get()
      .catch(() => null),
    db.collection("announcements").limit(10).get().catch(() => null),
    db.collection("subscriptions").where("uid", "==", user.uid).get().catch(() => null),
    db
      .collection("leaderboardScores")
      .doc(weekPeriodKey)
      .collection("entries")
      .orderBy("xp", "desc")
      .limit(5)
      .get()
      .catch(() => null),
    db.collection("users").where("role", "==", "faculty").limit(8).get().catch(() => null),
  ]);

  // Determine enrolled/visible courses (show enrolled courses if any exist, otherwise published catalog)
  const enrolledCourseIds = new Set<string>();
  if (enrollmentsSnap) {
    for (const doc of enrollmentsSnap.docs) {
      const d = doc.data();
      const status = String(d.status ?? "active");
      const expiresIso = toIsoDate(d.expiresAt);
      const notExpired = !expiresIso || new Date(expiresIso).getTime() > nowMs;
      if (status === "active" && notExpired && typeof d.courseId === "string") {
        enrolledCourseIds.add(d.courseId);
      }
    }
  }

  const visibleCourses =
    enrolledCourseIds.size > 0
      ? publishedCourses.filter((c) => enrolledCourseIds.has(c.id))
      : publishedCourses;

  // Load real per-course progress & resume lesson pointer
  const courseDetails = await Promise.all(
    visibleCourses.slice(0, 6).map((c) => getStudentCourseDetail(user.uid, c.id, isStaff))
  );

  let totalCompletedLessons = 0;
  let totalPublishedLessons = 0;
  let continueLearning: StudentDashboardData["continueLearning"] = null;

  const lessonDurationMap = new Map<string, number>();
  const courses: DashboardCourseProgress[] = [];
  for (const detail of courseDetails) {
    if (!detail) continue;
    totalCompletedLessons += detail.completedLessons;
    totalPublishedLessons += detail.totalLessons;

    for (const unit of detail.units) {
      for (const lesson of unit.lessons) {
        lessonDurationMap.set(lesson.id, Math.max(0, lesson.durationSeconds || 0));
      }
    }

    courses.push({
      token: detail.course.token,
      title: detail.course.title,
      examCategory: detail.course.examCategory,
      unitCount: detail.units.length,
      totalLessons: detail.totalLessons,
      completedLessons: detail.completedLessons,
      completionPercent: detail.completionPercent,
      resumeLesson: detail.resumeLesson,
    });

    if (!continueLearning && detail.resumeLesson) {
      continueLearning = {
        courseTitle: detail.course.title,
        courseToken: detail.resumeLesson.courseToken,
        lessonToken: detail.resumeLesson.lessonToken,
        lessonTitle: detail.resumeLesson.lessonTitle,
        unitTitle: detail.resumeLesson.unitTitle,
        courseCompletionPercent: detail.completionPercent,
      };
    }
  }

  // Aggregate real study activity across completed lessons & submitted exams by UTC date
  const daySecondsMap = new Map<string, number>();
  const dayLessonsMap = new Map<string, number>();
  const activeStudyDatesSet = new Set<string>();
  let lessonsCompletedToday = 0;

  if (progressSnap) {
    for (const doc of progressSnap.docs) {
      const d = doc.data();
      const completedIso = toIsoDate(d.completedAt);
      if (!completedIso) continue;
      const dateKey = completedIso.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;

      activeStudyDatesSet.add(dateKey);
      dayLessonsMap.set(dateKey, (dayLessonsMap.get(dateKey) ?? 0) + 1);
      if (dateKey === todayUtc) {
        lessonsCompletedToday += 1;
      }

      const lessonDuration =
        lessonDurationMap.get(doc.id) ??
        Math.max(0, Number(d.durationSeconds ?? 0));
      if (lessonDuration > 0) {
        daySecondsMap.set(dateKey, (daySecondsMap.get(dateKey) ?? 0) + lessonDuration);
      }
    }
  }

  // Recent exam results (sorted newest first in memory) + study seconds from exam attempts
  const recentResults: DashboardResultItem[] = [];
  if (resultsSnap) {
    for (const doc of resultsSnap.docs) {
      const d = doc.data();
      const submittedAtIso = toIsoDate(d.submittedAt);
      if (submittedAtIso) {
        const dateKey = submittedAtIso.slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
          activeStudyDatesSet.add(dateKey);
          const examSeconds = Math.max(0, Number(d.timeTakenSeconds ?? 0));
          if (examSeconds > 0) {
            daySecondsMap.set(dateKey, (daySecondsMap.get(dateKey) ?? 0) + examSeconds);
          }
        }
      }

      recentResults.push({
        token: encryptRouteToken({ type: "result", id: doc.id }),
        examTitle: String(d.examTitle ?? "Examination"),
        score: Number(d.score ?? 0),
        totalMarks: Number(d.totalMarks ?? 0),
        percentage: Number(d.percentage ?? 0),
        submittedAtIso,
      });
    }
    recentResults.sort((a, b) => {
      const am = a.submittedAtIso ? new Date(a.submittedAtIso).getTime() : 0;
      const bm = b.submittedAtIso ? new Date(b.submittedAtIso).getTime() : 0;
      return bm - am;
    });
  }

  const minutesStudiedTodayEstimate = Math.round(
    (daySecondsMap.get(todayUtc) ?? 0) / 60
  );

  // Build 14-day UTC DailyActivityPoint series
  const dayLabelFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const dailyActivity: DailyActivityPoint[] = buildTrailingUtcDates(14, now).map(
    (date) => {
      const dateKey = getUtcDateString(date);
      return {
        dateKey,
        label: dayLabelFmt.format(date),
        studyMinutes: Math.round((daySecondsMap.get(dateKey) ?? 0) / 60),
        lessonsCompleted: dayLessonsMap.get(dateKey) ?? 0,
      };
    }
  );

  // Build trailing 7-day WeeklyStatusPoint series
  const weekdayFmt = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  });
  const trailing7Dates = buildTrailingUtcDates(7, now);
  const trailing7Minutes = trailing7Dates.map((date) =>
    Math.round((daySecondsMap.get(getUtcDateString(date)) ?? 0) / 60)
  );
  const maxWeeklyMinutes = Math.max(0, ...trailing7Minutes);
  const weeklyStatus: WeeklyStatusPoint[] = trailing7Dates.map((date, idx) => {
    const minutes = trailing7Minutes[idx] ?? 0;
    return {
      label: weekdayFmt.format(date),
      minutes,
      isHighlight: maxWeeklyMinutes > 0 && minutes === maxWeeklyMinutes,
    };
  });

  const activeStudyDates = Array.from(activeStudyDatesSet).sort();

  // Upcoming / Live exams (filter client-side to avoid needing composite index immediately)
  const upcomingExams: DashboardExamItem[] = [];
  if (examsSnap) {
    for (const doc of examsSnap.docs) {
      const d = doc.data();
      const startAtIso = toIsoDate(d.startAt);
      const endAtIso = toIsoDate(d.endAt);
      const startMs = startAtIso ? new Date(startAtIso).getTime() : 0;
      const endMs = endAtIso ? new Date(endAtIso).getTime() : Number.MAX_SAFE_INTEGER;
      if (endMs < nowMs) continue; // Already ended
      const isLive = startMs <= nowMs && nowMs <= endMs;

      upcomingExams.push({
        token: encryptRouteToken({ type: "exam", id: doc.id }),
        title: String(d.title ?? "Untitled Exam"),
        examType: String(d.examType ?? "practice"),
        durationMinutes: Number(d.durationMinutes ?? 60),
        totalMarks: Number(d.totalMarks ?? 0),
        startAtIso,
        endAtIso,
        isLive,
      });
    }
    upcomingExams.sort((a, b) => {
      if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
      const am = a.startAtIso ? new Date(a.startAtIso).getTime() : Number.MAX_SAFE_INTEGER;
      const bm = b.startAtIso ? new Date(b.startAtIso).getTime() : Number.MAX_SAFE_INTEGER;
      return am - bm;
    });
  }

  // Announcements (filter expired, sort pinned + newest)
  const announcements: DashboardAnnouncementItem[] = [];
  if (announcementsSnap) {
    for (const doc of announcementsSnap.docs) {
      const d = doc.data();
      const expiresIso = toIsoDate(d.expiresAt);
      if (expiresIso && new Date(expiresIso).getTime() < nowMs) continue;
      announcements.push({
        id: doc.id,
        title: String(d.title ?? "Announcement"),
        body: String(d.body ?? ""),
        priority: String(d.priority ?? "normal"),
        pinned: d.pinned === true,
        publishedAtIso: toIsoDate(d.publishedAt) ?? toIsoDate(d.createdAt),
      });
    }
    announcements.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const am = a.publishedAtIso ? new Date(a.publishedAtIso).getTime() : 0;
      const bm = b.publishedAtIso ? new Date(b.publishedAtIso).getTime() : 0;
      return bm - am;
    });
  }

  // Subscription status
  let subscription: DashboardSubscriptionInfo = {
    status: "none",
    planName: null,
    endAtIso: null,
  };
  if (subscriptionsSnap && !subscriptionsSnap.empty) {
    const subs = subscriptionsSnap.docs.map((doc) => {
      const d = doc.data();
      return {
        status: String(d.status ?? "expired"),
        planName: typeof d.planName === "string" ? d.planName : null,
        planId: typeof d.planId === "string" ? d.planId : null,
        endAtIso: toIsoDate(d.endAt),
      };
    });
    subs.sort((a, b) => {
      const am = a.endAtIso ? new Date(a.endAtIso).getTime() : 0;
      const bm = b.endAtIso ? new Date(b.endAtIso).getTime() : 0;
      return bm - am;
    });
    const latest = subs[0];
    const endMs = latest.endAtIso ? new Date(latest.endAtIso).getTime() : 0;
    const isActive = latest.status === "active" && (!latest.endAtIso || endMs > nowMs);

    let resolvedPlanName = latest.planName;
    if (!resolvedPlanName && latest.planId) {
      const planDoc = await db.collection("subscriptionPlans").doc(latest.planId).get().catch(() => null);
      if (planDoc?.exists) {
        resolvedPlanName = String(planDoc.data()?.name ?? "Subscription Plan");
      }
    }

    subscription = {
      status: isActive ? "active" : "expired",
      planName: resolvedPlanName ?? "Active Plan",
      endAtIso: latest.endAtIso,
    };
  }

  // Weekly leaderboard preview
  const weeklyLeaderboard: DashboardLeaderboardEntry[] = [];
  if (leaderboardSnap) {
    leaderboardSnap.docs.forEach((doc, idx) => {
      const d = doc.data();
      weeklyLeaderboard.push({
        uid: doc.id,
        displayName: String(d.displayName ?? "Student"),
        xp: Number(d.xp ?? 0),
        testsCompleted: Number(d.testsCompleted ?? 0),
        rank: idx + 1,
        isCurrentUser: doc.id === user.uid,
      });
    });
  }

  // Real active faculty mentors (limit 4)
  const courseById = new Map(publishedCourses.map((c) => [c.id, c]));
  const mentors: DashboardMentorItem[] = [];
  if (facultySnap) {
    for (const doc of facultySnap.docs) {
      const d = doc.data();
      if (d.status === "suspended") continue;
      const assignedIds = Array.isArray(d.assignedCourseIds)
        ? d.assignedCourseIds.map((id) => String(id))
        : [];
      const firstAssignedCourse = assignedIds
        .map((id) => courseById.get(id))
        .find((c) => Boolean(c));
      const rawSpec =
        typeof d.specialization === "string" && d.specialization.trim().length > 0
          ? d.specialization.trim()
          : firstAssignedCourse
            ? firstAssignedCourse.examCategory || firstAssignedCourse.title
            : "Faculty Mentor";

      const photo =
        typeof d.photoURL === "string" && d.photoURL.trim().length > 0
          ? d.photoURL.trim()
          : undefined;

      mentors.push({
        uid: doc.id,
        displayName: String(d.displayName ?? "Faculty Mentor"),
        specialization: rawSpec,
        ...(photo ? { photoURL: photo } : {}),
      });
      if (mentors.length >= 4) break;
    }
  }

  const overallProgressPercent =
    totalPublishedLessons > 0
      ? Math.round((totalCompletedLessons / totalPublishedLessons) * 100)
      : 0;

  return {
    courses,
    totalCompletedLessons,
    totalPublishedLessons,
    overallProgressPercent,
    lessonsCompletedToday,
    minutesStudiedTodayEstimate,
    continueLearning,
    upcomingExams: upcomingExams.slice(0, 4),
    recentResults: recentResults.slice(0, 4),
    announcements: announcements.slice(0, 4),
    subscription,
    weeklyLeaderboard,
    weekPeriodKey,
    dailyActivity,
    weeklyStatus,
    activeStudyDates,
    mentors,
  };
}
