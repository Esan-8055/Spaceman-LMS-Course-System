"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import {
  STUDENT_TESTIMONIALS,
  type StudentTestimonial,
} from "@/data/testimonials";
import { cn } from "@/lib/utils";

interface TestimonialsShowcaseProps {
  showViewAllLink?: boolean;
}

const TOTAL = STUDENT_TESTIMONIALS.length;
const AUTO_SCROLL_PX_PER_SEC = 42;
const DESKTOP_CARD_SIZE = 340;
const MOBILE_CARD_SIZE = 300;
const CARD_GAP = 20;

const REPEATED_TESTIMONIALS = [
  ...STUDENT_TESTIMONIALS,
  ...STUDENT_TESTIMONIALS,
  ...STUDENT_TESTIMONIALS,
] as const;

function SquareTestimonialCard({
  item,
  isHighlighted,
  onSelect,
}: {
  item: StudentTestimonial;
  isHighlighted: boolean;
  onSelect: () => void;
}) {
  return (
    <article
      onClick={onSelect}
      className={cn(
        "flex h-[300px] w-[300px] shrink-0 cursor-pointer flex-col overflow-hidden rounded-[28px] border transition-[border-color,box-shadow,transform] duration-300 sm:h-[340px] sm:w-[340px]",
        isHighlighted
          ? "border-[#DCE6F2] bg-white shadow-[0_24px_50px_-18px_rgba(15,23,42,0.16),0_6px_16px_-6px_rgba(36,87,214,0.08),inset_0_1px_0_rgba(255,255,255,1)]"
          : "border-[#E4ECF4] bg-white/88 shadow-[0_14px_30px_-16px_rgba(15,23,42,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-0.5 hover:bg-white"
      )}
    >
      {/* Top Quote Body */}
      <div className="flex min-h-0 flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_14px_-6px_rgba(36,87,214,0.2)] sm:h-10 sm:w-10",
              isHighlighted
                ? "bg-[#ECF3FF] text-[#2457D6]"
                : "bg-[#F2F6FA] text-[#2457D6]/85"
            )}
          >
            <Quote className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
          </span>

          {item.achievement ? (
            <span className="truncate rounded-full border border-[#D4E3FA] bg-[#ECF3FF] px-2.5 py-1 text-[10px] font-semibold text-[#2457D6] sm:px-3 sm:text-[11px]">
              {item.achievement}
            </span>
          ) : null}
        </div>

        <blockquote className="mt-3.5 line-clamp-5 flex-1 text-[13px] leading-[1.6] text-slate-600 sm:mt-4 sm:line-clamp-6 sm:text-[14px]">
          “{item.quote}”
        </blockquote>
      </div>

      {/* Bottom Sculpted Author Footer */}
      <div className="flex shrink-0 items-center gap-3 border-t border-[#E3EAF2] bg-[#F4F8FC]/90 px-5 py-3.5 sm:px-6 sm:py-4">
        <span
          aria-hidden="true"
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ring-white shadow-[0_8px_18px_-6px_rgba(15,23,42,0.35),inset_0_1px_1px_rgba(255,255,255,0.35)] sm:h-11 sm:w-11 sm:text-sm",
            item.avatarBg
          )}
        >
          {item.initials}
        </span>

        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-[#0F172A]">
            {item.name}
          </p>
          <p className="truncate text-xs font-medium text-[#2457D6]">
            {item.affiliation}
          </p>
        </div>
      </div>
    </article>
  );
}

