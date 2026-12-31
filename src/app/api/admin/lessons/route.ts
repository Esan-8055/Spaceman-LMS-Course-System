import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { lessonSchema } from "@/lib/validations/courses";
import { listLessonsByCourse } from "@/services/courses";
import { extractYouTubeVideoId } from "@/lib/utils";
import { writeAuditLog } from "@/services/audit";

async function syncUnitLessonCount(unitId: string) {
  const db = getAdminDb();
  const snap = await db
    .collection("lessons")
    .where("unitId", "==", unitId)
    .count()
    .get();
  await db.collection("units").doc(unitId).update({
    lessonCount: snap.data().count,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

export async function GET(request: Request) {
  const { errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId")?.trim() ?? "";
  if (!courseId) {
    return NextResponse.json({ error: "courseId is required." }, { status: 400 });
  }

  const lessons = await listLessonsByCourse(courseId, { publishedOnly: false });
  return NextResponse.json({ lessons });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = lessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid lesson data." },
        { status: 400 }
      );
    }

    const youtubeVideoId = parsed.data.youtubeUrl
      ? extractYouTubeVideoId(parsed.data.youtubeUrl) ?? ""
      : "";

    const pdfAttachments = parsed.data.pdfNotesUrl
      ? [
          {
            label: parsed.data.pdfNotesLabel || "Lecture Notes PDF",
            filePath: parsed.data.pdfNotesUrl,
          },
        ]
      : [];

    const db = getAdminDb();
    const ref = await db.collection("lessons").add({
      courseId: parsed.data.courseId,
      unitId: parsed.data.unitId,
      title: parsed.data.title,
      description: parsed.data.description,
      youtubeVideoId,
      durationSeconds: parsed.data.durationMinutes * 60,
      pdfAttachments,
      order: parsed.data.order,
      isPublished: parsed.data.isPublished,
      isPreview: parsed.data.isPreview,
      createdBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await syncUnitLessonCount(parsed.data.unitId);

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_LESSON",
      resourceType: "lesson",
      resourceId: ref.id,
      summary: `Created lesson "${parsed.data.title}"`,
    });

    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/lessons POST]", err);
    return NextResponse.json(
      { error: "Unable to create lesson." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = (await request.json()) as { id?: string } & Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Lesson ID is required." }, { status: 400 });
    }

    const parsed = lessonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid lesson data." },
        { status: 400 }
      );
    }

    const youtubeVideoId = parsed.data.youtubeUrl
      ? extractYouTubeVideoId(parsed.data.youtubeUrl) ?? ""
      : "";

    const pdfAttachments = parsed.data.pdfNotesUrl
      ? [
          {
            label: parsed.data.pdfNotesLabel || "Lecture Notes PDF",
            filePath: parsed.data.pdfNotesUrl,
          },
        ]
      : [];

    await getAdminDb()
      .collection("lessons")
      .doc(id)
      .update({
        unitId: parsed.data.unitId,
        title: parsed.data.title,
        description: parsed.data.description,
        youtubeVideoId,
        durationSeconds: parsed.data.durationMinutes * 60,
        pdfAttachments,
        order: parsed.data.order,
        isPublished: parsed.data.isPublished,
        isPreview: parsed.data.isPreview,
        updatedAt: FieldValue.serverTimestamp(),
      });

    await syncUnitLessonCount(parsed.data.unitId);

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "UPDATE_LESSON",
      resourceType: "lesson",
      resourceId: id,
      summary: `Updated lesson "${parsed.data.title}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/lessons PATCH]", err);
    return NextResponse.json(
      { error: "Unable to update lesson." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() ?? "";
    const unitId = searchParams.get("unitId")?.trim() ?? "";
    if (!id) {
      return NextResponse.json({ error: "Lesson ID is required." }, { status: 400 });
    }

    await getAdminDb().collection("lessons").doc(id).delete();
    if (unitId) {
      await syncUnitLessonCount(unitId);
    }

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "DELETE_LESSON",
      resourceType: "lesson",
      resourceId: id,
      summary: `Deleted lesson ${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/lessons DELETE]", err);
    return NextResponse.json(
      { error: "Unable to delete lesson." },
      { status: 500 }
    );
  }
}

