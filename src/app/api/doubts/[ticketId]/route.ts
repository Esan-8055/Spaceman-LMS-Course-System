import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { doubtReplySchema, doubtStatusSchema } from "@/lib/validations/operations";
import { toIso } from "@/services/exams";

async function canAccessTicket(
  ticket: FirebaseFirestore.DocumentData,
  user: { uid: string; role: string; assignedCourseIds: string[] }
) {
  if (user.role === "super_admin") return true;
  if (ticket.uid === user.uid) return true;
  if (user.role === "faculty") {
    return (
      user.assignedCourseIds.length === 0 ||
      user.assignedCourseIds.includes(String(ticket.courseId ?? ""))
    );
  }
  return false;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ ticketId: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const { ticketId } = await context.params;
  const db = getAdminDb();
  const ticketDoc = await db.collection("doubtTickets").doc(ticketId).get();
  if (!ticketDoc.exists) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  if (!(await canAccessTicket(ticketDoc.data()!, user))) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const msgsSnap = await ticketDoc.ref
    .collection("messages")
    .orderBy("createdAt", "asc")
    .get();

  const messages = msgsSnap.docs.map((m) => {
    const d = m.data();
    return {
      id: m.id,
      senderId: String(d.senderId ?? ""),
      senderName: String(d.senderName ?? "User"),
      senderRole: String(d.senderRole ?? "student"),
      body: String(d.body ?? ""),
      createdAtIso: toIso(d.createdAt),
    };
  });

  return NextResponse.json({ messages });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ ticketId: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const { ticketId } = await context.params;
    const body = await request.json();
    const parsed = doubtReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reply." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const ticketRef = db.collection("doubtTickets").doc(ticketId);
    const ticketDoc = await ticketRef.get();
    if (!ticketDoc.exists) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    if (!(await canAccessTicket(ticketDoc.data()!, user))) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const isStaff = user.role === "super_admin" || user.role === "faculty";
    const batch = db.batch();

    const msgRef = ticketRef.collection("messages").doc();
    batch.set(msgRef, {
      senderId: user.uid,
      senderName: user.displayName,
      senderRole: user.role,
      body: parsed.data.body,
      createdAt: FieldValue.serverTimestamp(),
    });

    const update: Record<string, unknown> = {
      replyCount: FieldValue.increment(1),
      lastReplyAt: FieldValue.serverTimestamp(),
    };
    if (isStaff && parsed.data.status) {
      update.status = parsed.data.status;
    } else if (isStaff && ticketDoc.data()?.status === "open") {
      update.status = "in_progress";
    }
    batch.update(ticketRef, update);
    await batch.commit();

    return NextResponse.json({ ok: true, id: msgRef.id }, { status: 201 });
  } catch (err) {
    console.error("[api/doubts/reply POST]", err);
    return NextResponse.json({ error: "Unable to send reply." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ ticketId: string }> }
) {
  const { user, errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const { ticketId } = await context.params;
  const body = await request.json();
  const parsed = doubtStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const ref = getAdminDb().collection("doubtTickets").doc(ticketId);
  const doc = await ref.get();
  if (!doc.exists) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }
  if (!(await canAccessTicket(doc.data()!, user))) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  await ref.update({
    status: parsed.data.status,
    lastReplyAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({ ok: true });
}

