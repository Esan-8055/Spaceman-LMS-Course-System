import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { activateSubscriptionEntitlement } from "@/services/billing";

/**
 * Razorpay Server-to-Server Webhook Handler.
 * - Verifies HMAC-SHA256 x-razorpay-signature on raw body.
 * - Deduplicates repeated webhook deliveries via paymentWebhookEvents/{eventId}.
 * - Only activates entitlements on verified payment.captured / order.paid events.
 */
export async function POST(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ error: "Server unconfigured." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!verifyRazorpayWebhookSignature({ rawBody, signature })) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const eventId =
    request.headers.get("x-razorpay-event-id") ||
    createHash("sha256").update(rawBody).digest("hex");

  const db = getAdminDb();
  const eventRef = db.collection("paymentWebhookEvents").doc(eventId);
  const existing = await eventRef.get();
  if (existing.exists) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; status?: string } };
    };
  };

  await eventRef.set({
    eventType: payload.event ?? "unknown",
    receivedAt: FieldValue.serverTimestamp(),
    payloadHash: createHash("sha256").update(rawBody).digest("hex"),
    processed: false,
  });

  if (payload.event === "payment.captured" || payload.event === "order.paid") {
    const entity = payload.payload?.payment?.entity;
    const orderId = entity?.order_id;
    const paymentId = entity?.id ?? "";
    if (orderId) {
      const payRef = db.collection("payments").doc(orderId);
      const payDoc = await payRef.get();
      if (payDoc.exists && payDoc.data()?.status !== "paid") {
        const pay = payDoc.data()!;
        await payRef.update({
          razorpayPaymentId: paymentId,
          status: "paid",
          verifiedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
        await activateSubscriptionEntitlement({
          uid: String(pay.uid),
          planId: String(pay.planId),
          source: "razorpay_webhook",
          paymentId: orderId,
        });
      }
    }
  }

  await eventRef.update({ processed: true });
  return NextResponse.json({ ok: true });
}

