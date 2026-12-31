import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireApiUser } from "@/lib/auth/guards";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { profileUpdateSchema } from "@/lib/validations/auth";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  return NextResponse.json({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    phone: user.phone ?? "",
    role: user.role,
    dailyGoalMinutes: user.dailyGoalMinutes,
    streakCount: user.streakCount,
    longestStreak: user.longestStreak,
    totalXp: user.totalXp,
  });
}

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const rate = await checkRateLimit({
    bucket: "profile_update",
    identifier: user.uid,
    limit: 20,
    windowSeconds: 300,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many profile updates. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data." },
        { status: 400 }
      );
    }

    const { displayName, phone, dailyGoalMinutes } = parsed.data;

    // Only allow safe, explicitly whitelisted fields — never role/status/xp/subscription
    await getAdminDb()
      .collection("users")
      .doc(user.uid)
      .update({
        displayName,
        phone: phone || "",
        dailyGoalMinutes,
        updatedAt: FieldValue.serverTimestamp(),
      });

    await getAdminAuth().updateUser(user.uid, { displayName });

    return NextResponse.json({
      ok: true,
      displayName,
      phone: phone || "",
      dailyGoalMinutes,
    });
  } catch (error) {
    console.error("[api/profile PATCH]", error);
    return NextResponse.json(
      { error: "Unable to update profile right now." },
      { status: 500 }
    );
  }
}

