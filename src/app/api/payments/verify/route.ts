import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminDb } from "@/lib/firebase/admin";
import { verifyPaymentSchema } from "@/lib/validations/billing";
import { verifyRazorpayPaymentSignature } from "@/lib/payments/razorpay";
import { activateSubscriptionEntitlement } from "@/services/billing";

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = verifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    const valid = verifyRazorpayPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const payRef = db.collection("payments").doc(razorpay_order_id);
    const payDoc = await payRef.get();
    if (!payDoc.exists) {
      return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
    }
    const pay = payDoc.data()!;
    if (pay.uid !== user.uid) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (pay.status === "paid") {
      return NextResponse.json({ ok: true, alreadyProcessed: true });
    }

    await payRef.update({
      razorpayPaymentId: razorpay_payment_id,
      status: "paid",
      verifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await activateSubscriptionEntitlement({
      uid: user.uid,
      planId: String(pay.planId),
      source: "razorpay_verified",
      paymentId: razorpay_order_id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/payments/verify POST]", err);
    return NextResponse.json(
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}

