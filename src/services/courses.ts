import "server-only";

import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { encryptRouteToken } from "@/lib/security/route-token";
import { hasPaidCourseAccess } from "@/services/billing";

export interface CourseDTO {
  id: string;
  token: string;
  title: string;
  slug: string;
  description: string;
  thumbnailUrl: string;
  examCategory: string;
  isPublished: boolean;
  unitCount: number;
  order: number;
}

export interface UnitDTO {
  id: string;
  token: string;
  courseId: string;
  unitNumber: number;
  title: string;
  description: string;
  thumbnailUrl: string;
  objectives: string[];
  order: number;
  isPublished: boolean;
  lessonCount: number;
}

export interface LessonDTO {
  id: string;
  token: string;
  courseId: string;
  unitId: string;
  title: string;
  description: string;
  youtubeVideoId: string;
  durationSeconds: number;
  pdfAttachments: { label: string; filePath: string; fileSize?: number }[];
  order: number;
  isPublished: boolean;
  isPreview: boolean;
}

export interface StudentUnitView extends UnitDTO {
  lessons: LessonDTO[];
  completedLessonIds: string[];
  completionPercent: number;
}

export interface StudentCourseDetail {
  course: CourseDTO;
  hasAccess: boolean;
  units: StudentUnitView[];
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

export function slugifyCourseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function listCourses(options?: {
  publishedOnly?: boolean;
}): Promise<CourseDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  let snap;
  if (options?.publishedOnly) {
    snap = await db
      .collection("courses")
      .where("isPublished", "==", true)
      .get();
  } else {
    snap = await db.collection("courses").get();
  }

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        token: encryptRouteToken({ type: "course", id: doc.id }),
        title: String(d.title ?? ""),
        slug: String(d.slug ?? ""),
        description: String(d.description ?? ""),
        thumbnailUrl: String(d.thumbnailUrl ?? ""),
        examCategory: String(d.examCategory ?? "Competitive Exam"),
        isPublished: d.isPublished === true,
        unitCount: Number(d.unitCount ?? 0),
        order: Number(d.order ?? 1),
      };
    })
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

export async function listUnitsByCourse(
  courseId: string,
  options?: { publishedOnly?: boolean }
): Promise<UnitDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = await db
    .collection("units")
    .where("courseId", "==", courseId)
    .get();

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        token: encryptRouteToken({ type: "unit", id: doc.id, courseId }),
        courseId: String(d.courseId ?? courseId),
        unitNumber: Number(d.unitNumber ?? 1),
        title: String(d.title ?? ""),
        description: String(d.description ?? ""),
        thumbnailUrl: String(d.thumbnailUrl ?? ""),
        objectives: Array.isArray(d.objectives)
          ? d.objectives.map((o) => String(o))
          : [],
        order: Number(d.order ?? d.unitNumber ?? 1),
        isPublished: d.isPublished === true,
        lessonCount: Number(d.lessonCount ?? 0),
      };
    })
    .filter((u) => (options?.publishedOnly ? u.isPublished : true))
    .sort((a, b) => a.order - b.order || a.unitNumber - b.unitNumber);
}

export async function listLessonsByCourse(
  courseId: string,
  options?: { publishedOnly?: boolean }
): Promise<LessonDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = await db
    .collection("lessons")
    .where("courseId", "==", courseId)
    .get();

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        token: encryptRouteToken({
          type: "lesson",
          id: doc.id,
          courseId,
          unitId: String(d.unitId ?? ""),
        }),
        courseId: String(d.courseId ?? courseId),
        unitId: String(d.unitId ?? ""),
        title: String(d.title ?? ""),
        description: String(d.description ?? ""),
        youtubeVideoId: String(d.youtubeVideoId ?? ""),
        durationSeconds: Number(d.durationSeconds ?? 0),
        pdfAttachments: Array.isArray(d.pdfAttachments)
          ? d.pdfAttachments.map((a) => ({
              label: String(a.label ?? "Notes PDF"),
              filePath: String(a.filePath ?? ""),
              fileSize: typeof a.fileSize === "number" ? a.fileSize : undefined,
            }))
          : [],
        order: Number(d.order ?? 1),
        isPublished: d.isPublished === true,
        isPreview: d.isPreview === true,
      };
    })
    .filter((l) => (options?.publishedOnly ? l.isPublished : true))
    .sort((a, b) => a.order - b.order);
}