export function TestimonialsShowcase({
  showViewAllLink = true,
}: TestimonialsShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const pausedRef = useRef(false);
  const offsetRef = useRef(0);
  const targetOffsetRef = useRef<number | null>(null);
  const speedMultiplierRef = useRef(1);
  const lastActiveRef = useRef(0);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mediaQuery.matches);
    sync();
    mediaQuery.addEventListener("change", sync);
    return () => mediaQuery.removeEventListener("change", sync);
  }, []);

  const getGeometry = useCallback(() => {
    const viewportW = viewportRef.current?.clientWidth ?? 1200;
    const isSmall =
      typeof window !== "undefined" ? window.innerWidth < 640 : false;
    const cardSize = isSmall ? MOBILE_CARD_SIZE : DESKTOP_CARD_SIZE;
    const step = cardSize + CARD_GAP;
    const loopWidth = TOTAL * step;
    const centerShift = (viewportW - cardSize) / 2;
    return { step, loopWidth, centerShift };
  }, []);

  const applyTransform = useCallback(
    (rawOffset: number) => {
      const track = trackRef.current;
      if (!track) return;
      const { step, loopWidth, centerShift } = getGeometry();
      const wrapped = ((rawOffset % loopWidth) + loopWidth) % loopWidth;
      const tx = centerShift - (loopWidth + wrapped);
      track.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;

      const centeredIdx = Math.round(wrapped / step) % TOTAL;
      if (centeredIdx !== lastActiveRef.current) {
        lastActiveRef.current = centeredIdx;
        setActiveIndex(centeredIdx);
      }
    },
    [getGeometry]
  );

  // Continuous seamless auto-moving animation (pauses smoothly on hover/focus)
  useEffect(() => {
    applyTransform(offsetRef.current);

    const onResize = () => applyTransform(offsetRef.current);
    window.addEventListener("resize", onResize);

    if (reducedMotion) {
      return () => window.removeEventListener("resize", onResize);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const { loopWidth } = getGeometry();

      if (targetOffsetRef.current !== null) {
        // Ease toward manually selected card along shortest circular path
        const current =
          ((offsetRef.current % loopWidth) + loopWidth) % loopWidth;
        const target =
          ((targetOffsetRef.current % loopWidth) + loopWidth) % loopWidth;
        let diff = target - current;
        if (diff > loopWidth / 2) diff -= loopWidth;
        if (diff < -loopWidth / 2) diff += loopWidth;

        if (Math.abs(diff) < 1) {
          offsetRef.current = target;
          targetOffsetRef.current = null;
        } else {
          offsetRef.current =
            (current + diff * Math.min(1, dt * 10) + loopWidth) % loopWidth;
        }
      } else {
        const targetMult = pausedRef.current ? 0 : 1;
        speedMultiplierRef.current +=
          (targetMult - speedMultiplierRef.current) * Math.min(1, dt * 6);

        offsetRef.current =
          (offsetRef.current +
            AUTO_SCROLL_PX_PER_SEC * speedMultiplierRef.current * dt) %
          loopWidth;
      }

      applyTransform(offsetRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [applyTransform, getGeometry, reducedMotion]);

  const jumpToIndex = useCallback(
    (index: number) => {
      const normalized = ((index % TOTAL) + TOTAL) % TOTAL;
      const { step } = getGeometry();
      const target = normalized * step;

      if (reducedMotion) {
        offsetRef.current = target;
        applyTransform(target);
      } else {
        targetOffsetRef.current = target;
      }
      lastActiveRef.current = normalized;
      setActiveIndex(normalized);
    },
    [applyTransform, getGeometry, reducedMotion]
  );

  const goPrev = useCallback(() => {
    jumpToIndex(activeIndex - 1);
  }, [activeIndex, jumpToIndex]);

  const goNext = useCallback(() => {
    jumpToIndex(activeIndex + 1);
  }, [activeIndex, jumpToIndex]);

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="relative overflow-hidden border-t border-[#E3EAF2] bg-[linear-gradient(180deg,#FFFFFF_0%,#F4F8FC_52%,#F9FBFD_100%)] py-16 sm:py-20"
    >
      {/* Subtle radial highlight centered behind spotlight card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[26rem] w-[48rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.96)_0%,rgba(219,234,254,0.42)_44%,transparent_74%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Flanked Editorial Header */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex max-w-[440px] items-center justify-center gap-4">
            <span aria-hidden="true" className="h-px flex-1 bg-[#0F172A]/15" />
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.22em] text-[#0F172A]/75">
              Student Stories
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-[#0F172A]/15" />
          </div>

          <h2
            id="testimonials-heading"
            className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl"
          >
            Read What Our Students Say
          </h2>
          <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
            Verified feedback from CSIR-NET Life Sciences qualifiers and learners
            across Spaceman Academy cohorts.
          </p>
        </div>

        {/* Continuous Auto-Moving Square Card Carousel */}
        <div
          className="mt-10 sm:mt-12"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPaused(false);
            }
          }}
        >
          <div
            ref={viewportRef}
            className="relative overflow-hidden py-4 [mask-image:linear-gradient(to_right,transparent_0%,black_7%,black_93%,transparent_100%)]"
          >
            <div
              ref={trackRef}
              className="flex w-max items-stretch gap-5 will-change-transform"
            >
              {REPEATED_TESTIMONIALS.map((item, copyIdx) => {
                const modIndex = copyIdx % TOTAL;
                return (
                  <SquareTestimonialCard
                    key={`${item.id}-${copyIdx}`}
                    item={item}
                    isHighlighted={modIndex === activeIndex}
                    onSelect={() => jumpToIndex(modIndex)}
                  />
                );
              })}
            </div>
          </div>

          {/* Navigation Controls & Dots */}
          <div className="mt-6 flex flex-col items-center justify-center gap-4">
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous student testimonial"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#0F172A] shadow-[0_8px_18px_-8px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.98)] transition-[background-color,transform] hover:-translate-y-[1px] hover:bg-[#F2F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div
                role="tablist"
                aria-label="Choose a student testimonial"
                className="flex items-center gap-1.5 rounded-full border border-[#E2EAF3] bg-[#F2F6FA] px-3 py-2 shadow-[inset_0_2px_4px_rgba(15,23,42,0.05)]"
              >
                {STUDENT_TESTIMONIALS.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`View feedback from ${item.name}`}
                      onClick={() => jumpToIndex(idx)}
                      className={cn(
                        "h-2 cursor-pointer rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]",
                        isActive
                          ? "w-6 bg-[#2457D6]"
                          : "w-2 bg-[#0F172A]/20 hover:bg-[#0F172A]/40"
                      )}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next student testimonial"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#0F172A] shadow-[0_8px_18px_-8px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.98)] transition-[background-color,transform] hover:-translate-y-[1px] hover:bg-[#F2F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {showViewAllLink ? (
              <Link
                href="/testimonials"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5F0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F172A] shadow-[0_6px_16px_-8px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.98)] transition-[color,transform] hover:-translate-y-[1px] hover:text-[#2457D6]"
              >
                Read All {TOTAL} Student Reviews
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
