import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { announcementSchema } from "@/lib/validations/operations";
import { listAnnouncements } from "@/services/operations";
import { writeAuditLog } from "@/services/audit";

export async function GET() {
  const { errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const announcements = await listAnnouncements();
  return NextResponse.json({ announcements });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = announcementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid announcement." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const ref = await getAdminDb().collection("announcements").add({
      title: d.title,
      body: d.body,
      priority: d.priority,
      pinned: d.pinned,
      courseId: d.courseId || "",
      publishedAt: FieldValue.serverTimestamp(),
      expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
      createdBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_ANNOUNCEMENT",
      resourceType: "announcement",
      resourceId: ref.id,
      summary: `Published announcement "${d.title}"`,
    });

    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/announcements POST]", err);
    return NextResponse.json(
      { error: "Unable to publish announcement." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "ID is required." }, { status: 400 });
  }

  await getAdminDb().collection("announcements").doc(id).delete();
  await writeAuditLog({
    actorUid: user.uid,
    actorRole: user.role,
    action: "DELETE_ANNOUNCEMENT",
    resourceType: "announcement",
    resourceId: id,
    summary: `Deleted announcement ${id}`,
  });

  return NextResponse.json({ ok: true });
}

