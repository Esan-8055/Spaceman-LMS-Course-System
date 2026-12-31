"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ClipboardCheck,
  FileText,
  MessageSquare,
  PlayCircle,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ModuleBook {
  id: string;
  number: string;
  spineTitle: string;
  coverTitle: string;
  coverSubtitle: string;
  description: string;
  highlights: [string, string];
  href: string;
  ctaLabel: string;
  icon: "play" | "file" | "exam" | "chart" | "trophy" | "message";
  spineBg: string;
  spineText: string;
  coverVariant: "sapphire" | "glacier" | "charcoal" | "aurora" | "obsidian" | "swiss";
}

const MODULE_BOOKS: readonly ModuleBook[] = [
  {
    id: "video-lessons",
    number: "01",
    spineTitle: "Video Lessons",
    coverTitle: "Video\nLessons",
    coverSubtitle: "Structured 14-Unit Learning",
    description:
      "Privacy-enhanced YouTube lesson player with unit navigation, resume pointers, and paired PDF notes.",
    highlights: ["Resume where you left off", "Unit & lesson completion %"],
    href: "/courses",
    ctaLabel: "Open Courses",
    icon: "play",
    spineBg: "#1D4ED8",
    spineText: "#FFFFFF",
    coverVariant: "sapphire",
  },
  {
    id: "study-materials",
    number: "02",
    spineTitle: "Study Materials",
    coverTitle: "Study\nNotes",
    coverSubtitle: "Unit & Topic PDF Library",
    description:
      "Centralized PDF notes and reference handouts delivered securely via Cloudinary with instant preview.",
    highlights: ["Unit-wise organization", "One-click download control"],
    href: "/register",
    ctaLabel: "Get Access",
    icon: "file",
    spineBg: "#E6EEF7",
    spineText: "#0F172A",
    coverVariant: "glacier",
  },
  {
    id: "cbt-exams",
    number: "03",
    spineTitle: "CBT Examinations",
    coverTitle: "CBT\nExams",
    coverSubtitle: "NTA-Style Server-Scored Engine",
    description:
      "Daily, weekly, unit-wise, monthly, PYQ, and full-length mock tests with countdown timer and 5-state palette.",
    highlights: ["Part A / B / C attempt caps", "Protected server answer keys"],
    href: "/#exam-engine",
    ctaLabel: "Inspect Engine",
    icon: "exam",
    spineBg: "#21242B",
    spineText: "#F8FAFC",
    coverVariant: "charcoal",
  },
  {
    id: "analytics",
    number: "04",
    spineTitle: "Smart Analytics",
    coverTitle: "Smart\nAnalytics",
    coverSubtitle: "Unit Accuracy & Weak Topics",
    description:
      "Real Firestore results with score trends, answer distribution charts, and direct links to revise weak lessons.",
    highlights: ["Recharts visual reports", "Topic remediation links"],
    href: "/#portals",
    ctaLabel: "Explore Portals",
    icon: "chart",
    spineBg: "#EDF1F9",
    spineText: "#0F172A",
    coverVariant: "aurora",
  },
  {
    id: "gamification",
    number: "05",
    spineTitle: "Streaks & XP",
    coverTitle: "Streaks\n& XP",
    coverSubtitle: "Habit-Driven Motivation",
    description:
      "Server-validated XP ledger, daily study streaks, achievement badges, and weekly/monthly leaderboards.",
    highlights: ["Anti-farming XP ledger", "Weekly & monthly ranks"],
    href: "/register",
    ctaLabel: "Join Cohort",
    icon: "trophy",
    spineBg: "#2A2F3D",
    spineText: "#F1F5F9",
    coverVariant: "obsidian",
  },
  {
    id: "doubts",
    number: "06",
    spineTitle: "Ask Faculty",
    coverTitle: "Ask\nFaculty",
    coverSubtitle: "Threaded Doubt Resolution",
    description:
      "Unit-scoped doubt tickets with Open, In Progress, and Resolved status tracking and direct faculty replies.",
    highlights: ["Course & unit tagging", "Tracked faculty threads"],
    href: "/#portals",
    ctaLabel: "View Workspaces",
    icon: "message",
    spineBg: "#C7CBD2",
    spineText: "#0F172A",
    coverVariant: "swiss",
  },
];

