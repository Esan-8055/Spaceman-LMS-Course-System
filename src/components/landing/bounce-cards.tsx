"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface BounceCardItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface BounceCardsProps {
  items: readonly BounceCardItem[];
  activeIndex?: number;
  onSelectIndex?: (index: number) => void;
  containerWidth?: number;
  containerHeight?: number;
  cardSize?: number;
  spread?: number;
  rotation?: number;
  arc?: number;
  pushDistance?: number;
  hoverScale?: number;
  bounciness?: number;
  animationDelay?: number;
  animationStagger?: number;
  borderWidth?: number;
  borderColor?: string;
  radius?: number;
  shadow?: boolean;
  enableHover?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

export function BounceCards({
  items,
  activeIndex,
  onSelectIndex,
  containerWidth = 500,
  containerHeight = 320,
  cardSize = 200,
  spread = 85,
  rotation = 10,
  arc = 0,
  pushDistance = 160,
  hoverScale = 1.06,
  bounciness = 0.6,
  animationDelay = 0.5,
  animationStagger = 0.06,
  borderWidth = 5,
  borderColor = "#ffffff",
  radius = 25,
  shadow = true,
  enableHover = true,
  reducedMotion = false,
  className,
}: BounceCardsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [entranceSettled, setEntranceSettled] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [scaleFactor, setScaleFactor] = useState(1);

  const isEntered = reducedMotion || hasEntered;
  const isSettled = reducedMotion || entranceSettled;

  // Scale geometry gracefully below containerWidth on mobile viewports
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScaleFactor(Math.min(1, w / containerWidth));
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerWidth]);

  // Elastic staggered entrance when scrolled into view
  useEffect(() => {
    if (reducedMotion) return;

    const el = containerRef.current;
    if (!el) return;

    let settleTimer: number | undefined;
    const triggerEntrance = () => {
      setHasEntered(true);
      const totalMs =
        (animationDelay + items.length * animationStagger + 0.55) * 1000;
      settleTimer = window.setTimeout(() => {
        setEntranceSettled(true);
      }, totalMs);
    };

    if (typeof IntersectionObserver === "undefined") {
      settleTimer = window.setTimeout(triggerEntrance, 0);
      return () => {
        if (settleTimer) window.clearTimeout(settleTimer);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          triggerEntrance();
          observer.disconnect();
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [animationDelay, animationStagger, items.length, reducedMotion]);

  const count = items.length;
  const mid = (count - 1) / 2;

  const effCardSize = Math.round(cardSize * scaleFactor);
  const effSpread = spread * scaleFactor;
  const effPush = pushDistance * scaleFactor;
  const effHeight = Math.round(containerHeight * Math.max(0.76, scaleFactor));

  // Overshoot cubic-bezier curve derived from bounciness prop
  const springTiming = reducedMotion
    ? "ease"
    : bounciness >= 0.45
      ? "cubic-bezier(0.34, 1.56, 0.64, 1)"
      : "cubic-bezier(0.22, 1, 0.36, 1)";

  const focusedIdx = enableHover && hoveredIdx !== null ? hoveredIdx : null;

  return (
    <div
      ref={containerRef}
      style={{ maxWidth: containerWidth, height: effHeight }}
      onMouseLeave={() => setHoveredIdx(null)}
      className={cn(
        "relative mx-auto flex w-full items-center justify-center overflow-visible select-none sm:mx-0",
        className
      )}
    >
      {items.map((item, idx) => {
        const offsetFromMid = idx - mid;
        const normSpan = Math.max(1, mid);
        const baseRot = (offsetFromMid / normSpan) * rotation * 1.35;
        const baseX = offsetFromMid * effSpread;
        const baseY = Math.abs(offsetFromMid) * Math.abs(offsetFromMid) * arc;

        const isHovered = focusedIdx === idx;
        const isActive = activeIndex === idx;

        let tx = baseX;
        const ty = baseY;
        let rot = baseRot;
        let scale = 1;
        let zIndex = 10 + (isActive ? count + 2 : count - Math.round(Math.abs(offsetFromMid)));

        if (focusedIdx !== null) {
          if (isHovered) {
            rot = 0;
            scale = hoverScale;
            zIndex = 50;
          } else {
            const direction = idx < focusedIdx ? -1 : 1;
            const dist = Math.abs(idx - focusedIdx);
            const pushAmount = effPush / (1 + (dist - 1) * 0.42);
            tx = baseX + direction * pushAmount;
            zIndex = 20 + (count - dist);
          }
        }

        const entranceDelay = !isSettled
          ? `${(animationDelay + idx * animationStagger).toFixed(2)}s`
          : "0s";

        const transformValue = !isEntered
          ? `translate3d(0px, ${(baseY + 26).toFixed(1)}px, 0) scale(0.72) rotate(0deg)`
          : `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;

        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-pressed={isActive}
            onMouseEnter={() => {
              if (enableHover) setHoveredIdx(idx);
            }}
            onFocus={() => {
              if (enableHover) setHoveredIdx(idx);
            }}
            onBlur={() => {
              if (enableHover) setHoveredIdx((prev) => (prev === idx ? null : prev));
            }}
            onClick={() => onSelectIndex?.(idx)}
            style={{
              width: effCardSize,
              height: effCardSize,
              zIndex,
              borderWidth,
              borderStyle: "solid",
              borderColor: isHovered || isActive ? "#ffffff" : borderColor,
              borderRadius: radius,
              transform: transformValue,
              opacity: isEntered ? 1 : 0,
              transitionProperty: "transform, opacity, box-shadow, border-color",
              transitionDuration: reducedMotion ? "0ms" : "560ms",
              transitionTimingFunction: springTiming,
              transitionDelay: entranceDelay,
            }}
            className={cn(
              "absolute cursor-pointer overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2",
              shadow &&
                (isHovered
                  ? "shadow-[0_26px_50px_-14px_rgba(15,23,42,0.34)]"
                  : "shadow-[0_16px_34px_-14px_rgba(15,23,42,0.22)]"),
              isActive && !isHovered && "ring-2 ring-[#2457D6]/45"
            )}
          >
            {item.content}
          </button>
        );
      })}
    </div>
  );
}

