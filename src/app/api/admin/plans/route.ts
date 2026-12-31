import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { subscriptionPlanSchema } from "@/lib/validations/billing";
import { listSubscriptionPlans } from "@/services/billing";
import { writeAuditLog } from "@/services/audit";

export async function GET() {
  const { errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  const plans = await listSubscriptionPlans({ activeOnly: false });
  return NextResponse.json({ plans });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = subscriptionPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid plan data." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const permissions = d.permissionsText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const ref = await getAdminDb().collection("subscriptionPlans").add({
    name: d.name,
    description: d.description,
    priceInPaise: Math.round(d.priceInRupees * 100),
    currency: "INR",
    durationDays: d.durationDays,
    includedCourseIds: d.includedCourseIds,
    permissions,
    isActive: d.isActive,
    order: d.order,
    createdBy: user.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    actorUid: user.uid,
    actorRole: user.role,
    action: "CREATE_PLAN",
    resourceType: "subscriptionPlan",
    resourceId: ref.id,
    summary: `Created subscription plan "${d.name}" (₹${d.priceInRupees} / ${d.durationDays}d)`,
  });

  return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  const body = (await request.json()) as { id?: string } & Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    return NextResponse.json({ error: "Plan ID is required." }, { status: 400 });
  }

  const parsed = subscriptionPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid plan data." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const permissions = d.permissionsText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  await getAdminDb()
    .collection("subscriptionPlans")
    .doc(id)
    .update({
      name: d.name,
      description: d.description,
      priceInPaise: Math.round(d.priceInRupees * 100),
      durationDays: d.durationDays,
      includedCourseIds: d.includedCourseIds,
      permissions,
      isActive: d.isActive,
      order: d.order,
      updatedAt: FieldValue.serverTimestamp(),
    });

  await writeAuditLog({
    actorUid: user.uid,
    actorRole: user.role,
    action: "UPDATE_PLAN",
    resourceType: "subscriptionPlan",
    resourceId: id,
    summary: `Updated plan "${d.name}"`,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "Plan ID is required." }, { status: 400 });
  }

  await getAdminDb().collection("subscriptionPlans").doc(id).delete();
  await writeAuditLog({
    actorUid: user.uid,
    actorRole: user.role,
    action: "DELETE_PLAN",
    resourceType: "subscriptionPlan",
    resourceId: id,
    summary: `Deleted plan ${id}`,
  });

  return NextResponse.json({ ok: true });
}

