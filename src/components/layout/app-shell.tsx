"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Crown,
  Database,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Pin,
  PlayCircle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { StudyCalendarWidget } from "@/components/gamification/study-calendar-widget";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import type { NavbarSummaryData } from "@/lib/navbar-types";
import type { SidebarNavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICONS = {
  "layout-dashboard": LayoutDashboard,
  users: Users,
  "graduation-cap": GraduationCap,
  "book-open": BookOpen,
  layers: Layers,
  "play-circle": PlayCircle,
  "file-text": FileText,
  database: Database,
  "clipboard-check": ClipboardCheck,
  "bar-chart-3": BarChart3,
  "credit-card": CreditCard,
  wallet: Wallet,
  trophy: Trophy,
  megaphone: Megaphone,
  "message-square": MessageSquare,
  settings: Settings,
  "shield-check": ShieldCheck,
  user: User,
} as const;

type NavbarPopoverKey = "search" | "calendar" | "announcements" | "subscription" | null;

const SEEN_ANNOUNCEMENTS_KEY = "spaceman_seen_announcement_ids";
const SEEN_ANNOUNCEMENTS_EVENT = "spaceman-seen-announcements";

function subscribeSeenAnnouncements(onStoreChange: () => void): () => void {
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(SEEN_ANNOUNCEMENTS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(SEEN_ANNOUNCEMENTS_EVENT, handler);
  };
}

function getSeenAnnouncementsRaw(): string {
  try {
    return window.localStorage.getItem(SEEN_ANNOUNCEMENTS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSeenAnnouncementsRaw(): string {
  return "[]";
}

interface AppShellProps {
  roleLabel: string;
  items: SidebarNavItem[];
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  streakCount?: number;
  totalXp?: number;
  displayName?: string;
  avatarSeed?: string;
  navbarData?: NavbarSummaryData;
}

const AVATAR_PALETTES = [
  { bg: "#EEF1FF", suit: "#2457D6", visor: "#06D6E0", accent: "#3B1DF7" },
  { bg: "#E6FAFC", suit: "#0891B2", visor: "#3B1DF7", accent: "#06D6E0" },
  { bg: "#F0FDF4", suit: "#059669", visor: "#38BDF8", accent: "#10B981" },
  { bg: "#EFF6FF", suit: "#1D4ED8", visor: "#22D3EE", accent: "#6366F1" },
] as const;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getLevelSummary(xp: number) {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(safeXp / 250) + 1;
  const progress = Math.min(100, Math.round(((safeXp % 250) / 250) * 100));
  return { safeXp, level, progress };
}

function formatDateBadge(iso: string | null): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function CompactStreakFlame({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4 shrink-0 overflow-visible"
    >
      {active ? (
        <>
          <path
            d="M12 2.5C12 2.5 17.5 7.4 17.5 12.8C17.5 16.4 15.1 19.5 12 20.5C8.9 19.5 6.5 16.4 6.5 12.8C6.5 9.8 8.3 7.2 9.6 5.8C9.8 7.5 10.7 8.4 11.4 8.6C11.1 6.4 11.5 4.2 12 2.5Z"
            fill="#FB923C"
            className="streak-flame-outer"
          />
          <path
            d="M12 8.2C12 8.2 14.9 10.9 14.9 13.8C14.9 16 13.6 17.9 12 18.6C10.4 17.9 9.1 16 9.1 13.8C9.1 11.9 10.5 9.9 12 8.2Z"
            fill="#FACC15"
            className="streak-flame-inner"
          />
          <circle
            cx="15.2"
            cy="5.2"
            r="1.15"
            fill="#F97316"
            className="streak-ember"
          />
        </>
      ) : (
        <path
          d="M12 4.5C12 4.5 16.5 8.8 16.5 13.3C16.5 16.4 14.5 18.9 12 19.8C9.5 18.9 7.5 16.4 7.5 13.3C7.5 10.4 9.3 7.4 12 4.5Z"
          fill="#CBD5E1"
        />
      )}
    </svg>
  );
}

function CompactHeaderAvatar({
  seed,
  xp,
}: {
  seed: string;
  xp: number;
}) {
  const palette = AVATAR_PALETTES[hashString(seed) % AVATAR_PALETTES.length];
  const { progress } = getLevelSummary(xp);
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        className={cn(
          "absolute inset-0 h-8 w-8 -rotate-90",
          xp > 0 && "level-ring-shimmer"
        )}
      >
        <circle
          cx="16"
          cy="16"
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2.2"
        />
        <circle
          cx="16"
          cy="16"
          r={radius}
          fill="none"
          stroke={palette.accent}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-6 w-6 rounded-full"
      >
        <circle cx="12" cy="12" r="11" fill={palette.bg} />
        <path
          d="M5.5 21C6.4 17.7 8.9 16 12 16C15.1 16 17.6 17.7 18.5 21"
          fill={palette.suit}
        />
        <circle
          cx="12"
          cy="10.8"
          r="5"
          fill="#FFFFFF"
          stroke={palette.suit}
          strokeWidth="1.4"
        />
        <rect
          x="8.6"
          y="8.8"
          width="6.8"
          height="3.6"
          rx="1.8"
          fill={palette.visor}
        />
        <circle cx="10.5" cy="10.3" r="0.6" fill="#FFFFFF" opacity="0.85" />
      </svg>
    </div>
  );
}

export function AppShell({
  roleLabel,
  items,
  title,
  subtitle,
  headerAction,
  children,
  streakCount,
  totalXp,
  displayName,
  avatarSeed,
  navbarData,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openPopover, setOpenPopover] = useState<NavbarPopoverKey>(null);
  const [remoteNavbarData, setRemoteNavbarData] =
    useState<NavbarSummaryData | null>(null);
  const seenAnnouncementsRaw = useSyncExternalStore(
    subscribeSeenAnnouncements,
    getSeenAnnouncementsRaw,
    getServerSeenAnnouncementsRaw
  );
  const seenAnnouncementIds = useMemo(() => {
    try {
      const parsed = JSON.parse(seenAnnouncementsRaw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string");
      }
      return [];
    } catch {
      return [];
    }
  }, [seenAnnouncementsRaw]);
  const headerToolbarRef = useRef<HTMLDivElement | null>(null);

  // Hydrate navbar widgets automatically on portal routes that don't pass SSR navbarData
  useEffect(() => {
    if (navbarData) return;

    const controller = new AbortController();
    fetch("/api/navbar-summary", {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: NavbarSummaryData | null) => {
        if (payload) {
          setRemoteNavbarData(payload);
        }
      })
      .catch(() => {
        // Silent fallback when offline or unauthenticated
      });

    return () => controller.abort();
  }, [navbarData]);

  // Outside click and Escape key close any open navbar popover or mobile drawer
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        headerToolbarRef.current &&
        !headerToolbarRef.current.contains(event.target as Node)
      ) {
        setOpenPopover(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenPopover(null);
        setDrawerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Lock background scroll while mobile navigation drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  const effectiveSummary = navbarData ?? remoteNavbarData;
  const effectiveStreakCount =
    typeof streakCount === "number"
      ? streakCount
      : effectiveSummary?.streakCount;
  const effectiveTotalXp =
    typeof totalXp === "number" ? totalXp : effectiveSummary?.totalXp;
  const effectiveDisplayName = displayName ?? effectiveSummary?.displayName;

  const activeStudyDates = useMemo(
    () => effectiveSummary?.activeStudyDates ?? [],
    [effectiveSummary]
  );
  const upcomingExams = useMemo(
    () => effectiveSummary?.upcomingExams ?? [],
    [effectiveSummary]
  );
  const announcements = useMemo(
    () => effectiveSummary?.announcements ?? [],
    [effectiveSummary]
  );
  const subscription = effectiveSummary?.subscription ?? null;
  const effectiveRole =
    effectiveSummary?.role ??
    (pathname.startsWith("/admin")
      ? "super_admin"
      : pathname.startsWith("/faculty")
        ? "faculty"
        : "student");

  const unseenCount = useMemo(() => {
    if (announcements.length === 0) return 0;
    const seenSet = new Set(seenAnnouncementIds);
    return announcements.filter((item) => !seenSet.has(item.id)).length;
  }, [announcements, seenAnnouncementIds]);

  const hasLiveExam = useMemo(
    () => upcomingExams.some((exam) => exam.isLive),
    [upcomingExams]
  );

  const drawerFilteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const mobileBottomItems = useMemo(() => {
    const preferredHrefs = [
      "/dashboard",
      "/courses",
      "/exams",
      "/results",
      "/faculty",
      "/faculty/courses",
      "/faculty/lessons",
      "/faculty/doubts",
      "/admin",
      "/admin/students",
      "/admin/courses",
      "/admin/exams",
    ];
    const picked = preferredHrefs
      .map((href) => items.find((item) => item.href === href))
      .filter((item): item is SidebarNavItem => Boolean(item));
    return (picked.length >= 4 ? picked : items).slice(0, 4);
  }, [items]);

  const markAnnouncementsSeen = () => {
    if (announcements.length === 0) return;
    const merged = Array.from(
      new Set([...seenAnnouncementIds, ...announcements.map((a) => a.id)])
    ).slice(-40);
    try {
      window.localStorage.setItem(
        SEEN_ANNOUNCEMENTS_KEY,
        JSON.stringify(merged)
      );
      window.dispatchEvent(new Event(SEEN_ANNOUNCEMENTS_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  };

  const togglePopover = (key: Exclude<NavbarPopoverKey, null>) => {
    setOpenPopover((prev) => {
      const next = prev === key ? null : key;
      if (next === "announcements") {
        markAnnouncementsSeen();
      }
      return next;
    });
  };

  const showStreakPill = typeof effectiveStreakCount === "number";
  const showAvatarPill =
    Boolean(effectiveDisplayName) || typeof effectiveTotalXp === "number";
  const levelInfo = getLevelSummary(effectiveTotalXp ?? 0);
  const effectiveSeed = avatarSeed ?? effectiveDisplayName ?? roleLabel;

  const isNavItemActive = (href: string) =>
    pathname === href ||
    (href !== "/admin" &&
      href !== "/faculty" &&
      href !== "/dashboard" &&
      pathname.startsWith(href));

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items.slice(0, 6);
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const renderLinks = (onNavigate?: () => void, linkList: SidebarNavItem[] = items) => (
    <nav
      aria-label={`${roleLabel} navigation`}
      className="flex-1 space-y-1 overflow-y-auto px-3 py-3"
    >
      {linkList.length === 0 ? (
        <p className="px-3 py-4 text-center text-xs text-slate-500">
          No matching sections.
        </p>
      ) : (
        linkList.map((item) => {
          const Icon = ICONS[item.icon];
          const isActive = isNavItemActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-[#EEF2FF] text-[#2457D6] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                  : "text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              )}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#2457D6] to-[#3B1DF7]"
                />
              ) : null}
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    isActive
                      ? "text-[#3B1DF7]"
                      : "text-slate-400 group-hover:text-[#2457D6]"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    isActive
                      ? "bg-white text-[#2457D6] shadow-xs"
                      : "bg-[#E6FAFC] text-[#0891B2]"
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })
      )}
    </nav>
  );

  const sidebarFooter = (onNavigate?: () => void) => (
    <div className="border-t border-[#E6ECF5] p-3.5">
      <div className="rounded-2xl border border-[#E6ECF5] bg-[#F8FAFC] p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Spaceman Studio
        </p>
        <p className="mt-0.5 text-xs text-slate-600">
          Return to public academy portal anytime.
        </p>
        <Link
          href="/"
          onClick={onNavigate}
          className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2457D6] transition-colors hover:text-[#3B1DF7]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Spaceman Academy
        </Link>
      </div>
    </div>
  );

  const announcementsHref =
    effectiveRole === "super_admin"
      ? "/admin/announcements"
      : effectiveRole === "faculty"
        ? "/faculty/doubts"
        : "/courses";

  const renderSubscriptionButton = () => {
    if (!subscription) {
      return (
        <button
          type="button"
          onClick={() => togglePopover("subscription")}
          aria-expanded={openPopover === "subscription"}
          aria-haspopup="dialog"
          aria-label="Subscription status"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E6ECF5] bg-[#F8FAFC] px-2.5 text-xs font-medium text-slate-500 transition-colors hover:border-[#D4E3FA] hover:bg-white hover:text-[#2457D6]"
        >
          <CreditCard className="h-3.5 w-3.5 text-slate-400" />
          <span className="hidden sm:inline">Plan</span>
        </button>
      );
    }

    if (subscription.status === "staff") {
      return (
        <button
          type="button"
          onClick={() => togglePopover("subscription")}
          aria-expanded={openPopover === "subscription"}
          aria-haspopup="dialog"
          aria-label="Platform subscription status"
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-all",
            openPopover === "subscription"
              ? "border-[#2457D6] bg-[#EEF2FF] text-[#2457D6]"
              : "border-[#D4E3FA] bg-[#ECF3FF]/80 text-[#2457D6] hover:bg-[#EEF2FF]"
          )}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#3B1DF7]" />
          <span className="hidden sm:inline">
            {typeof subscription.activePlatformCount === "number"
              ? `${subscription.activePlatformCount} Active Plans`
              : "Staff Access"}
          </span>
        </button>
      );
    }

    if (subscription.status === "active") {
      return (
        <button
          type="button"
          onClick={() => togglePopover("subscription")}
          aria-expanded={openPopover === "subscription"}
          aria-haspopup="dialog"
          aria-label={`Active subscription: ${subscription.planName ?? "Pro"}`}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-all",
            openPopover === "subscription"
              ? "border-emerald-400 bg-emerald-50 text-emerald-800 shadow-xs"
              : "border-emerald-200/90 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-50"
          )}
        >
          <Crown className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span className="hidden max-w-[100px] truncate sm:inline">
            {subscription.planName ?? "Active"}
          </span>
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
          />
        </button>
      );
    }

    if (subscription.status === "expired") {
      return (
        <button
          type="button"
          onClick={() => togglePopover("subscription")}
          aria-expanded={openPopover === "subscription"}
          aria-haspopup="dialog"
          aria-label="Subscription expired"
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-all",
            openPopover === "subscription"
              ? "border-amber-400 bg-amber-50 text-amber-800"
              : "border-amber-200 bg-amber-50/85 text-amber-800 hover:bg-amber-50"
          )}
        >
          <CreditCard className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span className="hidden sm:inline">Expired</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => togglePopover("subscription")}
        aria-expanded={openPopover === "subscription"}
        aria-haspopup="dialog"
        aria-label="Free tier subscription status"
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-all",
          openPopover === "subscription"
            ? "border-[#2457D6] bg-[#EEF2FF] text-[#2457D6]"
            : "border-[#E6ECF5] bg-[#F8FAFC] text-slate-700 hover:border-[#D4E3FA] hover:bg-[#ECF3FF]/60 hover:text-[#2457D6]"
        )}
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#3B1DF7]" />
        <span className="hidden sm:inline">Free Plan</span>
      </button>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#EEF2F7] clay-canvas">
      {/* Desktop Light Studio Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E6ECF5] bg-white shadow-[4px_0_24px_-16px_rgba(15,23,42,0.06)] lg:flex">
        <div className="flex h-16 items-center justify-center border-b border-[#E6ECF5] px-5">
          <BrandLogo href="/" tone="light" size="sm" priority />
        </div>
        <div className="flex items-center justify-between px-4 pt-4 pb-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E3FA] bg-[#ECF3FF] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#2457D6]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#06D6E0]" />
            {roleLabel}
          </span>
        </div>
        {renderLinks()}
        {sidebarFooter()}
      </aside>

      {/* Mobile Light Studio Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="fixed inset-0 bg-[#0F172A]/25 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col border-r border-[#E6ECF5] bg-white text-[#0F172A] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E6ECF5] px-5">
              <BrandLogo href="/" tone="light" size="sm" priority />
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setDrawerOpen(false)}
                className="rounded-xl p-1.5 text-slate-500 transition-colors hover:bg-[#F4F7FB] hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 px-4 pt-3 pb-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E3FA] bg-[#ECF3FF] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#2457D6]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#06D6E0]" />
                  {roleLabel}
                </span>
                {showStreakPill ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                      (effectiveStreakCount ?? 0) > 0
                        ? "border-orange-200/80 bg-gradient-to-r from-amber-50 to-orange-50 text-orange-700"
                        : "border-[#E6ECF5] bg-[#F8FAFC] text-slate-500"
                    )}
                  >
                    <CompactStreakFlame active={(effectiveStreakCount ?? 0) > 0} />
                    <span>{effectiveStreakCount}d</span>
                  </span>
                ) : null}
              </div>

              {showAvatarPill ? (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#E6ECF5] bg-[#F8FAFC] p-2.5">
                  <CompactHeaderAvatar
                    seed={effectiveSeed}
                    xp={effectiveTotalXp ?? 0}
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    {effectiveDisplayName ? (
                      <p className="truncate text-xs font-semibold text-[#0F172A]">
                        {effectiveDisplayName}
                      </p>
                    ) : null}
                    {typeof effectiveTotalXp === "number" ? (
                      <p className="mt-0.5 text-[11px] font-medium text-[#2457D6]">
                        Lv.{levelInfo.level} · {levelInfo.safeXp} XP
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter sections..."
                  aria-label="Filter drawer navigation"
                  className="h-9 w-full rounded-xl border border-[#E6ECF5] bg-[#F8FAFC] pl-8 pr-7 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#2457D6] focus:bg-white focus:outline-none"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    aria-label="Clear filter"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 rounded-full p-0.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
            {renderLinks(() => setDrawerOpen(false), drawerFilteredItems)}
            {sidebarFooter(() => setDrawerOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-2 border-b border-[#E6ECF5] px-3 py-2 shadow-[0_6px_22px_-16px_rgba(15,23,42,0.08)] sm:px-6 lg:px-8">
          {/* Separate backdrop layer avoids creating a fixed-position containing block for mobile popovers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-white/92 backdrop-blur-xl"
          />
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open sidebar navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6ECF5] bg-white text-[#0F172A] shadow-xs transition-colors hover:bg-[#F4F7FB] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-[#0F172A] sm:text-lg">
                {title}
              </h1>
              {subtitle ? (
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <div
            ref={headerToolbarRef}
            className="flex shrink-0 items-center gap-1.5 sm:gap-2"
          >
            {/* Functional Quick-Filter Navigation Search */}
            <div className="relative hidden md:block">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setOpenPopover("search")}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setOpenPopover("search");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setOpenPopover(null);
                      setSearchQuery("");
                    } else if (e.key === "Enter" && filteredItems.length > 0) {
                      e.preventDefault();
                      const first = filteredItems[0];
                      setOpenPopover(null);
                      setSearchQuery("");
                      router.push(first.href);
                    }
                  }}
                  placeholder="Jump to section..."
                  aria-label="Quick filter navigation"
                  className="h-9 w-40 rounded-full border border-[#E6ECF5] bg-[#F8FAFC] pl-8 pr-7 text-xs text-[#0F172A] placeholder:text-slate-400 transition-all lg:w-44 focus:w-56 focus:border-[#2457D6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2457D6]/15"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    aria-label="Clear quick filter"
                    onClick={() => {
                      setSearchQuery("");
                      setOpenPopover(null);
                    }}
                    className="absolute right-2.5 rounded-full p-0.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : null}
              </div>

              {openPopover === "search" ? (
                <div
                  role="listbox"
                  aria-label="Matching workspace sections"
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E6ECF5] bg-white p-1.5 shadow-[0_18px_38px_-14px_rgba(15,23,42,0.16)]"
                >
                  {filteredItems.length > 0 ? (
                    filteredItems.map((item) => {
                      const Icon = ICONS[item.icon];
                      const active = isNavItemActive(item.href);
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onClick={() => {
                            setOpenPopover(null);
                            setSearchQuery("");
                            router.push(item.href);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors",
                            active
                              ? "bg-[#EEF2FF] text-[#2457D6]"
                              : "text-slate-700 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-[#2457D6]" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.badge ? (
                            <span className="rounded-full bg-[#E6FAFC] px-1.5 py-0.5 text-[10px] font-semibold text-[#0891B2]">
                              {item.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-3 py-2.5 text-xs text-slate-500">
                      No matching workspace sections.
                    </p>
                  )}
                </div>
              ) : null}
            </div>

            {/* 1. Subscription Status Pill + Popover */}
            <div className="relative">
              {renderSubscriptionButton()}

              {openPopover === "subscription" ? (
                <div
                  role="dialog"
                  aria-label="Subscription status"
                  className="fixed inset-x-3 top-[4.25rem] z-50 mx-auto max-w-[360px] rounded-2xl border border-[#E6ECF5] bg-white p-4 shadow-[0_22px_48px_-16px_rgba(15,23,42,0.22)] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[310px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Subscription Status
                      </p>
                      <h2 className="mt-0.5 text-sm font-bold text-[#0F172A]">
                        {subscription?.planName ??
                          (subscription?.status === "active"
                            ? "Active Plan"
                            : subscription?.status === "expired"
                              ? "Plan Expired"
                              : "Free Student Access")}
                      </h2>
                    </div>
                    <Badge
                      variant={
                        subscription?.status === "active"
                          ? "success"
                          : subscription?.status === "expired"
                            ? "warning"
                            : subscription?.status === "staff"
                              ? "indigo"
                              : "neutral"
                      }
                    >
                      {subscription?.status === "active"
                        ? "Active"
                        : subscription?.status === "expired"
                          ? "Expired"
                          : subscription?.status === "staff"
                            ? roleLabel
                            : "Free"}
                    </Badge>
                  </div>

                  <div className="mt-3 rounded-xl border border-[#E6ECF5] bg-[#F8FAFC] p-3 text-xs text-slate-600">
                    {subscription?.status === "staff" ? (
                      effectiveRole === "super_admin" ? (
                        <p>
                          Currently{" "}
                          <span className="font-semibold text-[#0F172A]">
                            {subscription.activePlatformCount ?? 0}
                          </span>{" "}
                          active student subscription
                          {subscription.activePlatformCount === 1 ? "" : "s"}{" "}
                          across Spaceman Academy.
                        </p>
                      ) : (
                        <p>
                          Staff accounts have direct course & assessment access
                          based on Super Admin assignments.
                        </p>
                      )
                    ) : subscription?.status === "active" ? (
                      <p>
                        Valid until{" "}
                        <span className="font-semibold text-[#0F172A]">
                          {formatDateBadge(subscription.endAtIso)}
                        </span>
                        . All unlocked CSIR-NET units, notes, and exams are active.
                      </p>
                    ) : subscription?.status === "expired" ? (
                      <p>
                        Expired on{" "}
                        <span className="font-semibold text-[#0F172A]">
                          {formatDateBadge(subscription.endAtIso)}
                        </span>
                        . Renew a plan to restore full course and video access.
                      </p>
                    ) : (
                      <p>
                        Upgrade to unlock paid video lessons, unit study PDFs,
                        and scheduled mock exam series.
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-col gap-2">
                    {effectiveRole === "super_admin" ? (
                      <>
                        <Link
                          href="/admin/subscriptions"
                          onClick={() => setOpenPopover(null)}
                          className="inline-flex h-9 items-center justify-between rounded-xl bg-[#2457D6] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1D46B0]"
                        >
                          <span>Manage Plans & Access</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href="/admin/payments"
                          onClick={() => setOpenPopover(null)}
                          className="inline-flex h-8 items-center justify-between rounded-xl border border-[#E6ECF5] bg-white px-3 text-xs font-medium text-slate-700 hover:bg-[#F8FAFC]"
                        >
                          <span>Payment Transactions</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </>
                    ) : effectiveRole === "faculty" ? (
                      <Link
                        href="/faculty/courses"
                        onClick={() => setOpenPopover(null)}
                        className="inline-flex h-9 items-center justify-between rounded-xl bg-[#2457D6] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1D46B0]"
                      >
                        <span>Open Assigned Courses</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <Link
                        href="/subscription"
                        onClick={() => setOpenPopover(null)}
                        className="inline-flex h-9 items-center justify-between rounded-xl bg-[#2457D6] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1D46B0]"
                      >
                        <span>
                          {subscription?.status === "active"
                            ? "Manage Subscription & History"
                            : "View Available Plans"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* 2. Interactive Study & Exam Calendar Button + Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover("calendar")}
                aria-expanded={openPopover === "calendar"}
                aria-haspopup="dialog"
                aria-label="Open study and exam calendar"
                className={cn(
                  "relative inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-all",
                  openPopover === "calendar"
                    ? "border-[#2457D6] bg-[#EEF2FF] text-[#2457D6]"
                    : "border-[#E6ECF5] bg-[#F8FAFC] text-slate-700 hover:border-[#D4E3FA] hover:bg-white hover:text-[#2457D6]"
                )}
              >
                <CalendarDays className="h-4 w-4 shrink-0 text-[#2457D6]" />
                <span className="hidden xl:inline">Calendar</span>
                {upcomingExams.length > 0 ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                      hasLiveExam
                        ? "bg-emerald-500 text-white"
                        : "bg-[#E6FAFC] text-[#0891B2]"
                    )}
                  >
                    {upcomingExams.length}
                  </span>
                ) : null}
              </button>

              {openPopover === "calendar" ? (
                <div
                  role="dialog"
                  aria-label="Study streak and exam calendar"
                  className="fixed inset-x-3 top-[4.25rem] z-50 mx-auto max-h-[80dvh] max-w-[380px] overflow-y-auto rounded-2xl border border-[#E6ECF5] bg-white p-1.5 shadow-[0_24px_54px_-16px_rgba(15,23,42,0.24)] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:max-h-[82vh] sm:w-[375px]"
                >
                  <StudyCalendarWidget
                    activeStudyDates={activeStudyDates}
                    upcomingExams={upcomingExams}
                    streakCount={effectiveStreakCount ?? 0}
                  />
                </div>
              ) : null}
            </div>

            {/* 3. Announcements Trigger + Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => togglePopover("announcements")}
                aria-expanded={openPopover === "announcements"}
                aria-haspopup="dialog"
                aria-label="Open announcements"
                className={cn(
                  "relative inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all",
                  openPopover === "announcements"
                    ? "border-[#2457D6] bg-[#EEF2FF] text-[#2457D6]"
                    : "border-[#E6ECF5] bg-[#F8FAFC] text-slate-700 hover:border-[#D4E3FA] hover:bg-white hover:text-[#2457D6]"
                )}
              >
                <Megaphone className="h-4 w-4" />
                {unseenCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3B1DF7] px-1 text-[9px] font-bold text-white ring-2 ring-white"
                  >
                    {unseenCount}
                  </span>
                ) : announcements.length > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#06D6E0]"
                  />
                ) : null}
              </button>

              {openPopover === "announcements" ? (
                <div
                  role="dialog"
                  aria-label="Academy announcements"
                  className="fixed inset-x-3 top-[4.25rem] z-50 mx-auto max-w-[370px] rounded-2xl border border-[#E6ECF5] bg-white p-4 shadow-[0_22px_48px_-16px_rgba(15,23,42,0.22)] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[350px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#EEF1FF] text-[#3B1DF7]">
                        <Megaphone className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <h2 className="text-sm font-bold text-[#0F172A]">
                          Announcements
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          Latest Spaceman Academy notices
                        </p>
                      </div>
                    </div>
                    <Badge variant="cyan">{announcements.length}</Badge>
                  </div>

                  <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-0.5">
                    {announcements.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#E6ECF5] bg-[#F8FAFC] p-4 text-center text-xs text-slate-500">
                        No active announcements published right now.
                      </div>
                    ) : (
                      announcements.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-[#E6ECF5] bg-[#F8FAFC]/80 p-3 transition-colors hover:bg-white"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#0F172A]">
                              {item.title}
                            </p>
                            <div className="flex shrink-0 items-center gap-1">
                              {item.priority === "high" ? (
                                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  Important
                                </span>
                              ) : null}
                              {item.pinned ? (
                                <Pin className="h-3 w-3 text-[#3B1DF7]" />
                              ) : null}
                            </div>
                          </div>
                          {item.body ? (
                            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                              {item.body}
                            </p>
                          ) : null}
                          <p className="mt-1.5 text-[10px] text-slate-400">
                            {formatDateBadge(item.publishedAtIso)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  <Link
                    href={announcementsHref}
                    onClick={() => setOpenPopover(null)}
                    className="mt-3 inline-flex w-full items-center justify-between rounded-xl border border-[#E6ECF5] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#2457D6] transition-colors hover:bg-[#EEF2FF]"
                  >
                    <span>
                      {effectiveRole === "super_admin"
                        ? "Manage All Announcements"
                        : effectiveRole === "faculty"
                          ? "Open Doubt Support"
                          : "Explore Courses"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : null}
            </div>

            {/* Compact Animated Streak Flame Pill (Desktop/Tablet header; visible in Mobile Drawer too) */}
            {showStreakPill ? (
              <div
                title={`${effectiveStreakCount} day learning streak`}
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors",
                  (effectiveStreakCount ?? 0) > 0
                    ? "border-orange-200/80 bg-gradient-to-r from-amber-50 to-orange-50 text-orange-700"
                    : "border-[#E6ECF5] bg-[#F8FAFC] text-slate-500"
                )}
              >
                <CompactStreakFlame active={(effectiveStreakCount ?? 0) > 0} />
                <span>{effectiveStreakCount}d</span>
              </div>
            ) : null}

            {/* Compact Gamified Avatar & XP Pill */}
            {showAvatarPill ? (
              <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#E6ECF5] bg-[#F8FAFC] py-0.5 pl-1 pr-2.5">
                <CompactHeaderAvatar
                  seed={effectiveSeed}
                  xp={effectiveTotalXp ?? 0}
                />
                <div className="hidden flex-col leading-tight md:flex">
                  {effectiveDisplayName ? (
                    <span className="max-w-[110px] truncate text-xs font-semibold text-[#0F172A]">
                      {effectiveDisplayName}
                    </span>
                  ) : null}
                  {typeof effectiveTotalXp === "number" ? (
                    <span className="text-[10px] font-medium text-[#2457D6]">
                      Lv.{levelInfo.level} · {levelInfo.safeXp} XP
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}

            <Badge variant="indigo" className="hidden xl:inline-flex">
              {roleLabel}
            </Badge>
            {headerAction}
          </div>
        </header>

        {/* Mobile tap-away backdrop for active header popovers */}
        {openPopover && openPopover !== "search" ? (
          <div
            aria-hidden="true"
            onClick={() => setOpenPopover(null)}
            className="fixed inset-0 top-16 z-20 bg-[#0F172A]/15 backdrop-blur-[1px] sm:hidden"
          />
        ) : null}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>

        {/* Interactive Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6ECF5] bg-white/95 px-2 py-1.5 backdrop-blur-xl shadow-[0_-8px_24px_-16px_rgba(15,23,42,0.14)] lg:hidden"
          style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
            {mobileBottomItems.map((item) => {
              const Icon = ICONS[item.icon];
              const isActive = isNavItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium transition-colors",
                    isActive
                      ? "bg-[#EEF2FF] text-[#2457D6] font-semibold"
                      : "text-slate-500 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-[#3B1DF7]" : "text-slate-400"
                    )}
                  />
                  <span className="max-w-full truncate">
                    {item.label.split(" ")[0]}
                  </span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open all navigation sections"
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium text-slate-500 transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
            >
              <Menu className="h-4 w-4 shrink-0 text-slate-400" />
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
