import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { unitSchema } from "@/lib/validations/courses";
import { listUnitsByCourse } from "@/services/courses";
import { writeAuditLog } from "@/services/audit";

async function syncCourseUnitCount(courseId: string) {
  const db = getAdminDb();
  const snap = await db
    .collection("units")
    .where("courseId", "==", courseId)
    .count()
    .get();
  await db.collection("courses").doc(courseId).update({
    unitCount: snap.data().count,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

function parseObjectives(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20);
}

export async function GET(request: Request) {
  const { errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId")?.trim() ?? "";
  if (!courseId) {
    return NextResponse.json({ error: "courseId is required." }, { status: 400 });
  }

  const units = await listUnitsByCourse(courseId, { publishedOnly: false });
  return NextResponse.json({ units });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = unitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid unit data." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const ref = await db.collection("units").add({
      courseId: parsed.data.courseId,
      unitNumber: parsed.data.unitNumber,
      title: parsed.data.title,
      description: parsed.data.description,
      thumbnailUrl: parsed.data.thumbnailUrl || "",
      objectives: parseObjectives(parsed.data.objectivesText),
      order: parsed.data.order,
      isPublished: parsed.data.isPublished,
      lessonCount: 0,
      createdBy: user.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await syncCourseUnitCount(parsed.data.courseId);

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_UNIT",
      resourceType: "unit",
      resourceId: ref.id,
      summary: `Created unit "${parsed.data.title}"`,
    });

    return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/units POST]", err);
    return NextResponse.json(
      { error: "Unable to create unit." },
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
      return NextResponse.json({ error: "Unit ID is required." }, { status: 400 });
    }

    const parsed = unitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid unit data." },
        { status: 400 }
      );
    }

    await getAdminDb()
      .collection("units")
      .doc(id)
      .update({
        unitNumber: parsed.data.unitNumber,
        title: parsed.data.title,
        description: parsed.data.description,
        thumbnailUrl: parsed.data.thumbnailUrl || "",
        objectives: parseObjectives(parsed.data.objectivesText),
        order: parsed.data.order,
        isPublished: parsed.data.isPublished,
        updatedAt: FieldValue.serverTimestamp(),
      });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "UPDATE_UNIT",
      resourceType: "unit",
      resourceId: id,
      summary: `Updated unit "${parsed.data.title}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/units PATCH]", err);
    return NextResponse.json(
      { error: "Unable to update unit." },
      { status: 500 }
    );
  }
}

/** Reorder units inside a course */
export async function PUT(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = (await request.json()) as { orderedIds?: unknown };
    const orderedIds = Array.isArray(body.orderedIds)
      ? body.orderedIds.filter((v): v is string => typeof v === "string" && v.length > 0)
      : [];

    if (orderedIds.length === 0) {
      return NextResponse.json({ error: "orderedIds is required." }, { status: 400 });
    }

    const db = getAdminDb();
    const batch = db.batch();
    orderedIds.forEach((unitId, idx) => {
      batch.update(db.collection("units").doc(unitId), {
        order: idx + 1,
        unitNumber: idx + 1,
        updatedAt: FieldValue.serverTimestamp(),
      });
    });
    await batch.commit();

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "REORDER_UNITS",
      resourceType: "unit",
      resourceId: orderedIds[0],
      summary: `Reordered ${orderedIds.length} units`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/units PUT]", err);
    return NextResponse.json(
      { error: "Unable to reorder units." },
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
    const courseId = searchParams.get("courseId")?.trim() ?? "";
    if (!id) {
      return NextResponse.json({ error: "Unit ID is required." }, { status: 400 });
    }

    await getAdminDb().collection("units").doc(id).delete();
    if (courseId) {
      await syncCourseUnitCount(courseId);
    }

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "DELETE_UNIT",
      resourceType: "unit",
      resourceId: id,
      summary: `Deleted unit ${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/units DELETE]", err);
    return NextResponse.json(
      { error: "Unable to delete unit." },
      { status: 500 }
    );
  }
}

