import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { lessonProgressSchema } from "@/lib/validations/courses";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { hasPaidCourseAccess } from "@/services/billing";
import { awardXpIdempotent } from "@/services/gamification";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const rate = await checkRateLimit({
    bucket: "lesson_progress",
    identifier: user.uid,
    limit: 120,
    windowSeconds: 300,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many progress updates. Please slow down." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = lessonProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid progress payload." },
        { status: 400 }
      );
    }

    const { courseId, unitId, lessonId, completed } = parsed.data;
    const db = getAdminDb();

    // Verify lesson exists and belongs to course/unit
    const lessonSnap = await db.collection("lessons").doc(lessonId).get();
    if (!lessonSnap.exists) {
      return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    }
    const lessonData = lessonSnap.data()!;
    if (lessonData.courseId !== courseId || lessonData.unitId !== unitId) {
      return NextResponse.json({ error: "Invalid lesson reference." }, { status: 400 });
    }

    const isStaff = user.role === "super_admin" || user.role === "faculty";
    const isPreview = lessonData.isPreview === true;
    if (!isStaff && !isPreview) {
      const allowed = await hasPaidCourseAccess(user.uid, courseId);
      if (!allowed) {
        return NextResponse.json(
          { error: "An active paid subscription is required for this lesson." },
          { status: 403 }
        );
      }
    }

    const itemRef = db
      .collection("lessonProgress")
      .doc(user.uid)
      .collection("items")
      .doc(lessonId);

    await itemRef.set(
      {
        courseId,
        unitId,
        lessonId,
        completed,
        completedAt: completed ? FieldValue.serverTimestamp() : null,
        lastWatchedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const [totalSnap, completedSnap] = await Promise.all([
      db
        .collection("lessons")
        .where("courseId", "==", courseId)
        .where("isPublished", "==", true)
        .count()
        .get(),
      db
        .collection("lessonProgress")
        .doc(user.uid)
        .collection("items")
        .where("courseId", "==", courseId)
        .where("completed", "==", true)
        .count()
        .get(),
    ]);

    const totalLessons = totalSnap.data().count;
    const completedLessons = completedSnap.data().count;
    const completionPercent =
      totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    let xpAwarded = false;
    if (completed) {
      const xpRes = await awardXpIdempotent({
        uid: user.uid,
        eventKey: `lesson_${lessonId}`,
        sourceType: "lesson",
        sourceId: lessonId,
        points: 10,
      });
      xpAwarded = xpRes.awarded;
    }

    return NextResponse.json({
      ok: true,
      completed,
      xpAwarded,
      totalLessons,
      completedLessons,
      completionPercent,
    });
  } catch (err) {
    console.error("[api/progress/lesson POST]", err);
    return NextResponse.json(
      { error: "Unable to save lesson progress." },
      { status: 500 }
    );
  }
}

