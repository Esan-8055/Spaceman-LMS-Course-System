import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { createOrderSchema } from "@/lib/validations/billing";
import { createRazorpayOrder, isRazorpayEnabled } from "@/lib/payments/razorpay";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  if (!isRazorpayEnabled()) {
    return NextResponse.json(
      {
        error:
          "Razorpay payments are not enabled yet. Configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and NEXT_PUBLIC_RAZORPAY_ENABLED=true first.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
    }

    const db = getAdminDb();
    const planDoc = await db.collection("subscriptionPlans").doc(parsed.data.planId).get();
    if (!planDoc.exists || planDoc.data()?.isActive !== true) {
      return NextResponse.json({ error: "Plan not available." }, { status: 404 });
    }

    const plan = planDoc.data()!;
    // Fetch authoritative price strictly from Firestore — NEVER trust client price!
    const amountInPaise = Number(plan.priceInPaise ?? 0);
    if (amountInPaise <= 0) {
      return NextResponse.json(
        { error: "This plan cannot be purchased online." },
        { status: 400 }
      );
    }

    const order = await createRazorpayOrder({
      amountInPaise,
      currency: String(plan.currency ?? "INR"),
      receipt: `sa_${user.uid.slice(0, 8)}_${Date.now()}`,
      notes: { uid: user.uid, planId: planDoc.id },
    });

    await db.collection("payments").doc(order.id).set({
      uid: user.uid,
      planId: planDoc.id,
      planName: String(plan.name ?? "Plan"),
      amountInPaise,
      currency: order.currency,
      provider: "razorpay",
      razorpayOrderId: order.id,
      razorpayPaymentId: "",
      status: "created",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("[api/payments/create-order POST]", err);
    return NextResponse.json(
      { error: "Unable to create payment order." },
      { status: 500 }
    );
  }
}

