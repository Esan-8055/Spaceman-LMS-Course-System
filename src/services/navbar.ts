import "server-only";

import type { SessionUser } from "@/lib/auth/session";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type {
  NavbarAnnouncementItem,
  NavbarSubscriptionSummary,
  NavbarSummaryData,
} from "@/lib/navbar-types";
import { encryptRouteToken } from "@/lib/security/route-token";
import { listExams, toIso } from "@/services/exams";
import { listAnnouncements } from "@/services/operations";

/**
 * Loads live Firestore Calendar, Announcements, and Subscription Status summary
 * scoped strictly to the authenticated user's role.
 */
export async function getNavbarSummary(
  user: SessionUser
): Promise<NavbarSummaryData> {
  const empty: NavbarSummaryData = {
    role: user.role,
    displayName: user.displayName,
    streakCount: user.streakCount,
    totalXp: user.totalXp,
    activeStudyDates: [],
    upcomingExams: [],
    announcements: [],
    subscription:
      user.role === "super_admin"
        ? {
            status: "staff",
            planName: "Platform Admin",
            endAtIso: null,
            activePlatformCount: 0,
          }
        : user.role === "faculty"
          ? {
              status: "staff",
              planName: "Faculty Portal",
              endAtIso: null,
            }
          : {
              status: "none",
              planName: null,
              endAtIso: null,
            },
  };

  if (!isFirebaseAdminConfigured()) {
    return empty;
  }

  const db = getAdminDb();
  const nowMs = Date.now();
  const isStaff = user.role === "super_admin" || user.role === "faculty";

  const [
    rawAnnouncements,
    publishedExams,
    progressSnap,
    resultsSnap,
    subscriptionsSnap,
    activeSubCountSnap,
  ] = await Promise.all([
    listAnnouncements().catch(() => []),
    listExams({ publishedOnly: true }).catch(() => []),
    !isStaff
      ? db
          .collection("lessonProgress")
          .doc(user.uid)
          .collection("items")
          .where("completed", "==", true)
          .get()
          .catch(() => null)
      : Promise.resolve(null),
    !isStaff
      ? db
          .collection("examResults")
          .where("uid", "==", user.uid)
          .limit(30)
          .get()
          .catch(() => null)
      : Promise.resolve(null),
    !isStaff
      ? db
          .collection("subscriptions")
          .where("uid", "==", user.uid)
          .get()
          .catch(() => null)
      : Promise.resolve(null),
    user.role === "super_admin"
      ? db
          .collection("subscriptions")
          .where("status", "==", "active")
          .count()
          .get()
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  // Filter active non-expired announcements
  const announcements: NavbarAnnouncementItem[] = rawAnnouncements
    .filter((item) => !item.expiresAtIso || new Date(item.expiresAtIso).getTime() >= nowMs)
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      title: item.title || "Announcement",
      body: item.body || "",
      priority: item.priority === "high" ? "high" : "normal",
      pinned: item.pinned,
      publishedAtIso: item.publishedAtIso,
    }));

  // Scope exams for faculty if assignedCourseIds are configured
  const facultyScope =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? new Set(user.assignedCourseIds)
      : null;

  const upcomingExams = publishedExams
    .filter((exam) => {
      if (facultyScope && !facultyScope.has(exam.courseId)) return false;
      return exam.statusLabel === "live" || exam.statusLabel === "upcoming";
    })
    .map((exam) => ({
      title: exam.title,
      dateIso: exam.startAtIso ?? exam.endAtIso ?? "",
      examType: exam.examType,
      isLive: exam.statusLabel === "live",
      token: encryptRouteToken({ type: "exam", id: exam.id }),
    }))
    .filter((exam) => Boolean(exam.dateIso))
    .slice(0, 12);

  // Study streak dates from lessonProgress + examResults (students)
  const studyDateSet = new Set<string>();
  if (progressSnap) {
    for (const doc of progressSnap.docs) {
      const iso = toIso(doc.data().completedAt);
      if (iso && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
        studyDateSet.add(iso.slice(0, 10));
      }
    }
  }
  if (resultsSnap) {
    for (const doc of resultsSnap.docs) {
      const iso = toIso(doc.data().submittedAt);
      if (iso && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
        studyDateSet.add(iso.slice(0, 10));
      }
    }
  }

  // Subscription status
  let subscription: NavbarSubscriptionSummary = empty.subscription;
  if (user.role === "super_admin") {
    subscription = {
      status: "staff",
      planName: "Platform Admin",
      endAtIso: null,
      activePlatformCount: activeSubCountSnap?.data().count ?? 0,
    };
  } else if (user.role === "faculty") {
    subscription = {
      status: "staff",
      planName: "Faculty Portal",
      endAtIso: null,
    };
  } else if (subscriptionsSnap && !subscriptionsSnap.empty) {
    const subs = subscriptionsSnap.docs.map((doc) => {
      const d = doc.data();
      return {
        status: String(d.status ?? "expired"),
        planName: typeof d.planName === "string" ? d.planName : null,
        planId: typeof d.planId === "string" ? d.planId : null,
        endAtIso: toIso(d.endAt),
      };
    });
    subs.sort((a, b) => {
      const am = a.endAtIso ? new Date(a.endAtIso).getTime() : 0;
      const bm = b.endAtIso ? new Date(b.endAtIso).getTime() : 0;
      return bm - am;
    });
    const latest = subs[0];
    const endMs = latest.endAtIso ? new Date(latest.endAtIso).getTime() : 0;
    const isActive = latest.status === "active" && (!latest.endAtIso || endMs > nowMs);

    let resolvedPlanName = latest.planName;
    if (!resolvedPlanName && latest.planId) {
      const planDoc = await db
        .collection("subscriptionPlans")
        .doc(latest.planId)
        .get()
        .catch(() => null);
      if (planDoc?.exists) {
        resolvedPlanName = String(planDoc.data()?.name ?? "Subscription Plan");
      }
    }

    subscription = {
      status: isActive ? "active" : "expired",
      planName: resolvedPlanName ?? "Active Plan",
      endAtIso: latest.endAtIso,
    };
  }

  return {
    role: user.role,
    displayName: user.displayName,
    streakCount: user.streakCount,
    totalXp: user.totalXp,
    activeStudyDates: Array.from(studyDateSet),
    upcomingExams,
    announcements,
    subscription,
  };
}

