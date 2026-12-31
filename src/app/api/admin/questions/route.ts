import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { questionSchema } from "@/lib/validations/exams";
import { listAdminQuestions } from "@/services/exams";
import { writeAuditLog } from "@/services/audit";

export async function GET(request: Request) {
  const { errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId")?.trim() || undefined;
  const unitId = searchParams.get("unitId")?.trim() || undefined;

  const questions = await listAdminQuestions({ courseId, unitId });
  return NextResponse.json({ questions });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = questionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid question data." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = getAdminDb();
    const qRef = db.collection("questions").doc();
    const kRef = db.collection("questionKeys").doc(qRef.id);

    const batch = db.batch();
    // Public/student-safe question doc (NO answer key or explanation!)
    batch.set(qRef, {
      courseId: data.courseId,
      unitId: data.unitId || "",
      topicTag: data.topicTag || "",
      examPart: data.examPart,
      type: data.type,
      prompt: data.prompt,
      options: data.options,
      difficulty: data.difficulty,
      defaultMarks: data.defaultMarks,
      defaultNegativeMarks: data.defaultNegativeMarks,
      isPyq: data.isPyq,
      pyqYear: data.pyqYear ?? null,
      status: "published",
      createdBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Strictly server-only answer key doc (Firestore rules: allow read, write: if false)
    batch.set(kRef, {
      correctOptionIds: data.correctOptionIds,
      explanation: data.explanation || "",
      referenceLessonId: data.referenceLessonId || "",
      updatedBy: user.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    await batch.commit();

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_QUESTION",
      resourceType: "question",
      resourceId: qRef.id,
      summary: `Created ${data.type} question (Part ${data.examPart})`,
    });

    return NextResponse.json({ ok: true, id: qRef.id }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/questions POST]", err);
    return NextResponse.json(
      { error: "Unable to create question." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  try {
    const body = (await request.json()) as { id?: string } & Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Question ID is required." }, { status: 400 });
    }

    const parsed = questionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid question data." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = getAdminDb();
    const batch = db.batch();

    batch.update(db.collection("questions").doc(id), {
      courseId: data.courseId,
      unitId: data.unitId || "",
      topicTag: data.topicTag || "",
      examPart: data.examPart,
      type: data.type,
      prompt: data.prompt,
      options: data.options,
      difficulty: data.difficulty,
      defaultMarks: data.defaultMarks,
      defaultNegativeMarks: data.defaultNegativeMarks,
      isPyq: data.isPyq,
      pyqYear: data.pyqYear ?? null,
      updatedAt: FieldValue.serverTimestamp(),
    });

    batch.set(
      db.collection("questionKeys").doc(id),
      {
        correctOptionIds: data.correctOptionIds,
        explanation: data.explanation || "",
        referenceLessonId: data.referenceLessonId || "",
        updatedBy: user.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "UPDATE_QUESTION",
      resourceType: "question",
      resourceId: id,
      summary: `Updated question ${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/questions PATCH]", err);
    return NextResponse.json(
      { error: "Unable to update question." },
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
    if (!id) {
      return NextResponse.json({ error: "Question ID is required." }, { status: 400 });
    }

    const db = getAdminDb();
    const batch = db.batch();
    batch.delete(db.collection("questions").doc(id));
    batch.delete(db.collection("questionKeys").doc(id));
    await batch.commit();

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "DELETE_QUESTION",
      resourceType: "question",
      resourceId: id,
      summary: `Deleted question ${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/questions DELETE]", err);
    return NextResponse.json(
      { error: "Unable to delete question." },
      { status: 500 }
    );
  }
}

