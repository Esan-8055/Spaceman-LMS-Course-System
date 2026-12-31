import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { getIsoWeekKey } from "@/services/dashboard";

export function getMonthKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `monthly_${y}-${m}`;
}

function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export interface AchievementBadgeDTO {
  code: string;
  title: string;
  description: string;
  xpThreshold?: number;
  unlocked: boolean;
  unlockedAtIso?: string | null;
}

export const SYSTEM_BADGES = [
  {
    code: "first_lesson",
    title: "First Step",
    description: "Complete your first video lesson.",
  },
  {
    code: "first_exam",
    title: "Exam Ready",
    description: "Submit your first online examination.",
  },
  {
    code: "streak_7",
    title: "7-Day Consistency",
    description: "Maintain a 7-day learning streak.",
  },
  {
    code: "xp_500",
    title: "Rising Scholar",
    description: "Earn 500 server-validated XP points.",
  },
  {
    code: "xp_2000",
    title: "Mastery Track",
    description: "Earn 2,000 server-validated XP points.",
  },
] as const;

export interface LeaderboardRowDTO {
  uid: string;
  displayName: string;
  xp: number;
  testsCompleted: number;
  rank: number;
  isCurrentUser: boolean;
}

/**
 * Atomically awards XP strictly once per (uid, eventKey).
 * Prevents XP farming via repeated clicks on "Mark as Completed" or duplicate exam submits.
 * Also updates daily streak, weekly/monthly leaderboards, and achievement badges.
 */
export async function awardXpIdempotent(params: {
  uid: string;
  eventKey: string;
  sourceType: "lesson" | "exam" | "streak";
  sourceId: string;
  points: number;
  incrementTestsCompleted?: boolean;
}): Promise<{ awarded: boolean; newTotalXp: number; newStreak: number }> {
  if (!isFirebaseAdminConfigured() || params.points <= 0) {
    return { awarded: false, newTotalXp: 0, newStreak: 0 };
  }

  const db = getAdminDb();
  const ledgerRef = db.collection("xpLedger").doc(`${params.uid}_${params.eventKey}`);
  const userRef = db.collection("users").doc(params.uid);
  const now = new Date();
  const todayStr = utcDay(now);
  const yesterdayStr = utcDay(new Date(now.getTime() - 86_400_000));
  const weekKey = getIsoWeekKey(now);
  const monthKey = getMonthKey(now);

  const txResult = await db.runTransaction(async (tx) => {
    const ledgerSnap = await tx.get(ledgerRef);
    if (ledgerSnap.exists) {
      return { awarded: false, newTotalXp: 0, newStreak: 0, displayName: "" };
    }

    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      return { awarded: false, newTotalXp: 0, newStreak: 0, displayName: "" };
    }

    const u = userSnap.data()!;
    const currentXp = Number(u.totalXp ?? 0);
    const currentStreak = Number(u.streakCount ?? 0);
    const longestStreak = Number(u.longestStreak ?? 0);
    const lastActive = typeof u.lastActiveDate === "string" ? u.lastActiveDate : "";

    let newStreak = currentStreak;
    if (lastActive === todayStr) {
      newStreak = Math.max(1, currentStreak);
    } else if (lastActive === yesterdayStr) {
      newStreak = currentStreak + 1;
    } else {
      newStreak = 1;
    }
    const newLongest = Math.max(longestStreak, newStreak);
    const newTotalXp = currentXp + params.points;
    const displayName = String(u.displayName ?? "Student");

    tx.set(ledgerRef, {
      uid: params.uid,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      points: params.points,
      awardedAt: FieldValue.serverTimestamp(),
    });

    tx.update(userRef, {
      totalXp: newTotalXp,
      streakCount: newStreak,
      longestStreak: newLongest,
      lastActiveDate: todayStr,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const weekEntryRef = db
      .collection("leaderboardScores")
      .doc(weekKey)
      .collection("entries")
      .doc(params.uid);
    const monthEntryRef = db
      .collection("leaderboardScores")
      .doc(monthKey)
      .collection("entries")
      .doc(params.uid);

    const lbUpdate = {
      uid: params.uid,
      displayName,
      xp: FieldValue.increment(params.points),
      ...(params.incrementTestsCompleted
        ? { testsCompleted: FieldValue.increment(1) }
        : {}),
      updatedAt: FieldValue.serverTimestamp(),
    };

    tx.set(weekEntryRef, lbUpdate, { merge: true });
    tx.set(monthEntryRef, lbUpdate, { merge: true });

    // Check achievement unlocks
    const achCol = db.collection("studentAchievements").doc(params.uid).collection("items");
    if (params.sourceType === "lesson") {
      tx.set(
        achCol.doc("first_lesson"),
        { code: "first_lesson", unlockedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }
    if (params.sourceType === "exam") {
      tx.set(
        achCol.doc("first_exam"),
        { code: "first_exam", unlockedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }
    if (newStreak >= 7) {
      tx.set(
        achCol.doc("streak_7"),
        { code: "streak_7", unlockedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }
    if (newTotalXp >= 500) {
      tx.set(
        achCol.doc("xp_500"),
        { code: "xp_500", unlockedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }
    if (newTotalXp >= 2000) {
      tx.set(
        achCol.doc("xp_2000"),
        { code: "xp_2000", unlockedAt: FieldValue.serverTimestamp() },
        { merge: true }
      );
    }

    return { awarded: true, newTotalXp, newStreak, displayName };
  });

  return {
    awarded: txResult.awarded,
    newTotalXp: txResult.newTotalXp,
    newStreak: txResult.newStreak,
  };
}

export async function getLeaderboard(
  periodKey: string,
  currentUid?: string,
  limitCount = 50
): Promise<LeaderboardRowDTO[]> {
  if (!isFirebaseAdminConfigured()) return [];
  const snap = await getAdminDb()
    .collection("leaderboardScores")
    .doc(periodKey)
    .collection("entries")
    .orderBy("xp", "desc")
    .limit(limitCount)
    .get();

  return snap.docs.map((doc, idx) => {
    const d = doc.data();
    return {
      uid: doc.id,
      displayName: String(d.displayName ?? "Student"),
      xp: Number(d.xp ?? 0),
      testsCompleted: Number(d.testsCompleted ?? 0),
      rank: idx + 1,
      isCurrentUser: Boolean(currentUid && doc.id === currentUid),
    };
  });
}

export async function getStudentAchievements(
  uid: string
): Promise<AchievementBadgeDTO[]> {
  if (!isFirebaseAdminConfigured()) {
    return SYSTEM_BADGES.map((b) => ({ ...b, unlocked: false }));
  }

  const snap = await getAdminDb()
    .collection("studentAchievements")
    .doc(uid)
    .collection("items")
    .get();

  const unlockedMap = new Map<string, string | null>();
  snap.docs.forEach((d) => {
    const raw = d.data().unlockedAt;
    const iso =
      raw && typeof raw.toDate === "function" ? raw.toDate().toISOString() : null;
    unlockedMap.set(d.id, iso);
  });

  return SYSTEM_BADGES.map((b) => ({
    ...b,
    unlocked: unlockedMap.has(b.code),
    unlockedAtIso: unlockedMap.get(b.code) ?? null,
  }));
}

