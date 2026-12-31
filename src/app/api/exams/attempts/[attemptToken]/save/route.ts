import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { decryptRouteToken } from "@/lib/security/route-token";
import { saveAttemptAnswerSchema } from "@/lib/validations/exams";
import { toIso } from "@/services/exams";

const GRACE_WINDOW_MS = 10_000;

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptToken: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const { attemptToken } = await context.params;
    const payload = decryptRouteToken<{ type: string; id: string; examId: string }>(
      attemptToken
    );
    if (!payload || payload.type !== "attempt" || !payload.id) {
      return NextResponse.json({ error: "Invalid attempt token." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = saveAttemptAnswerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid answer payload." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const attemptRef = db.collection("examAttempts").doc(payload.id);
    const attemptDoc = await attemptRef.get();
    if (!attemptDoc.exists) {
      return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
    }

    const attempt = attemptDoc.data()!;
    if (attempt.uid !== user.uid) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    if (attempt.status !== "in_progress") {
      return NextResponse.json(
        { error: "This exam attempt has already been submitted." },
        { status: 409 }
      );
    }

    const expIso = toIso(attempt.expiresAt);
    const expMs = expIso ? new Date(expIso).getTime() : 0;
    if (Date.now() > expMs + GRACE_WINDOW_MS) {
      return NextResponse.json(
        { error: "Exam time has expired.", expired: true },
        { status: 409 }
      );
    }

    const order: string[] = Array.isArray(attempt.questionOrder)
      ? attempt.questionOrder
      : [];
    if (!order.includes(parsed.data.questionId)) {
      return NextResponse.json(
        { error: "Question does not belong to this attempt." },
        { status: 400 }
      );
    }

    const key = `answers.${parsed.data.questionId}`;
    await attemptRef.update({
      [key]: {
        selectedOptionIds: Array.from(new Set(parsed.data.selectedOptionIds)),
        markedForReview: parsed.data.markedForReview,
        visited: parsed.data.visited,
        timeSpentSeconds: parsed.data.timeSpentSeconds,
        answeredAtMs: Date.now(),
      },
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/exams/attempts/save POST]", err);
    return NextResponse.json(
      { error: "Unable to save response." },
      { status: 500 }
    );
  }
}

