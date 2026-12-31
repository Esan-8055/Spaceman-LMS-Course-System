import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, CheckCircle2, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

const STUDIO_TONES = [
  "bg-[radial-gradient(circle_at_30%_25%,#263F68_0%,#14213B_62%,#0B1222_100%)]",
  "bg-[radial-gradient(circle_at_30%_25%,#2E3E56_0%,#182232_62%,#0E141F_100%)]",
  "bg-[radial-gradient(circle_at_30%_25%,#25464B_0%,#14272B_62%,#0C171A_100%)]",
  "bg-[radial-gradient(circle_at_30%_25%,#333C58_0%,#1A2135_62%,#0F1320_100%)]",
  "bg-[radial-gradient(circle_at_30%_25%,#26406E_0%,#142340_62%,#0B1426_100%)]",
  "bg-[radial-gradient(circle_at_30%_25%,#364252_0%,#1C2430_62%,#10151C_100%)]",
] as const;

export interface UnitShowcaseCardProps {
  unitNumber: number;
  badgeText?: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnailUrl?: string;
  metricLabel: string;
  ctaLabel: string;
  ctaHref?: string;
  completed?: boolean;
  totalDots?: number;
  activeDots?: number;
  topRightIcon?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function UnitShowcaseCard({
  unitNumber,
  badgeText,
  title,
  subtitle,
  description,
  thumbnailUrl,
  metricLabel,
  ctaLabel,
  ctaHref,
  completed = false,
  totalDots = 4,
  activeDots = 1,
  topRightIcon,
  children,
  className,
}: UnitShowcaseCardProps) {
  const padded = String(unitNumber).padStart(2, "0");
  const toneClass = STUDIO_TONES[(unitNumber - 1) % STUDIO_TONES.length];
  const dotCount = Math.max(1, Math.min(6, totalDots));
  const filledDots = Math.max(0, Math.min(dotCount, activeDots));

  return (
    <article
      className={cn(
        "group clay-card flex flex-col rounded-[28px] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]",
        className
      )}
    >
      {/* Top Rounded Studio Visual Frame */}
      <div
        className={cn(
          "relative aspect-[16/11] w-full overflow-hidden rounded-[20px]",
          toneClass
        )}
      >
        {thumbnailUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnailUrl}
              alt={`${title} thumbnail`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/50"
            />
          </>
        ) : (
          <>
            {/* Warm editorial studio texture + architectural unit numeral */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:28px_28px]"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span
                aria-hidden="true"
                className="select-none text-[4.75rem] font-black leading-none tracking-[-0.06em] text-white/[0.13]"
              >
                {padded}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/40 to-transparent"
            />
          </>
        )}

        {/* Top-Left Frosted Status Pill */}
        <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-md">
          {badgeText ?? `Unit ${padded}`}
        </span>

        {/* Top-Right Circular Porcelain Medallion */}
        <span
          aria-hidden="true"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#11151C] shadow-[0_4px_12px_-4px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.98)]"
        >
          {topRightIcon ??
            (completed ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <Layers className="h-4 w-4 text-[#11151C]" />
            ))}
        </span>

        {/* Bottom-Center Carousel / Progress Dots */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-2.5 flex items-center justify-center gap-1.5"
        >
          {Array.from({ length: dotCount }).map((_, idx) => (
            <span
              key={idx}
              className={cn(
                "h-1.5 rounded-full transition-all",
                idx < filledDots ? "w-3 bg-white" : "w-1.5 bg-white/40"
              )}
            />
          ))}
        </div>
      </div>

      {/* Lower Card Content */}
      <div className="flex flex-1 flex-col px-2 pt-3.5 pb-1">
        <h3 className="line-clamp-1 text-[1.08rem] font-bold leading-snug tracking-[-0.02em] text-[#0F172A]">
          {title}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-[13px] font-medium text-slate-500">
          {subtitle}
        </p>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-600">
          {description}
        </p>

        {children ? <div className="mt-3.5 space-y-2.5">{children}</div> : null}

        {/* Bottom Footer Row: Soft Frost Pill Chip + Solid Obsidian Pill CTA */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="clay-well inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold tracking-[-0.01em] text-[#0F172A]">
            {metricLabel}
          </span>

          {ctaHref ? (
            <Link
              href={ctaHref}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#11151C] py-1.5 pl-3.5 pr-1.5 text-[12.5px] font-semibold text-white shadow-[0_8px_18px_-6px_rgba(15,23,42,0.42),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-colors hover:bg-[#1E2634] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2"
            >
              <span>{ctaLabel}</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#11151C] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <span className="inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E8EEF5] py-1.5 pl-3.5 pr-1.5 text-[12.5px] font-semibold text-slate-500">
              <span>{ctaLabel}</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-slate-400">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

