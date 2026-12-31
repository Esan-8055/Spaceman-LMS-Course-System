"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarCheck2,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  History,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BounceCards, type BounceCardItem } from "@/components/landing/bounce-cards";

interface NtaPaletteState {
  label: string;
  badgeClass: string;
  dotClass: string;
}

const NTA_PALETTE_STATES: readonly NtaPaletteState[] = [
  {
    label: "Not Visited",
    badgeClass: "bg-[#F2F6FA] text-slate-600 border-[#DCE5F0]",
    dotClass: "bg-slate-400",
  },
  {
    label: "Not Answered",
    badgeClass: "bg-red-500 text-white border-red-600/30",
    dotClass: "bg-red-500",
  },
  {
    label: "Answered",
    badgeClass: "bg-emerald-600 text-white border-emerald-700/30",
    dotClass: "bg-emerald-600",
  },
  {
    label: "Marked for Review",
    badgeClass: "bg-violet-600 text-white border-violet-700/30",
    dotClass: "bg-violet-600",
  },
  {
    label: "Answered & Marked",
    badgeClass: "bg-indigo-700 text-white border-indigo-800/30",
    dotClass: "bg-indigo-700",
  },
];

interface ExamChip {
  label: string;
  className: string;
}

interface ExamModeCard {
  id: string;
  header: string;
  title: string;
  description: string;
  icon: LucideIcon;
  cardSurface: string;
  textTone: "dark" | "light";
  chips: readonly [ExamChip, ExamChip, ExamChip];
}

const EXAM_MODE_CARDS: readonly ExamModeCard[] = [
  {
    id: "daily-practice",
    header: "DAILY PRACTICE",
    title: "Daily Practice",
    description:
      "Short timed drills built for consistent revision with server-checked answer keys and instant topic feedback.",
    icon: CalendarCheck2,
    cardSurface:
      "bg-[linear-gradient(155deg,#101A36_0%,#182954_60%,#2457D6_100%)] text-white",
    textTone: "light",
    chips: [
      { label: "Answered", className: "bg-emerald-500 text-white" },
      { label: "15–20 MCQs", className: "bg-white/15 text-white" },
      { label: "Instant Key", className: "bg-white/20 text-blue-100" },
    ],
  },
  {
    id: "weekly-test",
    header: "WEEKLY TEST",
    title: "Weekly Test",
    description:
      "Scheduled weekly checkpoints enforcing start/end windows, attempt limits, and duplicate-submission locks.",
    icon: CalendarRange,
    cardSurface:
      "bg-[linear-gradient(155deg,#FFFFFF_0%,#F4F8FC_100%)] text-[#0F172A]",
    textTone: "dark",
    chips: [
      { label: "Not Answered", className: "bg-red-500 text-white" },
      { label: "Timed Window", className: "bg-[#ECF3FF] text-[#2457D6]" },
      { label: "Max Attempts", className: "bg-[#F2F6FA] text-[#0F172A]" },
    ],
  },
  {
    id: "unit-wise-test",
    header: "UNIT-WISE TEST",
    title: "Unit-Wise Test",
    description:
      "Targeted assessments aligned to each CSIR-NET syllabus unit with post-exam links straight to weak lessons.",
    icon: BookOpenCheck,
    cardSurface:
      "bg-[linear-gradient(155deg,#1D4ED8_0%,#1D46B0_55%,#142F7A_100%)] text-white",
    textTone: "light",
    chips: [
      { label: "Marked", className: "bg-violet-500 text-white" },
      { label: "14-Unit Map", className: "bg-white/15 text-white" },
      { label: "Lesson Links", className: "bg-white/20 text-blue-100" },
    ],
  },
  {
    id: "monthly-exam",
    header: "MONTHLY EXAM",
    title: "Monthly Exam",
    description:
      "Cumulative multi-unit evaluations with negative marking rules, eligibility checks, and cohort percentile scoring.",
    icon: Award,
    cardSurface:
      "bg-[linear-gradient(155deg,#FAF6EE_0%,#F2EAE0_100%)] text-[#0F172A]",
    textTone: "dark",
    chips: [
      { label: "Ans & Marked", className: "bg-indigo-700 text-white" },
      { label: "Neg. Marking", className: "bg-white/80 text-[#0F172A]" },
      { label: "Server Check", className: "bg-[#ECF3FF] text-[#2457D6]" },
    ],
  },
  {
    id: "pyq-practice",
    header: "PYQ PRACTICE",
    title: "PYQ Practice",
    description:
      "Previous-year CSIR-NET question sets structured by Part A, B, and C rules for authentic pattern familiarity.",
    icon: History,
    cardSurface:
      "bg-[linear-gradient(155deg,#1F2430_0%,#11151C_100%)] text-white",
    textTone: "light",
    chips: [
      { label: "Not Visited", className: "bg-white/20 text-slate-100" },
      { label: "Past Papers", className: "bg-white/15 text-white" },
      { label: "Part A / B / C", className: "bg-sky-400/20 text-sky-200" },
    ],
  },
  {
    id: "full-length-mock",
    header: "FULL-LENGTH MOCK",
    title: "Full-Length Mock",
    description:
      "Full-duration NTA CBT simulation combining countdown timer, section attempt caps, and 5-state palette.",
    icon: ShieldCheck,
    cardSurface:
      "bg-[linear-gradient(155deg,#0E4D3C_0%,#0A382B_100%)] text-white",
    textTone: "light",
    chips: [
      { label: "Answered", className: "bg-emerald-500 text-white" },
      { label: "Part A / B / C", className: "bg-white/15 text-white" },
      { label: "5-State Mode", className: "bg-white/20 text-emerald-100" },
    ],
  },
];

