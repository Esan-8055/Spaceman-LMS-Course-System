import "server-only";

import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { toIso } from "@/services/exams";
import type { AccountStatus, DoubtStatus, UserRole } from "@/types/lms";

export interface AdminUserDTO {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  assignedCourseIds: string[];
  totalXp: number;
  streakCount: number;
  createdAtIso: string | null;
}

export interface AdminOverviewStats {
  totalStudents: number;
  activeStudents: number;
  totalFaculty: number;
  totalCourses: number;
  publishedLessons: number;
  totalExams: number;
  totalAttempts: number;
  activeSubscriptions: number;
  openDoubts: number;
}

export interface AnnouncementDTO {
  id: string;
  title: string;
  body: string;
  priority: "normal" | "high";
  pinned: boolean;
  courseId: string;
  publishedAtIso: string | null;
  expiresAtIso: string | null;
}

export interface StudyMaterialDTO {
  id: string;
  courseId: string;
  unitId: string;
  topicTag: string;
  title: string;
  description: string;
  fileUrl: string;
  fileSize: number;
  downloadable: boolean;
  isPublished: boolean;
  createdAtIso: string | null;
}

export interface DoubtMessageDTO {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAtIso: string | null;
}

export interface DoubtTicketDTO {
  id: string;
  uid: string;
  studentName: string;
  studentEmail: string;
  courseId: string;
  unitId: string;
  subject: string;
  description: string;
  status: DoubtStatus;
  replyCount: number;
  createdAtIso: string | null;
  lastReplyAtIso: string | null;
}

export interface AuditLogDTO {
  id: string;
  actorUid: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  createdAtIso: string | null;
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  if (!isFirebaseAdminConfigured()) {
    return {
      totalStudents: 0,
      activeStudents: 0,
      totalFaculty: 0,
      totalCourses: 0,
      publishedLessons: 0,
      totalExams: 0,
      totalAttempts: 0,
      activeSubscriptions: 0,
      openDoubts: 0,
    };
  }
  const db = getAdminDb();

  const [
    studentsCount,
    activeStudentsCount,
    facultyCount,
    coursesCount,
    publishedLessonsCount,
    examsCount,
    attemptsCount,
    activeSubsCount,
    openDoubtsCount,
  ] = await Promise.all([
    db.collection("users").where("role", "==", "student").count().get(),
    db
      .collection("users")
      .where("role", "==", "student")
      .where("status", "==", "active")
      .count()
      .get(),
    db.collection("users").where("role", "==", "faculty").count().get(),
    db.collection("courses").count().get(),
    db.collection("lessons").where("isPublished", "==", true).count().get(),
    db.collection("exams").count().get(),
    db.collection("examAttempts").count().get(),
    db.collection("subscriptions").where("status", "==", "active").count().get(),
    db.collection("doubtTickets").where("status", "==", "open").count().get(),
  ]);

  return {
    totalStudents: studentsCount.data().count,
    activeStudents: activeStudentsCount.data().count,
    totalFaculty: facultyCount.data().count,
    totalCourses: coursesCount.data().count,
    publishedLessons: publishedLessonsCount.data().count,
    totalExams: examsCount.data().count,
    totalAttempts: attemptsCount.data().count,
    activeSubscriptions: activeSubsCount.data().count,
    openDoubts: openDoubtsCount.data().count,
  };
}

export async function listUsersByRole(
  roleFilter: "student" | "faculty" | "all" = "all"
): Promise<AdminUserDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap =
    roleFilter === "all"
      ? await db.collection("users").limit(200).get()
      : await db.collection("users").where("role", "==", roleFilter).limit(200).get();

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        uid: doc.id,
        displayName: String(d.displayName ?? "User"),
        email: String(d.email ?? ""),
        phone: String(d.phone ?? ""),
        role: (d.role as UserRole) ?? "student",
        status: d.status === "suspended" ? "suspended" : "active",
        assignedCourseIds: Array.isArray(d.assignedCourseIds)
          ? d.assignedCourseIds.map((id) => String(id))
          : [],
        totalXp: Number(d.totalXp ?? 0),
        streakCount: Number(d.streakCount ?? 0),
        createdAtIso: toIso(d.createdAt),
      } satisfies AdminUserDTO;
    })
    .sort((a, b) => {
      const am = a.createdAtIso ? new Date(a.createdAtIso).getTime() : 0;
      const bm = b.createdAtIso ? new Date(b.createdAtIso).getTime() : 0;
      return bm - am;
    });
}

export async function listAnnouncements(): Promise<AnnouncementDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb().collection("announcements").limit(100).get();

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        title: String(d.title ?? ""),
        body: String(d.body ?? ""),
        priority: d.priority === "high" ? "high" : "normal",
        pinned: d.pinned === true,
        courseId: String(d.courseId ?? ""),
        publishedAtIso: toIso(d.publishedAt) ?? toIso(d.createdAt),
        expiresAtIso: toIso(d.expiresAt),
      } satisfies AnnouncementDTO;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const am = a.publishedAtIso ? new Date(a.publishedAtIso).getTime() : 0;
      const bm = b.publishedAtIso ? new Date(b.publishedAtIso).getTime() : 0;
      return bm - am;
    });
}

