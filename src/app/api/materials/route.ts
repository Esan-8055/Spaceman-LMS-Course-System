import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { studyMaterialSchema } from "@/lib/validations/operations";
import { listStudyMaterials } from "@/services/operations";
import { writeAuditLog } from "@/services/audit";

export async function GET() {
  const { user, errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const courseIds =
    user.role === "faculty" ? user.assignedCourseIds : undefined;
  const materials = await listStudyMaterials({
    publishedOnly: false,
    courseIds,
  });
  return NextResponse.json({ materials });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = studyMaterialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid material data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (
      user.role === "faculty" &&
      user.assignedCourseIds.length > 0 &&
      !user.assignedCourseIds.includes(d.courseId)
    ) {
      return NextResponse.json(
        { error: "You are not assigned to this course." },
        { status: 403 }
      );
    }

    const ref = await getAdminDb().collection("studyMaterials").add({
      courseId: d.courseId,
      unitId: d.unitId || "",
      topicTag: d.topicTag || "",
      title: d.title,
      description: d.description,
      fileUrl: d.fileUrl,
      fileSize: d.fileSize,
      mimeType: "application/pdf",
      downloadable: d.downloadable,
      isPublished: d.isPublished,
      uploadedBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_MATERIAL",
      resourceType: "studyMaterial",
      resourceId: ref.id,
      summary: `Uploaded study material "${d.title}"`,
    });

    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch (err) {
    console.error("[api/materials POST]", err);
    return NextResponse.json(
      { error: "Unable to save study material." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "ID is required." }, { status: 400 });
  }

  const db = getAdminDb();
  const doc = await db.collection("studyMaterials").doc(id).get();
  if (!doc.exists) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (
    user.role === "faculty" &&
    user.assignedCourseIds.length > 0 &&
    !user.assignedCourseIds.includes(String(doc.data()?.courseId ?? ""))
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  await doc.ref.delete();
  await writeAuditLog({
    actorUid: user.uid,
    actorRole: user.role,
    action: "DELETE_MATERIAL",
    resourceType: "studyMaterial",
    resourceId: id,
    summary: `Deleted study material ${id}`,
  });

  return NextResponse.json({ ok: true });
}