const PLATFORM_SPECS = [
  { value: "100%", label: "Server-side scoring" },
  { value: "6 Modes", label: "Daily to Full-Length Mock" },
  { value: "5 States", label: "NTA question palette" },
] as const;

// Orbital geometry inside a 600x600 coordinate space
const ORBIT_SIZE = 600;
const ORBIT_CX = 300;
const ORBIT_CY = 300;
const ORBIT_RADIUS = 244;
const ORB_COUNT = EXAM_MODE_CARDS.length;
const BASE_STATIC_ANGLE_DEG = 132;
const ORBIT_SPEED_DEG_PER_SEC = 19;
const DECK_AUTOPLAY_MS = 4200;

function buildCometPath(cx: number, cy: number, radius: number): string {
  // Tapered curved comet tail extending +34deg behind an orb centered at 0deg (cx + radius, cy).
  // Moving counter-clockwise (decreasing screen angle) places +34deg directly behind the orb.
  const tailAngleRad = (34 * Math.PI) / 180;
  const headHalfWidth = 25;
  const tailHalfWidth = 3.5;

  const rOuterHead = radius + headHalfWidth;
  const rInnerHead = radius - headHalfWidth;
  const rOuterTail = radius + tailHalfWidth;
  const rInnerTail = radius - tailHalfWidth;

  const cosT = Math.cos(tailAngleRad);
  const sinT = Math.sin(tailAngleRad);

  const hxOut = cx + rOuterHead;
  const hyOut = cy;
  const txOut = cx + rOuterTail * cosT;
  const tyOut = cy + rOuterTail * sinT;

  const txIn = cx + rInnerTail * cosT;
  const tyIn = cy + rInnerTail * sinT;
  const hxIn = cx + rInnerHead;
  const hyIn = cy;

  return [
    `M ${hxOut.toFixed(2)} ${hyOut.toFixed(2)}`,
    `A ${rOuterHead} ${rOuterHead} 0 0 1 ${txOut.toFixed(2)} ${tyOut.toFixed(2)}`,
    `A ${tailHalfWidth} ${tailHalfWidth} 0 0 1 ${txIn.toFixed(2)} ${tyIn.toFixed(2)}`,
    `A ${rInnerHead} ${rInnerHead} 0 0 0 ${hxIn.toFixed(2)} ${hyIn.toFixed(2)}`,
    `A ${headHalfWidth} ${headHalfWidth} 0 0 1 ${hxOut.toFixed(2)} ${hyOut.toFixed(2)}`,
    "Z",
  ].join(" ");
}

const COMET_PATH_D = buildCometPath(ORBIT_CX, ORBIT_CY, ORBIT_RADIUS);

