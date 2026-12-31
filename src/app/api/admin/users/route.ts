import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import {
  createFacultySchema,
  updateUserAccessSchema,
} from "@/lib/validations/operations";
import { listUsersByRole } from "@/services/operations";
import { writeAuditLog } from "@/services/audit";

export async function GET(request: Request) {
  const { errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const roleParam = searchParams.get("role");
  const filter =
    roleParam === "student" || roleParam === "faculty" ? roleParam : "all";

  const users = await listUsersByRole(filter);
  return NextResponse.json({ users });
}

/** Create a new Faculty account securely via Admin SDK */
export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createFacultySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid faculty details." },
        { status: 400 }
      );
    }

    const { displayName, email, password, phone, assignedCourseIds } = parsed.data;
    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    const record = await adminAuth.createUser({
      email: email.toLowerCase(),
      password,
      displayName,
      emailVerified: true,
    });

    await adminAuth.setCustomUserClaims(record.uid, { role: "faculty" });

    await adminDb.collection("users").doc(record.uid).set({
      uid: record.uid,
      displayName,
      email: email.toLowerCase(),
      phone: phone || "",
      photoURL: "",
      role: "faculty",
      status: "active",
      assignedCourseIds,
      assignedUnitIds: [],
      dailyGoalMinutes: 60,
      streakCount: 0,
      longestStreak: 0,
      totalXp: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "CREATE_FACULTY",
      resourceType: "user",
      resourceId: record.uid,
      summary: `Created faculty account for ${email.toLowerCase()}`,
    });

    return NextResponse.json({ ok: true, uid: record.uid }, { status: 201 });
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code: unknown }).code)
        : "";
    if (code === "auth/email-already-exists") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    console.error("[api/admin/users POST]", err);
    return NextResponse.json(
      { error: "Unable to create faculty account." },
      { status: 500 }
    );
  }
}

/** Update user account status (active/suspended) or faculty assigned courses */
export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = updateUserAccessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
        { status: 400 }
      );
    }

    const { uid, status, assignedCourseIds } = parsed.data;
    if (uid === user.uid && status === "suspended") {
      return NextResponse.json(
        { error: "You cannot suspend your own Super Admin account." },
        { status: 400 }
      );
    }

    const update: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (status) {
      update.status = status;
      await getAdminAuth().updateUser(uid, { disabled: status === "suspended" });
      if (status === "suspended") {
        await getAdminAuth().revokeRefreshTokens(uid);
      }
    }
    if (assignedCourseIds) {
      update.assignedCourseIds = assignedCourseIds;
    }

    await getAdminDb().collection("users").doc(uid).update(update);

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: status ? "UPDATE_USER_STATUS" : "UPDATE_FACULTY_ASSIGNMENTS",
      resourceType: "user",
      resourceId: uid,
      summary: status
        ? `Set user ${uid} status to ${status}`
        : `Updated assigned courses for ${uid}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/users PATCH]", err);
    return NextResponse.json(
      { error: "Unable to update user." },
      { status: 500 }
    );
  }
}

