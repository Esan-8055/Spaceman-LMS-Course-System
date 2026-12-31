import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { toIso } from "@/services/exams";

export interface SubscriptionPlanDTO {
  id: string;
  name: string;
  description: string;
  priceInPaise: number;
  currency: string;
  durationDays: number;
  includedCourseIds: string[];
  permissions: string[];
  isActive: boolean;
  order: number;
}

export interface SubscriptionDTO {
  id: string;
  uid: string;
  studentEmail?: string;
  planId: string;
  planName: string;
  status: "active" | "expired" | "cancelled";
  source: string;
  startAtIso: string | null;
  endAtIso: string | null;
}

export interface PaymentDTO {
  id: string;
  uid: string;
  planId: string;
  planName: string;
  amountInPaise: number;
  currency: string;
  provider: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  status: string;
  createdAtIso: string | null;
}

export async function listSubscriptionPlans(options?: {
  activeOnly?: boolean;
}): Promise<SubscriptionPlanDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = options?.activeOnly
    ? await db.collection("subscriptionPlans").where("isActive", "==", true).get()
    : await db.collection("subscriptionPlans").get();

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        name: String(d.name ?? ""),
        description: String(d.description ?? ""),
        priceInPaise: Number(d.priceInPaise ?? 0),
        currency: String(d.currency ?? "INR"),
        durationDays: Number(d.durationDays ?? 30),
        includedCourseIds: Array.isArray(d.includedCourseIds)
          ? d.includedCourseIds.map((id) => String(id))
          : [],
        permissions: Array.isArray(d.permissions)
          ? d.permissions.map((p) => String(p))
          : [],
        isActive: d.isActive !== false,
        order: Number(d.order ?? 1),
      };
    })
    .sort((a, b) => a.order - b.order || a.priceInPaise - b.priceInPaise);
}

/**
 * Grants/extends subscription entitlement + courseEnrollments atomically.
 * Called strictly by Super Admin manual grant OR after verified Razorpay signature/webhook.
 */
