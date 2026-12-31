import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { examSchema, type ExamSectionRule } from "@/lib/validations/exams";
import { listExams } from "@/services/exams";
import { writeAuditLog } from "@/services/audit";
import type { ExamPart } from "@/types/lms";

async function syncExamItems(
  examId: string,
  questionIds: string[],
  sections: ExamSectionRule[]
): Promise<{ totalQuestions: number; totalMarks: number }> {
  const db = getAdminDb();
  const itemsCol = db.collection("exams").doc(examId).collection("items");

  const existingItems = await itemsCol.get();
  const delBatch = db.batch();
  existingItems.docs.forEach((doc) => delBatch.delete(doc.ref));
  if (!existingItems.empty) await delBatch.commit();

  const uniqueIds = Array.from(new Set(questionIds)).slice(0, 250);
  if (uniqueIds.length === 0) {
    return { totalQuestions: 0, totalMarks: 0 };
  }

  const qRefs = uniqueIds.map((id) => db.collection("questions").doc(id));
  const qSnaps = await db.getAll(...qRefs);
  const secMap = new Map<ExamPart, ExamSectionRule>();
  for (const s of sections) secMap.set(s.key, s);

  const writeBatch = db.batch();
  const sectionCounts = new Map<ExamPart, number>();
  const sectionUnitMarks = new Map<ExamPart, number>();
  let order = 1;
  let unCappedTotal = 0;

  for (const snap of qSnaps) {
    if (!snap.exists) continue;
    const d = snap.data()!;
    const sectionKey = ((d.examPart as ExamPart) ?? "general");
    const rule = secMap.get(sectionKey);
    const marks = rule?.marksPerQuestion ?? Number(d.defaultMarks ?? 2);
    const negativeMarks =
      rule?.negativeMarksPerQuestion ?? Number(d.defaultNegativeMarks ?? 0.5);

    writeBatch.set(itemsCol.doc(snap.id), {
      questionId: snap.id,
      sectionKey,
      order: order++,
      marks,
      negativeMarks,
    });

    sectionCounts.set(sectionKey, (sectionCounts.get(sectionKey) ?? 0) + 1);
    sectionUnitMarks.set(sectionKey, marks);
    unCappedTotal += marks;
  }

  await writeBatch.commit();

  let totalMarks = 0;
  if (sections.length > 0) {
    for (const [secKey, count] of sectionCounts.entries()) {
      const rule = secMap.get(secKey);
      const unitMarks = sectionUnitMarks.get(secKey) ?? 2;
      const cappedCount =
        rule?.maxAttemptCount && rule.maxAttemptCount > 0
          ? Math.min(count, rule.maxAttemptCount)
          : count;
      totalMarks += cappedCount * unitMarks;
    }
  } else {
    totalMarks = unCappedTotal;
  }

  return {
    totalQuestions: order - 1,
    totalMarks: Math.round(totalMarks * 100) / 100,
  };
}

function parseOptionalDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function GET() {
  const { errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const exams = await listExams({ publishedOnly: false });
  return NextResponse.json({ exams });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = examSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid exam data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getAdminDb();
    const ref = db.collection("exams").doc();

    const startDate = parseOptionalDate(d.startAt);
    const endDate = parseOptionalDate(d.endAt);

    if (startDate && endDate && endDate <= startDate) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    await ref.set({
      courseId: d.courseId,
      unitId: d.unitId || "",
      title: d.title,
      description: d.description,
      examType: d.examType,
      durationMinutes: d.durationMinutes,
      useNegativeMarking: d.useNegativeMarking,
      startAt: startDate,
      endAt: endDate,
      maxAttempts: d.maxAttempts,
      instructions: d.instructions,
      showAnswersAfterSubmit: d.showAnswersAfterSubmit,
      isPublished: d.isPublished,
      sections: d.sections,
      questionIds: d.questionIds,
      totalQuestions: 0,
      totalMarks: 0,
      createdBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const stats = await syncExamItems(ref.id, d.questionIds, d.sections);
    await ref.update(stats);

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_EXAM",
      resourceType: "exam",
      resourceId: ref.id,
      summary: `Created exam "${d.title}" (${stats.totalQuestions} questions, ${stats.totalMarks} marks)`,
    });

    return NextResponse.json({ ok: true, id: ref.id, ...stats }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/exams POST]", err);
    return NextResponse.json(
      { error: "Unable to create examination." },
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
      return NextResponse.json({ error: "Exam ID is required." }, { status: 400 });
    }

    const parsed = examSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid exam data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const startDate = parseOptionalDate(d.startAt);
    const endDate = parseOptionalDate(d.endAt);
    if (startDate && endDate && endDate <= startDate) {
      return NextResponse.json(
        { error: "End time must be after start time." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const ref = db.collection("exams").doc(id);
    const stats = await syncExamItems(id, d.questionIds, d.sections);

    await ref.update({
      courseId: d.courseId,
      unitId: d.unitId || "",
      title: d.title,
      description: d.description,
      examType: d.examType,
      durationMinutes: d.durationMinutes,
      useNegativeMarking: d.useNegativeMarking,
      startAt: startDate,
      endAt: endDate,
      maxAttempts: d.maxAttempts,
      instructions: d.instructions,
      showAnswersAfterSubmit: d.showAnswersAfterSubmit,
      isPublished: d.isPublished,
      sections: d.sections,
      questionIds: d.questionIds,
      ...stats,
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "UPDATE_EXAM",
      resourceType: "exam",
      resourceId: id,
      summary: `Updated exam "${d.title}"`,
    });

    return NextResponse.json({ ok: true, ...stats });
  } catch (err) {
    console.error("[api/admin/exams PATCH]", err);
    return NextResponse.json(
      { error: "Unable to update examination." },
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
      return NextResponse.json({ error: "Exam ID is required." }, { status: 400 });
    }

    const db = getAdminDb();
    const itemsSnap = await db.collection("exams").doc(id).collection("items").get();
    const batch = db.batch();
    itemsSnap.docs.forEach((doc) => batch.delete(doc.ref));
    batch.delete(db.collection("exams").doc(id));
    await batch.commit();

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "DELETE_EXAM",
      resourceType: "exam",
      resourceId: id,
      summary: `Deleted exam ${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/exams DELETE]", err);
    return NextResponse.json(
      { error: "Unable to delete examination." },
      { status: 500 }
    );
  }
}

