import { z } from "zod";

export const subscriptionPlanSchema = z.object({
  name: z.string().trim().min(2, "Plan name is required.").max(80),
  description: z.string().trim().max(1000).default(""),
  priceInRupees: z.number().min(0, "Price cannot be negative.").max(1_000_000),
  durationDays: z.number().int().min(1, "Duration must be at least 1 day.").max(3650),
  includedCourseIds: z.array(z.string().trim().min(1)).default([]),
  permissionsText: z.string().trim().max(1000).default(""),
  isActive: z.boolean().default(true),
  order: z.number().int().min(1).max(100).default(1),
});

export const manualSubscriptionSchema = z.object({
  uid: z.string().trim().min(1, "Student UID is required."),
  planId: z.string().trim().min(1, "Plan is required."),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export const createOrderSchema = z.object({
  planId: z.string().trim().min(1, "Plan ID is required."),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

