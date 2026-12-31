import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { decryptRouteToken, encryptRouteToken } from "@/lib/security/route-token";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { toIso } from "@/services/exams";

/**
 * Starts (or resumes an unexpired in-progress) examination attempt.
 * Strictly enforces exam published state, start/end window, and maxAttempts server-side.
 * NEVER returns answer keys or explanations.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const rate = await checkRateLimit({
    bucket: "exam_start",
    identifier: user.uid,
    limit: 30,
    windowSeconds: 300,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many exam start requests. Please wait." },
      { status: 429 }
    );
  }

  try {
    const { token } = await context.params;
    const payload = decryptRouteToken<{ type: string; id: string }>(token);
    if (!payload || payload.type !== "exam" || !payload.id) {
      return NextResponse.json({ error: "Invalid exam link." }, { status: 400 });
    }

    const db = getAdminDb();
    const examRef = db.collection("exams").doc(payload.id);
    const examDoc = await examRef.get();
    if (!examDoc.exists) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    const exam = examDoc.data()!;
    const isStaff = user.role === "super_admin" || user.role === "faculty";

    if (!isStaff && exam.isPublished !== true) {
      return NextResponse.json(
        { error: "This examination is not published." },
        { status: 403 }
      );
    }

    const nowMs = Date.now();
    const startIso = toIso(exam.startAt);
    const endIso = toIso(exam.endAt);
    const startMs = startIso ? new Date(startIso).getTime() : 0;
    const endMs = endIso ? new Date(endIso).getTime() : Number.MAX_SAFE_INTEGER;

    if (!isStaff && nowMs < startMs) {
      return NextResponse.json(
        { error: "This examination has not started yet." },
        { status: 403 }
      );
    }
    if (!isStaff && nowMs > endMs) {
      return NextResponse.json(
        { error: "The examination window has closed." },
        { status: 403 }
      );
    }

    // Check existing attempts for this student
    const existingSnap = await db
      .collection("examAttempts")
      .where("uid", "==", user.uid)
      .where("examId", "==", examDoc.id)
      .get();

    // Reuse unexpired in_progress attempt
    for (const ad of existingSnap.docs) {
      const a = ad.data();
      const expIso = toIso(a.expiresAt);
      const expMs = expIso ? new Date(expIso).getTime() : 0;
      if (a.status === "in_progress" && expMs > nowMs) {
        const attemptToken = encryptRouteToken({
          type: "attempt",
          id: ad.id,
          examId: examDoc.id,
        });
        return NextResponse.json({ ok: true, attemptToken, resumed: true });
      }
    }

    const maxAttempts = Number(exam.maxAttempts ?? 1);
    if (!isStaff && existingSnap.size >= maxAttempts) {
      return NextResponse.json(
        { error: `Maximum attempts (${maxAttempts}) reached for this exam.` },
        { status: 403 }
      );
    }

    const itemsSnap = await examRef.collection("items").orderBy("order", "asc").get();
    if (itemsSnap.empty) {
      return NextResponse.json(
        { error: "This examination has no questions configured yet." },
        { status: 400 }
      );
    }

    const durationMs = Math.max(1, Number(exam.durationMinutes ?? 60)) * 60 * 1000;
    const expiresAtMs = Math.min(nowMs + durationMs, endMs);

    const attemptRef = db.collection("examAttempts").doc();
    await attemptRef.set({
      examId: examDoc.id,
      courseId: String(exam.courseId ?? ""),
      uid: user.uid,
      attemptNumber: existingSnap.size + 1,
      status: "in_progress",
      startedAt: new Date(nowMs),
      expiresAt: new Date(expiresAtMs),
      submittedAt: null,
      questionOrder: itemsSnap.docs.map((d) => d.id),
      answers: {},
      resultId: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const attemptToken = encryptRouteToken({
      type: "attempt",
      id: attemptRef.id,
      examId: examDoc.id,
    });

    return NextResponse.json({ ok: true, attemptToken, resumed: false }, { status: 201 });
  } catch (err) {
    console.error("[api/exams/start POST]", err);
    return NextResponse.json(
      { error: "Unable to start examination." },
      { status: 500 }
    );
  }
}