export async function getCompletedLessonIds(
  uid: string,
  courseId: string
): Promise<Set<string>> {
  if (!isFirebaseAdminConfigured()) return new Set();
  const db = getAdminDb();

  const snap = await db
    .collection("lessonProgress")
    .doc(uid)
    .collection("items")
    .where("courseId", "==", courseId)
    .where("completed", "==", true)
    .get();

  return new Set(snap.docs.map((doc) => doc.id));
}

export async function getStudentCourseDetail(
  uid: string,
  courseId: string,
  isStaff: boolean
): Promise<StudentCourseDetail | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const db = getAdminDb();

  const courseDoc = await db.collection("courses").doc(courseId).get();
  if (!courseDoc.exists) return null;

  const cd = courseDoc.data()!;
  if (!isStaff && cd.isPublished !== true) return null;

  const course: CourseDTO = {
    id: courseDoc.id,
    token: encryptRouteToken({ type: "course", id: courseDoc.id }),
    title: String(cd.title ?? ""),
    slug: String(cd.slug ?? ""),
    description: String(cd.description ?? ""),
    thumbnailUrl: String(cd.thumbnailUrl ?? ""),
    examCategory: String(cd.examCategory ?? "Competitive Exam"),
    isPublished: cd.isPublished === true,
    unitCount: Number(cd.unitCount ?? 0),
    order: Number(cd.order ?? 1),
  };

  const [hasAccess, rawUnits, rawLessons, completedSet] = await Promise.all([
    isStaff ? Promise.resolve(true) : hasPaidCourseAccess(uid, courseId),
    listUnitsByCourse(courseId, { publishedOnly: !isStaff }),
    listLessonsByCourse(courseId, { publishedOnly: !isStaff }),
    getCompletedLessonIds(uid, courseId),
  ]);

  const lessonsByUnit = new Map<string, LessonDTO[]>();
  for (const lesson of rawLessons) {
    // Strip paid video IDs & PDFs on the server when the student has no paid entitlement
    const unlocked = hasAccess || lesson.isPreview;
    const sanitizedLesson: LessonDTO = unlocked
      ? lesson
      : {
          ...lesson,
          youtubeVideoId: "",
          pdfAttachments: [],
        };
    const arr = lessonsByUnit.get(lesson.unitId) ?? [];
    arr.push(sanitizedLesson);
    lessonsByUnit.set(lesson.unitId, arr);
  }

  let totalLessons = 0;
  let completedLessons = 0;
  let firstIncomplete: StudentCourseDetail["resumeLesson"] = null;
  let firstAny: StudentCourseDetail["resumeLesson"] = null;

  const units: StudentUnitView[] = rawUnits.map((unit) => {
    const lessons = (lessonsByUnit.get(unit.id) ?? []).sort(
      (a, b) => a.order - b.order
    );
    const completedLessonIds = lessons
      .filter((l) => completedSet.has(l.id))
      .map((l) => l.id);

    totalLessons += lessons.length;
    completedLessons += completedLessonIds.length;

    for (const l of lessons) {
      if (!firstAny) {
        firstAny = {
          courseToken: course.token,
          lessonToken: l.token,
          lessonTitle: l.title,
          unitTitle: unit.title,
        };
      }
      if (!firstIncomplete && !completedSet.has(l.id)) {
        firstIncomplete = {
          courseToken: course.token,
          lessonToken: l.token,
          lessonTitle: l.title,
          unitTitle: unit.title,
        };
      }
    }

    const completionPercent =
      lessons.length > 0
        ? Math.round((completedLessonIds.length / lessons.length) * 100)
        : 0;

    return {
      ...unit,
      lessons,
      completedLessonIds,
      completionPercent,
    };
  });

  const completionPercent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return {
    course,
    hasAccess,
    units,
    totalLessons,
    completedLessons,
    completionPercent,
    resumeLesson: firstIncomplete ?? firstAny,
  };
}

