import { useId } from "react";
import { cn } from "@/lib/utils";

interface SpacemanLoaderProps {
  label?: string;
  sublabel?: string;
  variant?: "fullscreen" | "card" | "compact";
  className?: string;
}

/**
 * Centered Spaceman Academy logo surrounded by a single Google-style
 * brand-blue circular indeterminate spinner ring.
 */
export function SpacemanLoader({
  label = "Loading Spaceman Academy",
  variant = "card",
  className,
}: SpacemanLoaderProps) {
  const uid = useId().replace(/:/g, "");
  const bgGradId = `sp-loader-bg-${uid}`;

  const iconSize =
    variant === "compact"
      ? "h-20 w-20"
      : variant === "fullscreen"
        ? "h-28 w-28"
        : "h-24 w-24";

  const content = (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="flex items-center justify-center p-4"
    >
      <div className={cn("relative flex items-center justify-center", iconSize)}>
        <svg
          viewBox="0 0 120 120"
          aria-hidden="true"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1428A0" />
              <stop offset="60%" stopColor="#2457D6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>

          {/* Subtle Round Blue Track */}
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke="#DCE8FA"
            strokeWidth="3.5"
          />

          {/* Single Google-Style Blue Circular Indeterminate Spinner */}
          <g className="spaceman-google-ring">
            <circle
              cx="60"
              cy="60"
              r="50"
              pathLength={100}
              fill="none"
              stroke="#2457D6"
              strokeWidth="3.75"
              strokeLinecap="round"
              className="spaceman-google-arc"
            />
          </g>

          {/* Fixed Centered Spaceman favicon.svg Emblem */}
          <g transform="translate(28 28)">
            <rect
              width="64"
              height="64"
              rx="14.3"
              fill={`url(#${bgGradId})`}
            />

            <g transform="translate(32.0 32.0) scale(0.5760) translate(-50 -50)">
              <g
                transform="translate(50 50) scale(0.95) translate(-24 -68)"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="14"
                strokeLinecap="round"
              >
                <path d="M37.9,48.3 A17,12.5 0 1 0 24,68 A17,12.5 0 1 1 10.1,87.7" />
              </g>
              <circle cx="74" cy="27" r="5.5" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );

  if (variant === "fullscreen" || variant === "card") {
    return (
      <div
        className={cn(
          "pointer-events-none fixed inset-0 z-40 flex items-center justify-center",
          className
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <div className={cn("flex w-full items-center justify-center py-6", className)}>
      {content}
    </div>
  );
}
