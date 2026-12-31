import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { writeAuditLog } from "@/services/audit";

/**
 * Safely initializes the "CSIR-NET Life Sciences" course shell with 14 empty,
 * admin-editable unit slots (NO invented syllabus names or fake lesson titles).
 * Idempotent: refuses to duplicate if the course slug already exists.
 */
export async function POST() {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getAdminDb();
    const existing = await db
      .collection("courses")
      .where("slug", "==", "csir-net-life-sciences")
      .limit(1)
      .get();

    if (!existing.empty) {
      return NextResponse.json(
        {
          error:
            "CSIR-NET Life Sciences course already exists. Open Units to customize all 14 units.",
          courseId: existing.docs[0].id,
        },
        { status: 409 }
      );
    }

    const courseRef = db.collection("courses").doc();
    const batch = db.batch();

    batch.set(courseRef, {
      title: "CSIR-NET Life Sciences",
      slug: "csir-net-life-sciences",
      description:
        "14-unit structured preparation course for CSIR-NET Life Sciences. Enter official unit titles, learning objectives, video lessons, PDF notes, and unit quizzes from the Admin Console.",
      examCategory: "CSIR-NET Life Sciences",
      thumbnailUrl: "",
      isPublished: true,
      unitCount: 14,
      order: 1,
      createdBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    for (let i = 1; i <= 14; i++) {
      const unitRef = db.collection("units").doc();
      batch.set(unitRef, {
        courseId: courseRef.id,
        unitNumber: i,
        title: `Unit ${String(i).padStart(2, "0")}`,
        description: "",
        thumbnailUrl: "",
        objectives: [],
        order: i,
        isPublished: true,
        lessonCount: 0,
        createdBy: user.uid,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "BOOTSTRAP_CSIR_NET_COURSE",
      resourceType: "course",
      resourceId: courseRef.id,
      summary: "Initialized CSIR-NET Life Sciences course with 14 editable unit slots",
    });

    return NextResponse.json(
      { ok: true, courseId: courseRef.id, unitCount: 14 },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/admin/courses/bootstrap-csir POST]", err);
    return NextResponse.json(
      { error: "Unable to initialize course." },
      { status: 500 }
    );
  }
}

