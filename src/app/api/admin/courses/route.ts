import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { courseSchema } from "@/lib/validations/courses";
import { listCourses, slugifyCourseTitle } from "@/services/courses";
import { writeAuditLog } from "@/services/audit";

export async function GET() {
  const { errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const courses = await listCourses({ publishedOnly: false });
  return NextResponse.json({ courses });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = courseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid course data." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const docRef = await db.collection("courses").add({
      title: parsed.data.title,
      slug: slugifyCourseTitle(parsed.data.title),
      description: parsed.data.description,
      examCategory: parsed.data.examCategory,
      thumbnailUrl: parsed.data.thumbnailUrl || "",
      isPublished: parsed.data.isPublished,
      order: parsed.data.order,
      unitCount: 0,
      createdBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_COURSE",
      resourceType: "course",
      resourceId: docRef.id,
      summary: `Created course "${parsed.data.title}"`,
    });

    return NextResponse.json({ ok: true, id: docRef.id }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/courses POST]", err);
    return NextResponse.json(
      { error: "Unable to create course." },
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
      return NextResponse.json({ error: "Course ID is required." }, { status: 400 });
    }

    const parsed = courseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid course data." },
        { status: 400 }
      );
    }

    await getAdminDb()
      .collection("courses")
      .doc(id)
      .update({
        title: parsed.data.title,
        slug: slugifyCourseTitle(parsed.data.title),
        description: parsed.data.description,
        examCategory: parsed.data.examCategory,
        thumbnailUrl: parsed.data.thumbnailUrl || "",
        isPublished: parsed.data.isPublished,
        order: parsed.data.order,
        updatedAt: FieldValue.serverTimestamp(),
      });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "UPDATE_COURSE",
      resourceType: "course",
      resourceId: id,
      summary: `Updated course "${parsed.data.title}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/courses PATCH]", err);
    return NextResponse.json(
      { error: "Unable to update course." },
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
      return NextResponse.json({ error: "Course ID is required." }, { status: 400 });
    }

    const db = getAdminDb();
    await db.collection("courses").doc(id).delete();

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "DELETE_COURSE",
      resourceType: "course",
      resourceId: id,
      summary: `Deleted course ${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/courses DELETE]", err);
    return NextResponse.json(
      { error: "Unable to delete course." },
      { status: 500 }
    );
  }
}