export function ExamEngineOrbitalShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDeckPaused, setIsDeckPaused] = useState(false);
  const [isOrbitPaused, setIsOrbitPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const orbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const trailRefs = useRef<(SVGGElement | null)[]>([]);
  const angleOffsetRef = useRef(BASE_STATIC_ANGLE_DEG);
  const speedMultiplierRef = useRef(1);
  const orbitPausedRef = useRef(false);

  useEffect(() => {
    orbitPausedRef.current = isOrbitPaused;
  }, [isOrbitPaused]);

  // Respect prefers-reduced-motion dynamically
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();

    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  // Apply orbital positions directly to DOM refs (zero React re-renders per frame)
  const applyOrbitTransforms = useCallback((baseAngleDeg: number) => {
    for (let i = 0; i < ORB_COUNT; i++) {
      const deg = (baseAngleDeg + i * (360 / ORB_COUNT)) % 360;
      const rad = (deg * Math.PI) / 180;
      const x = ORBIT_CX + ORBIT_RADIUS * Math.cos(rad);
      const y = ORBIT_CY + ORBIT_RADIUS * Math.sin(rad);

      const orbEl = orbRefs.current[i];
      if (orbEl) {
        // Medallion stays 100% upright while traveling around the circular track
        orbEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }

      const trailEl = trailRefs.current[i];
      if (trailEl) {
        trailEl.setAttribute(
          "transform",
          `rotate(${deg.toFixed(2)} ${ORBIT_CX} ${ORBIT_CY})`
        );
      }
    }
  }, []);

  // Continuous smooth requestAnimationFrame loop (disabled under reduced motion)
  useEffect(() => {
    applyOrbitTransforms(angleOffsetRef.current);

    if (reducedMotion) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Smoothly ease speed to 0 on hover/focus so orbs are effortless to click
      const targetMultiplier = orbitPausedRef.current ? 0 : 1;
      speedMultiplierRef.current +=
        (targetMultiplier - speedMultiplierRef.current) * Math.min(1, dt * 8);

      angleOffsetRef.current =
        (angleOffsetRef.current -
          ORBIT_SPEED_DEG_PER_SEC * speedMultiplierRef.current * dt +
          360) %
        360;

      applyOrbitTransforms(angleOffsetRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyOrbitTransforms, reducedMotion]);

  // Auto-cycle stacked card deck (pauses on hover, focus, or reduced motion)
  useEffect(() => {
    if (reducedMotion || isDeckPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ORB_COUNT);
    }, DECK_AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [isDeckPaused, reducedMotion]);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + ORB_COUNT) % ORB_COUNT);
  }, []);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % ORB_COUNT);
  }, []);

  return (
    <section
      id="exam-engine"
      aria-labelledby="exam-engine-heading"
      className="relative overflow-hidden border-t border-[#E6E0D6] bg-[linear-gradient(135deg,#FFFFFF_0%,#FAF8F5_54%,#F4EFE6_100%)]"
    >
      {/* Subtle warm radial luminance behind the right orbital curve */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_70%_at_82%_50%,rgba(255,255,255,0.88)_0%,rgba(250,248,245,0)_72%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-12 md:gap-8">
          {/* LEFT COLUMN: Editorial Script + Warm Golden Watercolor Wash Header & Stacked Deck */}
          <div className="relative z-20 md:col-span-7 lg:col-span-6">
            {/* Organic golden-amber watercolor wash & ink splatter backdrop matching reference */}
            <svg
              aria-hidden="true"
              viewBox="0 0 600 580"
              className="pointer-events-none absolute -left-10 -top-8 z-0 h-[112%] w-[112%] opacity-90 [mask-image:radial-gradient(ellipse_74%_78%_at_42%_48%,black_48%,transparent_90%)]"
              fill="none"
            >
              <defs>
                <radialGradient id="amber-wash-1" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#DCA443" stopOpacity="0.24" />
                  <stop offset="55%" stopColor="#E5B96B" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="amber-wash-2" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#C98A2B" stopOpacity="0.2" />
                  <stop offset="65%" stopColor="#E6C27D" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft warm parchment watercolor blooms */}
              <ellipse cx="215" cy="115" rx="185" ry="95" fill="url(#amber-wash-1)" />
              <ellipse cx="145" cy="405" rx="170" ry="115" fill="url(#amber-wash-2)" />
              <ellipse cx="410" cy="390" rx="135" ry="95" fill="url(#amber-wash-1)" />

              {/* Organic dry-brush horizontal smudges */}
              <path
                d="M18 392C58 386 92 389 124 396C88 404 48 407 12 401Z"
                fill="#D49635"
                fillOpacity="0.38"
              />
              <path
                d="M416 426C446 418 476 422 492 435C468 446 436 444 416 426Z"
                fill="#C98A2B"
                fillOpacity="0.28"
              />

              {/* Delicate ink splatter droplets */}
              <circle cx="96" cy="54" r="3" fill="#D49635" fillOpacity="0.45" />
              <circle cx="114" cy="44" r="1.8" fill="#C98A2B" fillOpacity="0.55" />
              <circle cx="318" cy="38" r="5" fill="#D9A143" fillOpacity="0.32" />
              <circle cx="336" cy="56" r="2.2" fill="#C98A2B" fillOpacity="0.45" />
              <circle cx="352" cy="49" r="1.5" fill="#2457D6" fillOpacity="0.3" />
              <circle cx="445" cy="118" r="3.5" fill="#D9A143" fillOpacity="0.38" />
              <circle cx="468" cy="142" r="2" fill="#C98A2B" fillOpacity="0.4" />
              <circle cx="38" cy="342" r="4" fill="#D49635" fillOpacity="0.42" />
              <circle cx="24" cy="364" r="2.2" fill="#C98A2B" fillOpacity="0.5" />
              <circle cx="110" cy="528" r="6.5" fill="#D9A143" fillOpacity="0.32" />
              <circle cx="142" cy="548" r="3.2" fill="#C98A2B" fillOpacity="0.42" />
              <circle cx="164" cy="532" r="2" fill="#D49635" fillOpacity="0.5" />
              <circle cx="188" cy="554" r="4.5" fill="#E0AF57" fillOpacity="0.28" />
              <circle cx="458" cy="462" r="3" fill="#C98A2B" fillOpacity="0.36" />
              <circle cx="476" cy="480" r="1.8" fill="#2457D6" fillOpacity="0.26" />
            </svg>

            <div className="relative z-10">
              {/* Soft Pill Eyebrow */}
              <span className="inline-flex items-center gap-2 rounded-full border border-[#DCE5F0] bg-white/95 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2457D6] shadow-[0_6px_16px_-6px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.98)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#2457D6]"
                />
                ONLINE EXAMINATION ENGINE
              </span>

              {/* Overlapping Expressive Script + Crisp Editorial Serif Heading */}
              <div className="relative mt-5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none mb-1 block select-none font-serif text-[2.2rem] font-normal italic leading-none tracking-[-0.02em] text-[#C88B2B]/90 sm:text-[2.65rem] lg:mb-1.5 lg:ml-1 lg:text-[2.85rem]"
                  style={{ transform: "rotate(-3deg)", transformOrigin: "left center" }}
                >
                  Precision
                </span>

                <h2
                  id="exam-engine-heading"
                  className="relative z-10 font-serif text-[2.05rem] font-bold leading-[1.08] tracking-[-0.02em] text-[#0F172A] sm:text-[2.55rem] lg:text-[2.9rem]"
                >
                  CBT Exam Engine.
                  <span className="block font-sans text-[1.45rem] font-extrabold tracking-tight text-[#0F172A]/90 sm:text-[1.75rem] lg:text-[1.95rem]">
                    Built for CSIR-NET Rigor.
                  </span>
                </h2>
              </div>

              {/* Concise 2-line Subtitle */}
              <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                Authentic test-day execution with server-verified timers, Part
                A/B/C section rules, negative marking, and fair automated
                scoring.
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/exams"
                  className="inline-flex items-center gap-2 rounded-full bg-[#11151C] py-2 pl-5 pr-2 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(15,23,42,0.48),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-[background-color,transform] hover:-translate-y-[1px] hover:bg-[#1E2634] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2"
                >
                  <span>Open Exam Portal</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#11151C]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
                <Link
                  href="/results"
                  className="inline-flex items-center rounded-full border border-[#DCE5F0] bg-white/95 px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-[0_8px_18px_-8px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.98)] transition-[background-color,border-color,transform] hover:-translate-y-[1px] hover:border-[#C5D5E8] hover:bg-[#F2F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2"
                >
                  View Results
                </Link>
              </div>

              {/* Interactive BounceCards Mode Fan */}
              <div
                className="mt-8 max-w-[540px]"
                onMouseEnter={() => setIsDeckPaused(true)}
                onMouseLeave={() => setIsDeckPaused(false)}
                onFocusCapture={() => setIsDeckPaused(true)}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setIsDeckPaused(false);
                  }
                }}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    YOUR EXAM ENGINE MODES
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="mr-1 font-mono text-[11px] font-semibold text-[#0F172A]/60">
                      {String(activeIndex + 1).padStart(2, "0")}/
                      {String(ORB_COUNT).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous exam mode"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#0F172A] shadow-xs transition-colors hover:bg-[#F2F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next exam mode"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#0F172A] shadow-xs transition-colors hover:bg-[#F2F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Mobile (< sm): Full-Width Interactive Active Exam Mode Card (no tiny fan overflow) */}
                {(() => {
                  const activeCard = EXAM_MODE_CARDS[activeIndex] ?? EXAM_MODE_CARDS[0];
                  const ActiveIcon = activeCard.icon;
                  const isLightText = activeCard.textTone === "light";
                  return (
                    <div className="sm:hidden">
                      <div
                        className={cn(
                          "rounded-3xl border border-white/80 p-5 shadow-[0_18px_36px_-16px_rgba(15,23,42,0.2)] transition-all duration-300",
                          activeCard.cardSurface
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "font-mono text-xs font-bold tracking-wider",
                              isLightText ? "text-white/80" : "text-[#2457D6]"
                            )}
                          >
                            {String(activeIndex + 1).padStart(2, "0")} /{" "}
                            {String(ORB_COUNT).padStart(2, "0")}
                          </span>
                          <span
                            className={cn(
                              "flex h-9 w-9 items-center justify-center rounded-xl",
                              isLightText
                                ? "bg-white/15 text-white"
                                : "bg-[#101A36] text-white"
                            )}
                          >
                            <ActiveIcon className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>
                        <h3 className="mt-3 text-lg font-extrabold tracking-tight">
                          {activeCard.title}
                        </h3>
                        <p
                          className={cn(
                            "mt-1.5 text-sm leading-relaxed",
                            isLightText ? "text-white/85" : "text-slate-600"
                          )}
                        >
                          {activeCard.description}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          {activeCard.chips.map((chip) => (
                            <span
                              key={chip.label}
                              className={cn(
                                "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                                chip.className
                              )}
                            >
                              {chip.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="hidden sm:block">
                <BounceCards
                  items={EXAM_MODE_CARDS.map((card, idx): BounceCardItem => {
                    const Icon = card.icon;
                    const isLightText = card.textTone === "light";
                    return {
                      id: card.id,
                      label: `${card.title}: ${card.description}`,
                      content: (
                        <div
                          className={cn(
                            "flex h-full w-full flex-col justify-between p-4",
                            card.cardSurface
                          )}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={cn(
                                  "font-mono text-[10px] font-bold tracking-wider",
                                  isLightText ? "text-white/75" : "text-[#2457D6]"
                                )}
                              >
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <span
                                className={cn(
                                  "flex h-7 w-7 items-center justify-center rounded-xl",
                                  isLightText
                                    ? "bg-white/15 text-white"
                                    : "bg-[#101A36] text-white"
                                )}
                              >
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            </div>
                            <h3 className="mt-2.5 text-sm font-extrabold leading-tight tracking-tight">
                              {card.title}
                            </h3>
                            <p
                              className={cn(
                                "mt-1.5 line-clamp-3 text-[11px] leading-snug",
                                isLightText ? "text-white/80" : "text-slate-600"
                              )}
                            >
                              {card.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-1.5 pt-2">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider",
                                card.chips[0].className
                              )}
                            >
                              {card.chips[0].label}
                            </span>
                            <span
                              className={cn(
                                "truncate text-[9.5px] font-semibold",
                                isLightText ? "text-white/70" : "text-slate-500"
                              )}
                            >
                              {card.chips[1].label}
                            </span>
                          </div>
                        </div>
                      ),
                    };
                  })}
                  activeIndex={activeIndex}
                  onSelectIndex={setActiveIndex}
                  containerWidth={500}
                  containerHeight={280}
                  cardSize={200}
                  spread={85}
                  rotation={10}
                  arc={0}
                  pushDistance={160}
                  hoverScale={1.06}
                  bounciness={0.6}
                  animationDelay={0.5}
                  animationStagger={0.06}
                  borderWidth={5}
                  borderColor="#ffffff"
                  radius={25}
                  shadow
                  enableHover
                  reducedMotion={reducedMotion}
                />
                </div>

                {/* Deck Progress Dots */}
                <div
                  className="mt-2 flex items-center gap-2"
                  role="tablist"
                  aria-label="Exam mode selector"
                >
                  {EXAM_MODE_CARDS.map((card, index) => {
                    const isActive = index === activeIndex;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Show ${card.title}`}
                        onClick={() => setActiveIndex(index)}
                        className={cn(
                          "h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]",
                          isActive
                            ? "w-7 bg-[#2457D6]"
                            : "w-2 bg-[#0F172A]/20 hover:bg-[#0F172A]/40"
                        )}
                      />
                    );
                  })}
                </div>

                {/* Compact 5-State NTA Question Palette Strip */}
                <div className="mt-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {NTA_PALETTE_STATES.map((state) => (
                      <span
                        key={state.label}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                          state.badgeClass
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-1.5 w-1.5 rounded-full ring-1 ring-white/50",
                            state.dotClass
                          )}
                        />
                        {state.label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Reference-inspired Editorial Uppercase Micro-Copy Note */}
                <p className="mt-3.5 font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.1em] text-slate-500">
                  SERVER-VERIFIED TIMERS · PART A / B / C SECTION CAPS · ZERO
                  PRE-SUBMIT ANSWER LEAKS
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sweeping Orbital Dial + Comet Trails + Tucked KPI Specs */}
          <div className="relative md:col-span-5 lg:col-span-6">
            {/* Narrow Mobile (< md): Clean Horizontal Compact Orbital Strip + KPI Grid */}
            <div className="space-y-5 md:hidden">
              <div className="rounded-3xl clay-card p-4 backdrop-blur-sm">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Interactive Exam Modes
                </p>
                <div className="flex items-center justify-between gap-2 overflow-x-auto py-1">
                  {EXAM_MODE_CARDS.map((card, index) => {
                    const Icon = card.icon;
                    const isActive = index === activeIndex;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        aria-label={`Select ${card.title}`}
                        aria-pressed={isActive}
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]",
                          isActive
                            ? "border-[#2457D6] bg-[#2457D6] text-white shadow-[0_6px_18px_-4px_rgba(36,87,214,0.55)]"
                            : "border-white/20 bg-[#0F172A] text-white/90 hover:bg-[#162344]"
                        )}
                      >
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {PLATFORM_SPECS.map((spec) => (
                  <div
                    key={spec.value}
                    className="rounded-2xl clay-card p-3.5"
                  >
                    <div className="text-lg font-extrabold tracking-tight text-[#0F172A]">
                      {spec.value}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium leading-snug text-slate-500">
                      {spec.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tablet & Desktop (md+): Sweeping Curved Orbital Dial + Revolving Medallions */}
            <div
              className="relative hidden min-h-[500px] items-center justify-end md:flex lg:min-h-[540px]"
              onMouseEnter={() => setIsOrbitPaused(true)}
              onMouseLeave={() => setIsOrbitPaused(false)}
              onFocusCapture={() => setIsOrbitPaused(true)}
              onBlurCapture={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsOrbitPaused(false);
                }
              }}
            >
              {/* Fixed-coordinate 600x600 orbital stage docked cleanly along the right edge */}
              <div
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 right-[-245px] lg:right-[-205px] xl:right-[-180px] [mask-image:linear-gradient(to_right,black_58%,transparent_96%)]"
                style={{ width: ORBIT_SIZE, height: ORBIT_SIZE }}
              >
                {/* Frosted Ice-Glass Circular Track */}
                <svg
                  aria-hidden="true"
                  viewBox={`0 0 ${ORBIT_SIZE} ${ORBIT_SIZE}`}
                  className="absolute inset-0 h-full w-full overflow-visible"
                >
                  <defs>
                    <radialGradient
                      id="orbital-stone-ring"
                      cx="50%"
                      cy="50%"
                      r="50%"
                    >
                      <stop offset="68%" stopColor="#DCE8F5" stopOpacity="0.45" />
                      <stop offset="82%" stopColor="#D1E0F0" stopOpacity="0.9" />
                      <stop offset="93%" stopColor="#E4EEF8" stopOpacity="0.72" />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </radialGradient>

                    <linearGradient
                      id="comet-trail-grad"
                      gradientUnits="userSpaceOnUse"
                      x1={ORBIT_CX + ORBIT_RADIUS}
                      y1={ORBIT_CY}
                      x2={
                        ORBIT_CX +
                        ORBIT_RADIUS * Math.cos((34 * Math.PI) / 180)
                      }
                      y2={
                        ORBIT_CY +
                        ORBIT_RADIUS * Math.sin((34 * Math.PI) / 180)
                      }
                    >
                      <stop offset="0%" stopColor="#2457D6" stopOpacity="0.58" />
                      <stop offset="48%" stopColor="#0F172A" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
                    </linearGradient>

                    <linearGradient
                      id="comet-trail-active-grad"
                      gradientUnits="userSpaceOnUse"
                      x1={ORBIT_CX + ORBIT_RADIUS}
                      y1={ORBIT_CY}
                      x2={
                        ORBIT_CX +
                        ORBIT_RADIUS * Math.cos((34 * Math.PI) / 180)
                      }
                      y2={
                        ORBIT_CY +
                        ORBIT_RADIUS * Math.sin((34 * Math.PI) / 180)
                      }
                    >
                      <stop offset="0%" stopColor="#2457D6" stopOpacity="0.84" />
                      <stop offset="52%" stopColor="#2457D6" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#2457D6" stopOpacity="0" />
                    </linearGradient>

                    <filter
                      id="comet-motion-blur"
                      x="-40%"
                      y="-40%"
                      width="180%"
                      height="180%"
                    >
                      <feGaussianBlur stdDeviation="6.5" />
                    </filter>
                  </defs>

                  {/* Soft outer ambient glacier glow */}
                  <circle
                    cx={ORBIT_CX}
                    cy={ORBIT_CY}
                    r={ORBIT_RADIUS}
                    fill="none"
                    stroke="url(#orbital-stone-ring)"
                    strokeWidth="76"
                  />

                  {/* Frosted inner machined ring band */}
                  <circle
                    cx={ORBIT_CX}
                    cy={ORBIT_CY}
                    r={ORBIT_RADIUS}
                    fill="none"
                    stroke="rgba(218, 231, 245, 0.78)"
                    strokeWidth="62"
                  />

                  {/* Subtle inner and outer ring highlights */}
                  <circle
                    cx={ORBIT_CX}
                    cy={ORBIT_CY}
                    r={ORBIT_RADIUS - 31}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.92)"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={ORBIT_CX}
                    cy={ORBIT_CY}
                    r={ORBIT_RADIUS + 31}
                    fill="none"
                    stroke="rgba(15, 23, 42, 0.06)"
                    strokeWidth="1.25"
                  />

                  {/* Directional Comet Motion-Blur Trails behind each orb */}
                  {!reducedMotion &&
                    EXAM_MODE_CARDS.map((card, index) => {
                      const isActive = index === activeIndex;
                      return (
                        <g
                          key={`trail-${card.id}`}
                          ref={(el) => {
                            trailRefs.current[index] = el;
                          }}
                          opacity={isActive ? 0.92 : 0.65}
                        >
                          <path
                            d={COMET_PATH_D}
                            filter="url(#comet-motion-blur)"
                            fill={
                              isActive
                                ? "url(#comet-trail-active-grad)"
                                : "url(#comet-trail-grad)"
                            }
                          />
                        </g>
                      );
                    })}
                </svg>

                {/* 6 Revolving Upright Dark Medallions */}
                {EXAM_MODE_CARDS.map((card, index) => {
                  const Icon = card.icon;
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={card.id}
                      ref={(el) => {
                        orbRefs.current[index] = el;
                      }}
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      aria-label={`Select ${card.title} mode`}
                      aria-pressed={isActive}
                      title={card.title}
                      className={cn(
                        "pointer-events-auto absolute left-0 top-0 flex h-[58px] w-[58px] cursor-pointer items-center justify-center rounded-full border will-change-transform transition-[background-color,border-color,box-shadow] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2",
                        isActive
                          ? "border-white/75 bg-[#2457D6] text-white shadow-[0_12px_28px_-6px_rgba(36,87,214,0.65)] ring-4 ring-[#2457D6]/20"
                          : "border-white/30 bg-[#0F172A] text-white shadow-[0_12px_26px_-8px_rgba(15,23,42,0.55)] hover:bg-[#162344]"
                      )}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              {/* Tucked Platform Specs Inside Right Orbital Curve */}
              <div className="relative z-10 mr-1 max-w-[165px] space-y-6 py-8 text-left sm:mr-3 lg:mr-5 lg:max-w-[185px]">
                {PLATFORM_SPECS.map((spec) => (
                  <div key={spec.value}>
                    <div className="text-2xl font-extrabold tracking-tight text-[#0F172A] lg:text-[1.75rem]">
                      {spec.value}
                    </div>
                    <div className="mt-0.5 text-xs font-medium leading-snug text-slate-500">
                      {spec.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
