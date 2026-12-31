import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { manualSubscriptionSchema } from "@/lib/validations/billing";
import {
  activateSubscriptionEntitlement,
  listSubscriptions,
} from "@/services/billing";
import { writeAuditLog } from "@/services/audit";

export async function GET() {
  const { errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  const subscriptions = await listSubscriptions();
  return NextResponse.json({ subscriptions });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = manualSubscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid subscription grant." },
        { status: 400 }
      );
    }

    const res = await activateSubscriptionEntitlement({
      uid: parsed.data.uid,
      planId: parsed.data.planId,
      source: "manual_admin",
    });

    await writeAuditLog({
      actorUid: user.uid,
      actorRole: user.role,
      action: "GRANT_SUBSCRIPTION",
      resourceType: "subscription",
      resourceId: res.subscriptionId,
      summary: `Manually granted plan ${parsed.data.planId} to user ${parsed.data.uid}`,
    });

    return NextResponse.json({ ok: true, ...res }, { status: 201 });
  } catch (err) {
    console.error("[api/admin/subscriptions POST]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to grant subscription." },
      { status: 500 }
    );
  }
}