export async function listStudyMaterials(options?: {
  publishedOnly?: boolean;
  courseIds?: string[];
}): Promise<StudyMaterialDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = options?.publishedOnly
    ? await db.collection("studyMaterials").where("isPublished", "==", true).limit(200).get()
    : await db.collection("studyMaterials").limit(200).get();

  const allowedSet =
    options?.courseIds && options.courseIds.length > 0
      ? new Set(options.courseIds)
      : null;

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        courseId: String(d.courseId ?? ""),
        unitId: String(d.unitId ?? ""),
        topicTag: String(d.topicTag ?? ""),
        title: String(d.title ?? ""),
        description: String(d.description ?? ""),
        fileUrl: String(d.fileUrl ?? ""),
        fileSize: Number(d.fileSize ?? 0),
        downloadable: d.downloadable !== false,
        isPublished: d.isPublished !== false,
        createdAtIso: toIso(d.createdAt),
      } satisfies StudyMaterialDTO;
    })
    .filter((m) => (allowedSet ? allowedSet.has(m.courseId) : true))
    .sort((a, b) => {
      const am = a.createdAtIso ? new Date(a.createdAtIso).getTime() : 0;
      const bm = b.createdAtIso ? new Date(b.createdAtIso).getTime() : 0;
      return bm - am;
    });
}

export async function listDoubtTickets(options?: {
  uid?: string;
  courseIds?: string[];
}): Promise<DoubtTicketDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = options?.uid
    ? await db.collection("doubtTickets").where("uid", "==", options.uid).limit(100).get()
    : await db.collection("doubtTickets").limit(150).get();

  const allowedSet =
    options?.courseIds && options.courseIds.length > 0
      ? new Set(options.courseIds)
      : null;

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        uid: String(d.uid ?? ""),
        studentName: String(d.studentName ?? "Student"),
        studentEmail: String(d.studentEmail ?? ""),
        courseId: String(d.courseId ?? ""),
        unitId: String(d.unitId ?? ""),
        subject: String(d.subject ?? ""),
        description: String(d.description ?? ""),
        status: (d.status as DoubtStatus) ?? "open",
        replyCount: Number(d.replyCount ?? 0),
        createdAtIso: toIso(d.createdAt),
        lastReplyAtIso: toIso(d.lastReplyAt) ?? toIso(d.createdAt),
      } satisfies DoubtTicketDTO;
    })
    .filter((t) => (allowedSet ? allowedSet.has(t.courseId) : true))
    .sort((a, b) => {
      const am = a.lastReplyAtIso ? new Date(a.lastReplyAtIso).getTime() : 0;
      const bm = b.lastReplyAtIso ? new Date(b.lastReplyAtIso).getTime() : 0;
      return bm - am;
    });
}

export async function listAuditLogs(limitCount = 100): Promise<AuditLogDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection("auditLogs")
    .orderBy("createdAt", "desc")
    .limit(limitCount)
    .get();

  return snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      actorUid: String(d.actorUid ?? ""),
      actorRole: String(d.actorRole ?? ""),
      action: String(d.action ?? ""),
      resourceType: String(d.resourceType ?? ""),
      resourceId: String(d.resourceId ?? ""),
      summary: String(d.summary ?? ""),
      createdAtIso: toIso(d.createdAt),
    };
  });
}

export async function listAllExamResultsForStaff(limitCount = 100) {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();
  const snap = await db.collection("examResults").limit(limitCount).get();
  const uids = Array.from(new Set(snap.docs.map((d) => String(d.data().uid ?? "")))).filter(Boolean);
  const userSnaps =
    uids.length > 0
      ? await db.getAll(...uids.map((uid) => db.collection("users").doc(uid)))
      : [];
  const userMap = new Map<string, string>();
  userSnaps.forEach((s) => {
    if (s.exists) userMap.set(s.id, String(s.data()?.displayName ?? s.data()?.email ?? "Student"));
  });

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      const uid = String(d.uid ?? "");
      return {
        id: doc.id,
        uid,
        studentName: userMap.get(uid) ?? "Student",
        examTitle: String(d.examTitle ?? "Examination"),
        examType: String(d.examType ?? "unit"),
        courseId: String(d.courseId ?? ""),
        score: Number(d.score ?? 0),
        totalMarks: Number(d.totalMarks ?? 0),
        percentage: Number(d.percentage ?? 0),
        correctCount: Number(d.correctCount ?? 0),
        incorrectCount: Number(d.incorrectCount ?? 0),
        submittedAtIso: toIso(d.submittedAt),
      };
    })
    .sort((a, b) => {
      const am = a.submittedAtIso ? new Date(a.submittedAtIso).getTime() : 0;
      const bm = b.submittedAtIso ? new Date(b.submittedAtIso).getTime() : 0;
      return bm - am;
    });
}

