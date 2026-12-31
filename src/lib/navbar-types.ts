import type { UserRole } from "@/types/lms";
import type { CalendarExamMarker } from "@/components/gamification/study-calendar-widget";

export interface NavbarAnnouncementItem {
  id: string;
  title: string;
  body: string;
  priority: "normal" | "high";
  pinned: boolean;
  publishedAtIso: string | null;
}

export interface NavbarSubscriptionSummary {
  status: "active" | "expired" | "none" | "staff";
  planName: string | null;
  endAtIso: string | null;
  activePlatformCount?: number;
}

export interface NavbarSummaryData {
  role: UserRole;
  displayName: string;
  streakCount: number;
  totalXp: number;
  activeStudyDates: string[];
  upcomingExams: CalendarExamMarker[];
  announcements: NavbarAnnouncementItem[];
  subscription: NavbarSubscriptionSummary;
}