export async function activateSubscriptionEntitlement(params: {
  uid: string;
  planId: string;
  source: "manual_admin" | "razorpay_verified" | "razorpay_webhook";
  paymentId?: string;
}): Promise<{ subscriptionId: string; endAt: Date }> {
  const db = getAdminDb();
  const planDoc = await db.collection("subscriptionPlans").doc(params.planId).get();
  if (!planDoc.exists) {
    throw new Error("Subscription plan not found.");
  }
  const plan = planDoc.data()!;
  const durationDays = Math.max(1, Number(plan.durationDays ?? 30));
  const now = new Date();
  const endAt = new Date(now.getTime() + durationDays * 86_400_000);
  const includedCourseIds = Array.isArray(plan.includedCourseIds)
    ? plan.includedCourseIds.map((id) => String(id))
    : [];

  const subRef = db.collection("subscriptions").doc();
  const batch = db.batch();

  batch.set(subRef, {
    uid: params.uid,
    planId: params.planId,
    planName: String(plan.name ?? "Plan"),
    status: "active",
    source: params.source,
    lastPaymentId: params.paymentId ?? null,
    startAt: now,
    endAt,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  batch.update(db.collection("users").doc(params.uid), {
    activeSubscriptionId: subRef.id,
    updatedAt: FieldValue.serverTimestamp(),
  });

  for (const courseId of includedCourseIds) {
    const enrollRef = db
      .collection("courseEnrollments")
      .doc(`${params.uid}_${courseId}`);
    batch.set(
      enrollRef,
      {
        uid: params.uid,
        courseId,
        source: "subscription",
        status: "active",
        enrolledAt: now,
        expiresAt: endAt,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  return { subscriptionId: subRef.id, endAt };
}

/**
 * Checks on the server whether a student holds active paid access to a given course
 * via either a valid courseEnrollments doc or an active subscription plan.
 */
export async function hasPaidCourseAccess(
  uid: string,
  courseId: string
): Promise<boolean> {
  if (!uid || !courseId || !isFirebaseAdminConfigured()) return false;
  const db = getAdminDb();
  const nowMs = Date.now();

  const enrollSnap = await db
    .collection("courseEnrollments")
    .doc(`${uid}_${courseId}`)
    .get();
  if (enrollSnap.exists) {
    const ed = enrollSnap.data()!;
    const expiresIso = toIso(ed.expiresAt);
    const expiresMs = expiresIso ? new Date(expiresIso).getTime() : null;
    if (ed.status === "active" && (expiresMs === null || expiresMs > nowMs)) {
      return true;
    }
  }

  const subSnap = await db
    .collection("subscriptions")
    .where("uid", "==", uid)
    .where("status", "==", "active")
    .get();

  for (const doc of subSnap.docs) {
    const sd = doc.data();
    const endIso = toIso(sd.endAt);
    const endMs = endIso ? new Date(endIso).getTime() : null;
    if (endMs !== null && endMs <= nowMs) continue;

    const planId = String(sd.planId ?? "");
    if (!planId) continue;
    const planDoc = await db.collection("subscriptionPlans").doc(planId).get();
    if (!planDoc.exists) continue;

    const included = Array.isArray(planDoc.data()?.includedCourseIds)
      ? (planDoc.data()!.includedCourseIds as unknown[]).map((id) => String(id))
      : [];
    if (included.length === 0 || included.includes(courseId)) {
      return true;
    }
  }

  return false;
}

export async function listSubscriptions(options?: {
  uid?: string;
}): Promise<SubscriptionDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = options?.uid
    ? await db.collection("subscriptions").where("uid", "==", options.uid).get()
    : await db.collection("subscriptions").limit(150).get();

  const nowMs = Date.now();
  return snap.docs
    .map((doc) => {
      const d = doc.data();
      const endAtIso = toIso(d.endAt);
      const endMs = endAtIso ? new Date(endAtIso).getTime() : 0;
      const status =
        d.status === "cancelled"
          ? "cancelled"
          : endAtIso && endMs < nowMs
            ? "expired"
            : "active";
      return {
        id: doc.id,
        uid: String(d.uid ?? ""),
        planId: String(d.planId ?? ""),
        planName: String(d.planName ?? "Plan"),
        status,
        source: String(d.source ?? "manual_admin"),
        startAtIso: toIso(d.startAt),
        endAtIso,
      } satisfies SubscriptionDTO;
    })
    .sort((a, b) => {
      const am = a.startAtIso ? new Date(a.startAtIso).getTime() : 0;
      const bm = b.startAtIso ? new Date(b.startAtIso).getTime() : 0;
      return bm - am;
    });
}

export async function listPayments(options?: {
  uid?: string;
}): Promise<PaymentDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const db = getAdminDb();

  const snap = options?.uid
    ? await db.collection("payments").where("uid", "==", options.uid).get()
    : await db.collection("payments").limit(150).get();

  return snap.docs
    .map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        uid: String(d.uid ?? ""),
        planId: String(d.planId ?? ""),
        planName: String(d.planName ?? "Plan"),
        amountInPaise: Number(d.amountInPaise ?? 0),
        currency: String(d.currency ?? "INR"),
        provider: String(d.provider ?? "razorpay"),
        razorpayOrderId: String(d.razorpayOrderId ?? ""),
        razorpayPaymentId: String(d.razorpayPaymentId ?? ""),
        status: String(d.status ?? "created"),
        createdAtIso: toIso(d.createdAt),
      } satisfies PaymentDTO;
    })
    .sort((a, b) => {
      const am = a.createdAtIso ? new Date(a.createdAtIso).getTime() : 0;
      const bm = b.createdAtIso ? new Date(b.createdAtIso).getTime() : 0;
      return bm - am;
    });
}

