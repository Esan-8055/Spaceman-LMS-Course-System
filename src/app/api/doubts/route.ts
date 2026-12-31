import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { doubtTicketSchema } from "@/lib/validations/operations";
import { listDoubtTickets } from "@/services/operations";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  if (user.role === "super_admin") {
    return NextResponse.json({ tickets: await listDoubtTickets() });
  }
  if (user.role === "faculty") {
    return NextResponse.json({
      tickets: await listDoubtTickets({
        courseIds: user.assignedCourseIds.length > 0 ? user.assignedCourseIds : undefined,
      }),
    });
  }
  return NextResponse.json({ tickets: await listDoubtTickets({ uid: user.uid }) });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const rate = await checkRateLimit({
    bucket: "doubt_create",
    identifier: user.uid,
    limit: 15,
    windowSeconds: 600,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many doubt tickets created. Please wait before submitting another." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = doubtTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid doubt ticket." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const ref = await getAdminDb().collection("doubtTickets").add({
      uid: user.uid,
      studentName: user.displayName,
      studentEmail: user.email,
      courseId: d.courseId,
      unitId: d.unitId || "",
      subject: d.subject,
      description: d.description,
      status: "open",
      replyCount: 0,
      createdAt: FieldValue.serverTimestamp(),
      lastReplyAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch (err) {
    console.error("[api/doubts POST]", err);
    return NextResponse.json(
      { error: "Unable to submit doubt ticket." },
      { status: 500 }
    );
  }
}