function ModuleIcon({
  name,
  className,
}: {
  name: ModuleBook["icon"];
  className?: string;
}) {
  switch (name) {
    case "play":
      return <PlayCircle className={className} aria-hidden="true" />;
    case "file":
      return <FileText className={className} aria-hidden="true" />;
    case "exam":
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case "chart":
      return <BarChart3 className={className} aria-hidden="true" />;
    case "trophy":
      return <Trophy className={className} aria-hidden="true" />;
    case "message":
      return <MessageSquare className={className} aria-hidden="true" />;
  }
}

function getCoverClasses(variant: ModuleBook["coverVariant"]) {
  switch (variant) {
    case "sapphire":
      return {
        surface:
          "bg-[linear-gradient(155deg,#1D4ED8_0%,#1D46B0_52%,#142F7A_100%)] text-white",
        meta: "text-blue-100",
        desc: "text-blue-50/95",
        pill: "bg-white/15 text-white border border-white/20",
        link: "text-white hover:text-blue-200",
        border: "border-white/20",
      };
    case "glacier":
      return {
        surface: "bg-[#F3F7FC] text-[#0F172A]",
        meta: "text-[#2457D6]",
        desc: "text-slate-600",
        pill: "bg-white/90 text-[#0F172A] border border-[#DCE6F2]",
        link: "text-[#0F172A] hover:text-[#2457D6]",
        border: "border-[#DCE6F2]",
      };
    case "charcoal":
      return {
        surface:
          "bg-[linear-gradient(155deg,#252A34_0%,#15181F_55%,#0C0E13_100%)] text-white",
        meta: "text-slate-300",
        desc: "text-slate-300/90",
        pill: "bg-white/12 text-white",
        link: "text-white hover:text-blue-300",
        border: "border-white/15",
      };
    case "aurora":
      return {
        surface:
          "bg-[radial-gradient(circle_at_50%_40%,#BBD7FA_0%,#D9E8FC_34%,#EEF4FD_62%,#FFFFFF_90%)] text-[#0F172A]",
        meta: "text-[#2457D6]",
        desc: "text-slate-700",
        pill: "bg-white/85 text-[#0F172A] border border-[#DCE6F2]",
        link: "text-[#0F172A] hover:text-[#2457D6]",
        border: "border-[#DCE6F2]",
      };
    case "obsidian":
      return {
        surface:
          "bg-[linear-gradient(160deg,#1F2330_0%,#12151E_65%,#090B10_100%)] text-white",
        meta: "text-sky-300",
        desc: "text-slate-300",
        pill: "bg-white/10 text-sky-100",
        link: "text-white hover:text-sky-300",
        border: "border-white/12",
      };
    case "swiss":
      return {
        surface: "bg-white text-[#0F172A]",
        meta: "text-[#2457D6]",
        desc: "text-slate-700",
        pill: "bg-[#0F172A] text-white",
        link: "text-[#0F172A] hover:text-[#2457D6]",
        border: "border-[#DCE6F2]",
      };
  }
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Exact 3D perpendicular hardcover book-shelf scroll engine matching the reference video (00:04 – 00:16):
 * - Pure black gallery backdrop with flanked hairline `PLATFORM MODULES` header
 * - Smooth entrance lift from bottom edge (0% -> 10% scroll)
 * - Real mathematical 90° hinged 3D rotation per book:
 *     visualWidth = spineW * cos(rad) + coverW * sin(rad)
 *   so BOTH the foreshortened spine AND angled front cover show simultaneously mid-turn
 *   with directional Lambert lighting (shadow darkens whichever face turns away from camera).
 * - Smooth horizontal pan keeps the active open cover centered across 01 -> 06 (and 06 -> 01 in reverse).
 */
export function PlatformModulesShelf() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stageContentRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pivotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const spineShadeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const coverShadeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const coverRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  useEffect(() => {
    const runway = runwayRef.current;
    const stageContent = stageContentRef.current;
    const track = trackRef.current;
    if (!runway || !stageContent || !track) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const applyFrame = () => {
      rafId = 0;
      const isDesktop = window.innerWidth >= 768;
      if (!isDesktop || motionQuery.matches) return;

      const rect = runway.getBoundingClientRect();
      const totalScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
      const raw = clamp(-rect.top / totalScroll, 0, 1);

      // Phase A (0 -> 0.11): whole stage rises smoothly from bottom edge like video 00:04.0 -> 00:05.0
      const enterT = 1 - Math.pow(1 - clamp(raw / 0.11, 0, 1), 3);
      // Phase C (0.93 -> 1.0): subtle upward release lift into next section
      const exitT = clamp((raw - 0.93) / 0.07, 0, 1);
      const stageY = (1 - enterT) * 180 - exitT * 42;
      stageContent.style.transform = `translate3d(0, ${stageY.toFixed(1)}px, 0)`;

      // Phase B (0.08 -> 0.93): continuous floating book index 0 .. 5
      const flipProgress = clamp((raw - 0.08) / 0.85, 0, 1);
      const maxIdx = MODULE_BOOKS.length - 1;
      const floatIdx = flipProgress * maxIdx;
      const nearest = Math.round(floatIdx);
      setActiveIndex((prev) => (prev === nearest ? prev : nearest));

      const isLarge = window.innerWidth >= 1024;
      const spineW = isLarge ? 74 : 56;
      const coverW = isLarge ? 360 : 284;
      const gap = isLarge ? 22 : 14;

      // Compute true projected widths & centers so the active open book stays perfectly centered
      const widths: number[] = [];
      let totalRowW = 0;
      for (let i = 0; i < MODULE_BOOKS.length; i++) {
        const dist = Math.abs(floatIdx - i);
        const open = smoothstep(1 - dist);
        const rad = (open * Math.PI) / 2;
        const projW = spineW * Math.cos(rad) + coverW * Math.sin(rad);
        widths.push(projW);
        totalRowW += projW + (i < MODULE_BOOKS.length - 1 ? gap : 0);
      }

      // Compute ideal horizontal pan to keep the interpolated active book centered in spotlight
      const bookCenters: number[] = [];
      let cursor = -totalRowW / 2;
      for (let i = 0; i < MODULE_BOOKS.length; i++) {
        bookCenters.push(cursor + widths[i] / 2);
        cursor += widths[i] + gap;
      }
      const lo = Math.floor(floatIdx);
      const hi = Math.min(maxIdx, lo + 1);
      const frac = floatIdx - lo;
      const targetCenter = bookCenters[lo] * (1 - frac) + bookCenters[hi] * frac;
      const panX = -targetCenter * 0.48;
      track.style.transform = `translate3d(${panX.toFixed(1)}px, 0, 0)`;

      // Apply exact hinged 3D box transform & Lambert shading to every book
      for (let i = 0; i < MODULE_BOOKS.length; i++) {
        const slotEl = slotRefs.current[i];
        const pivotEl = pivotRefs.current[i];
        const spineShadeEl = spineShadeRefs.current[i];
        const coverShadeEl = coverShadeRefs.current[i];
        const coverEl = coverRefs.current[i];
        if (!slotEl || !pivotEl) continue;

        const dist = Math.abs(floatIdx - i);
        const open = smoothstep(1 - dist);
        const rad = (open * Math.PI) / 2;
        const deg = open * 90; // 0° = spine straight-on, 90° = cover straight-on
        const projW = widths[i];

        // Exact geometric midpoint offset so hinged 3D spine+cover stay centered in slot at every angle
        const centerOffsetX = -(coverW * Math.sin(rad)) / 2;

        slotEl.style.width = `${projW.toFixed(1)}px`;
        slotEl.style.zIndex = String(Math.round(10 + open * 30));

        pivotEl.style.transform = `translate3d(${centerOffsetX.toFixed(1)}px, 0, ${(open * 28).toFixed(1)}px) rotateY(${(-deg).toFixed(2)}deg)`;

        // Directional physical lighting: subtle slate shadow on angled faces for glacier-pearl stage
        if (spineShadeEl) {
          spineShadeEl.style.opacity = (Math.sin(rad) * 0.24).toFixed(3);
        }
        if (coverShadeEl) {
          coverShadeEl.style.opacity = (Math.cos(rad) * 0.26).toFixed(3);
        }
        if (coverEl) {
          coverEl.style.pointerEvents = open > 0.65 ? "auto" : "none";
        }
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${flipProgress.toFixed(4)})`;
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyFrame);
      }
    };

    applyFrame();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const scrollToBook = useCallback((idx: number) => {
    setActiveIndex(idx);
    const runway = runwayRef.current;
    if (!runway || window.innerWidth < 768) return;

    const totalScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
    const targetFlip = idx / (MODULE_BOOKS.length - 1);
    const targetRaw = 0.08 + targetFlip * 0.85;
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: runwayTop + targetRaw * totalScroll,
      behavior: "smooth",
    });
  }, []);

  return (
    <section
      id="platform"
      ref={runwayRef}
      aria-label="Platform Modules"
      className="relative border-t border-[#E6DDD0] bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6EE_28%,#F3ECE0_75%,#EDE4D3_100%)] text-[#0F172A] md:h-[360vh]"
    >
      {/* Premium Light White & Warm Beige Sticky Showcase Viewport */}
      <div className="relative overflow-hidden py-14 md:sticky md:top-16 md:flex md:h-[calc(100svh-4rem)] md:flex-col md:justify-center md:py-0">
        <div
          ref={stageContentRef}
          className="relative mx-auto w-full max-w-7xl px-4 will-change-transform sm:px-6 lg:px-8"
        >
          {/* Signature Flanked Hairline Title */}
          <div className="mx-auto flex max-w-[740px] items-center justify-center gap-5 sm:gap-7">
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-[#0F172A]/16"
            />
            <h2 className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#0F172A]/80 sm:text-[12px]">
              Platform Modules
            </h2>
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-[#0F172A]/16"
            />
          </div>

          {/* True 3D Perpendicular Book Rig Stage (Desktop & Tablet) */}
          <div
            className="mt-8 hidden items-center justify-center md:flex lg:mt-10"
            style={{
              perspective: "1750px",
              perspectiveOrigin: "50% 48%",
            }}
          >
            <div
              ref={trackRef}
              className="flex items-center justify-center gap-[14px] will-change-transform lg:gap-[22px]"
              style={{ transformStyle: "preserve-3d" }}
            >
              {MODULE_BOOKS.map((book, idx) => {
                const isSelected = idx === activeIndex;
                const cover = getCoverClasses(book.coverVariant);

                return (
                  <div
                    key={book.id}
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    className="relative flex h-[380px] shrink-0 items-center justify-center lg:h-[min(480px,calc(100svh-14.5rem))]"
                    style={{
                      width: idx === 0 ? "360px" : "74px",
                      transformStyle: "preserve-3d",
                    }}
                  >
                    {/* True 3D Hinged Book Cube */}
                    <div
                      ref={(el) => {
                        pivotRefs.current[idx] = el;
                      }}
                      className="relative h-full w-[56px] will-change-transform lg:w-[74px]"
                      style={{
                        transformStyle: "preserve-3d",
                        transformOrigin: "50% 50% 0px",
                        transform: idx === 0 ? "rotateY(-90deg)" : "rotateY(0deg)",
                      }}
                    >
                      {/* SPINE FACE (front-facing at rotateY = 0deg) */}
                      <button
                        type="button"
                        onClick={() => scrollToBook(idx)}
                        aria-label={`Inspect module ${book.number}: ${book.spineTitle}`}
                        aria-pressed={isSelected}
                        style={{
                          backgroundColor: book.spineBg,
                          color: book.spineText,
                          transform: "translateZ(0px)",
                          backfaceVisibility: "hidden",
                        }}
                        className="absolute inset-0 flex h-full w-full cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[3px] border border-[#0F172A]/15 py-6 shadow-[0_14px_30px_-14px_rgba(15,23,42,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-[3px] w-px bg-white/35"
                        />
                        <span
                          ref={(el) => {
                            spineShadeRefs.current[idx] = el;
                          }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-black"
                          style={{ opacity: idx === 0 ? 0.24 : 0 }}
                        />
                        <span className="relative z-10 text-[10px] font-bold tracking-[0.16em] opacity-75 lg:text-[11px]">
                          {book.number}
                        </span>
                        <span
                          className="relative z-10 select-none whitespace-nowrap text-[14px] font-semibold tracking-[0.06em] lg:text-[15px]"
                          style={{ writingMode: "vertical-rl" }}
                        >
                          {book.spineTitle}
                        </span>
                        <ModuleIcon
                          name={book.icon}
                          className="relative z-10 h-4 w-4 opacity-80 lg:h-[18px] lg:w-[18px]"
                        />
                      </button>

                      {/* FRONT COVER FACE (hinged perpendicularly on right edge of spine!) */}
                      <div
                        ref={(el) => {
                          coverRefs.current[idx] = el;
                        }}
                        aria-hidden={!isSelected}
                        style={{
                          transform: "rotateY(90deg)",
                          transformOrigin: "left center",
                          left: "100%",
                          backfaceVisibility: "hidden",
                          pointerEvents: idx === 0 ? "auto" : "none",
                        }}
                        className={cn(
                          "absolute top-0 flex h-full w-[284px] flex-col justify-between overflow-hidden rounded-r-[6px] border-y border-r p-7 shadow-[0_26px_54px_-18px_rgba(15,23,42,0.26)] lg:w-[360px] lg:p-9",
                          cover.surface,
                          cover.border
                        )}
                      >
                        {/* Dynamic physical shading as cover turns into view */}
                        <span
                          ref={(el) => {
                            coverShadeRefs.current[idx] = el;
                          }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-20 bg-black"
                          style={{ opacity: idx === 0 ? 0 : 0.26 }}
                        />
                        {/* Realistic left binding crease */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3.5 bg-gradient-to-r from-black/18 to-transparent"
                        />

                        <div className="relative z-10">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "text-[11px] font-bold uppercase tracking-[0.2em]",
                                cover.meta
                              )}
                            >
                              Module {book.number}
                            </span>
                            <ModuleIcon
                              name={book.icon}
                              className={cn("h-5 w-5 lg:h-6 lg:w-6", cover.meta)}
                            />
                          </div>

                          <h3 className="mt-5 whitespace-pre-line text-3xl font-bold leading-[1.0] tracking-[-0.035em] lg:text-[2.65rem]">
                            {book.coverTitle}
                          </h3>

                          <p
                            className={cn(
                              "mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] lg:text-xs",
                              cover.meta
                            )}
                          >
                            {book.coverSubtitle}
                          </p>

                          <p
                            className={cn(
                              "mt-4 text-[13px] leading-relaxed lg:text-[15px]",
                              cover.desc
                            )}
                          >
                            {book.description}
                          </p>
                        </div>

                        <div className="relative z-10 space-y-4">
                          <div className="flex flex-col gap-2">
                            {book.highlights.map((item) => (
                              <span
                                key={item}
                                className={cn(
                                  "inline-flex w-fit items-center rounded-md px-3 py-1.5 text-[11px] font-medium lg:text-xs",
                                  cover.pill
                                )}
                              >
                                {item}
                              </span>
                            ))}
                          </div>

                          <Link
                            href={book.href}
                            tabIndex={isSelected ? 0 : -1}
                            className={cn(
                              "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors lg:text-xs",
                              cover.link
                            )}
                          >
                            {book.ctaLabel}
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Minimal Scroll Indicator */}
          <div className="mx-auto mt-8 hidden max-w-[400px] flex-col items-center gap-2 md:flex lg:mt-10">
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#0F172A]/12">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-[#2457D6]"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#0F172A]/65">
              {MODULE_BOOKS[activeIndex]?.number} / 06 ·{" "}
              {MODULE_BOOKS[activeIndex]?.spineTitle}
            </p>
          </div>

          {/* Mobile Accordion Stack */}
          <div className="mt-8 space-y-2.5 md:hidden">
            {MODULE_BOOKS.map((book, idx) => {
              const isOpen = idx === activeIndex;
              const cover = getCoverClasses(book.coverVariant);

              return (
                <div
                  key={book.id}
                  className="overflow-hidden rounded-2xl border border-[#DCE5F0] shadow-[0_10px_24px_-12px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.75)]"
                >
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-expanded={isOpen}
                    style={{
                      backgroundColor: book.spineBg,
                      color: book.spineText,
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-[11px] font-bold tracking-[0.16em] opacity-70">
                        {book.number}
                      </span>
                      <span className="text-sm font-semibold">
                        {book.spineTitle}
                      </span>
                    </span>
                    <ModuleIcon name={book.icon} className="h-4 w-4 opacity-80" />
                  </button>

                  {isOpen ? (
                    <div className={cn("space-y-3 p-5", cover.surface)}>
                      <p
                        className={cn(
                          "text-xs font-semibold uppercase tracking-[0.12em]",
                          cover.meta
                        )}
                      >
                        {book.coverSubtitle}
                      </p>
                      <p className={cn("text-sm leading-relaxed", cover.desc)}>
                        {book.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {book.highlights.map((h) => (
                          <span
                            key={h}
                            className={cn(
                              "rounded-md px-2.5 py-1 text-[11px] font-medium",
                              cover.pill
                            )}
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                      <Link
                        href={book.href}
                        className={cn(
                          "inline-flex items-center gap-1.5 pt-1 text-xs font-bold uppercase tracking-[0.12em]",
                          cover.link
                        )}
                      >
                        {book.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
