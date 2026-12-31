import { useId } from "react";
import { cn } from "@/lib/utils";

export interface GamifiedTierInfo {
  level: number;
  tierName: string;
  nextLevelXp: number;
  progressPercent: number;
  ringColor: string;
}

const TIER_BANDS = [
  { minXp: 0, maxXp: 200, level: 1, tierName: "Cadet Explorer", ringColor: "#06D6E0" },
  { minXp: 200, maxXp: 500, level: 2, tierName: "Bio Navigator", ringColor: "#2457D6" },
  { minXp: 500, maxXp: 1000, level: 3, tierName: "Rising Scholar", ringColor: "#3B1DF7" },
  { minXp: 1000, maxXp: 2000, level: 4, tierName: "Cell Strategist", ringColor: "#6366F1" },
  { minXp: 2000, maxXp: 3500, level: 5, tierName: "Genome Master", ringColor: "#8B5CF6" },
  { minXp: 3500, maxXp: 5500, level: 6, tierName: "CSIR Fellow", ringColor: "#F59E0B" },
] as const;

/**
 * Computes deterministic level, tier title, and XP ring progress from server XP.
 */
export function getGamifiedTier(xp: number): GamifiedTierInfo {
  const safeXp = Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;

  for (const band of TIER_BANDS) {
    if (safeXp < band.maxXp) {
      const span = band.maxXp - band.minXp;
      const progressPercent =
        span > 0
          ? Math.min(100, Math.max(0, Math.round(((safeXp - band.minXp) / span) * 100)))
          : 0;

      return {
        level: band.level,
        tierName: band.tierName,
        nextLevelXp: band.maxXp,
        progressPercent,
        ringColor: band.ringColor,
      };
    }
  }

  const extraLevels = Math.floor((safeXp - 5500) / 2500);
  const floorXp = 5500 + extraLevels * 2500;
  const nextLevelXp = floorXp + 2500;
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((safeXp - floorXp) / 2500) * 100))
  );

  return {
    level: 7 + extraLevels,
    tierName: "Apex Pioneer",
    nextLevelXp,
    progressPercent,
    ringColor: "#0EA5E9",
  };
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const BACKDROP_PALETTES = [
  { top: "#EEF4FF", bottom: "#DCE8FF", star: "#93C5FD" },
  { top: "#E8FBFD", bottom: "#CEF4FA", star: "#67E8F9" },
  { top: "#F0EEFF", bottom: "#DFDCFF", star: "#A5B4FC" },
  { top: "#ECFDF5", bottom: "#D1FAE5", star: "#6EE7B7" },
  { top: "#F3F6FB", bottom: "#E2EAF5", star: "#94A3B8" },
] as const;

const SUIT_PALETTES = [
  { primary: "#2457D6", shadow: "#183EA6", accent: "#06D6E0" },
  { primary: "#3B1DF7", shadow: "#2710B8", accent: "#67E8F9" },
  { primary: "#101A36", shadow: "#070C1A", accent: "#06D6E0" },
  { primary: "#0891B2", shadow: "#0E7490", accent: "#A5F3FC" },
  { primary: "#4F46E5", shadow: "#3730A3", accent: "#38BDF8" },
] as const;

const SKIN_TONES = [
  { base: "#F7D3B5", shade: "#E6B692" },
  { base: "#E9BC95", shade: "#D19B70" },
  { base: "#D49B72", shade: "#B97D52" },
  { base: "#B87A50", shade: "#995E38" },
  { base: "#8D5839", shade: "#6F4126" },
] as const;

const HAIR_COLORS = ["#101A36", "#2A1E17", "#4A2E1B", "#1E293B", "#5A3825"] as const;

const SIZE_CONFIG = {
  sm: {
    px: 40,
    innerInset: 4,
    badgeClass: "h-4 min-w-4 px-1 text-[9px] -bottom-0.5 -right-0.5",
    ringStroke: 6,
  },
  md: {
    px: 52,
    innerInset: 5,
    badgeClass: "h-5 min-w-5 px-1.5 text-[10px] -bottom-0.5 -right-0.5",
    ringStroke: 5.5,
  },
  lg: {
    px: 68,
    innerInset: 6,
    badgeClass: "h-5 min-w-6 px-1.5 text-[10px] -bottom-0.5 right-0",
    ringStroke: 5,
  },
  xl: {
    px: 88,
    innerInset: 7,
    badgeClass: "h-6 min-w-7 px-2 text-[11px] bottom-0 right-0",
    ringStroke: 4.5,
  },
} as const;

export interface GamifiedAvatarProps {
  name: string;
  xp?: number;
  streakCount?: number;
  role?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showTierBadge?: boolean;
  className?: string;
}

/**
 * Deterministic SVG space-scholar / bio-explorer avatar with circular XP ring,
 * animated visor gleam, and optional tier pill.
 */
export function GamifiedAvatar({
  name,
  xp = 0,
  streakCount = 0,
  role = "student",
  size = "md",
  showTierBadge = false,
  className,
}: GamifiedAvatarProps) {
  const reactId = useId().replace(/:/g, "");
  const tier = getGamifiedTier(xp);
  const cfg = SIZE_CONFIG[size];

  const normalizedRole = role.trim().toLowerCase();
  const seed = hashSeed(`${name.trim().toLowerCase() || "scholar"}|${normalizedRole}`);

  const backdrop = BACKDROP_PALETTES[seed % BACKDROP_PALETTES.length];
  const suit = SUIT_PALETTES[(seed >>> 3) % SUIT_PALETTES.length];
  const skin = SKIN_TONES[(seed >>> 6) % SKIN_TONES.length];
  const hairColor = HAIR_COLORS[(seed >>> 9) % HAIR_COLORS.length];
  const hairVariant = (seed >>> 12) % 5;
  const accessoryVariant = (seed >>> 15) % 4;
  const isStaff = normalizedRole === "super_admin" || normalizedRole === "faculty";

  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - tier.progressPercent / 100);

  const bgGradId = `sa-av-bg-${reactId}`;
  const clipId = `sa-av-clip-${reactId}`;
  const gleamGradId = `sa-av-gleam-${reactId}`;

  return (
    <div
      className={cn("inline-flex flex-col items-center gap-1.5 select-none", className)}
      aria-label={`${name}, ${normalizedRole.replace("_", " ")}, Level ${tier.level} ${tier.tierName}`}
    >
      <div
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: cfg.px, height: cfg.px }}
      >
        {/* Circular XP Progress Ring */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#E6ECF5"
            strokeWidth={cfg.ringStroke}
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={tier.ringColor}
            strokeWidth={cfg.ringStroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: "stroke-dashoffset 450ms ease" }}
          />
        </svg>

        {/* Illustrated Space-Scholar Character */}
        <div
          className="overflow-hidden rounded-full bg-white shadow-[inset_0_1px_2px_rgba(16,26,54,0.08)]"
          style={{
            width: cfg.px - cfg.innerInset * 2,
            height: cfg.px - cfg.innerInset * 2,
          }}
        >
          <svg
            viewBox="0 0 80 80"
            className="h-full w-full"
            role="img"
            aria-label={`${name} avatar`}
          >
            <style>{`
              @keyframes saGleam-${reactId} {
                0%, 62%, 100% { transform: translateX(-48px); opacity: 0; }
                72% { opacity: 0.72; }
                86% { transform: translateX(64px); opacity: 0; }
              }
              .sa-gleam-${reactId} {
                animation: saGleam-${reactId} 5.4s ease-in-out infinite;
              }
              @media (prefers-reduced-motion: reduce) {
                .sa-gleam-${reactId} { animation: none !important; opacity: 0 !important; }
              }
            `}</style>

            <defs>
              <linearGradient id={bgGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={backdrop.top} />
                <stop offset="100%" stopColor={backdrop.bottom} />
              </linearGradient>
              <clipPath id={clipId}>
                <circle cx="40" cy="40" r="40" />
              </clipPath>
              <linearGradient id={gleamGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
            </defs>

            <g clipPath={`url(#${clipId})`}>
              {/* Backdrop */}
              <rect width="80" height="80" fill={`url(#${bgGradId})`} />
              <circle cx="15" cy="17" r="1.5" fill={backdrop.star} opacity="0.75" />
              <circle cx="66" cy="15" r="1.8" fill={backdrop.star} opacity="0.65" />
              <circle cx="63" cy="30" r="1.1" fill={backdrop.star} opacity="0.6" />
              <circle
                cx="40"
                cy="42"
                r="28"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.55"
                strokeWidth="1"
                strokeDasharray="3 3"
              />

              {/* Space-Scholar Suit & Shoulders */}
              <path
                d="M12 80 C13 61 23 55 40 55 C57 55 67 61 68 80 Z"
                fill={suit.primary}
              />
              <path
                d="M12 80 C14 68 20 62 28 59 L25 80 Z"
                fill={suit.shadow}
                opacity="0.45"
              />
              <path
                d="M27 56 Q40 64 53 56"
                fill="none"
                stroke={suit.accent}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Bio-explorer chest emblem */}
              <circle cx="40" cy="68" r="4.2" fill="#FFFFFF" opacity="0.92" />
              <circle cx="40" cy="68" r="2.1" fill={suit.accent} />
              {isStaff ? (
                <path
                  d="M52 63 L53.3 65.7 L56.2 66.1 L54.1 68.1 L54.6 71 L52 69.6 L49.4 71 L49.9 68.1 L47.8 66.1 L50.7 65.7 Z"
                  fill="#FBBF24"
                />
              ) : null}

              {/* Neck */}
              <rect x="35" y="48" width="10" height="10" rx="4" fill={skin.shade} />

              {/* Back Hair for longer hair variants */}
              {hairVariant === 2 ? (
                <ellipse cx="40" cy="36" rx="19" ry="18" fill={hairColor} />
              ) : null}
              {hairVariant === 4 ? (
                <circle cx="40" cy="14" r="6.5" fill={hairColor} />
              ) : null}

              {/* Ears */}
              <circle cx="23.5" cy="36.5" r="3.6" fill={skin.shade} />
              <circle cx="56.5" cy="36.5" r="3.6" fill={skin.shade} />

              {/* Headset earpieces when accessory === 3 */}
              {accessoryVariant === 3 ? (
                <>
                  <rect x="20" y="31" width="4.5" height="11" rx="2.2" fill="#101A36" />
                  <rect x="55.5" y="31" width="4.5" height="11" rx="2.2" fill="#101A36" />
                  <circle cx="22.2" cy="36.5" r="1.3" fill="#06D6E0" />
                  <circle cx="57.8" cy="36.5" r="1.3" fill="#06D6E0" />
                  <path
                    d="M22 31 C22 18 58 18 58 31"
                    fill="none"
                    stroke="#101A36"
                    strokeWidth="2.4"
                  />
                </>
              ) : null}

              {/* Head */}
              <rect x="24" y="19" width="32" height="33" rx="15.5" fill={skin.base} />
              {/* Subtle cheek warmth */}
              <ellipse cx="29.5" cy="40.5" rx="2.8" ry="1.5" fill="#F472B6" opacity="0.24" />
              <ellipse cx="50.5" cy="40.5" rx="2.8" ry="1.5" fill="#F472B6" opacity="0.24" />

              {/* Eyes */}
              <ellipse cx="33.5" cy="35" rx="2.3" ry="2.7" fill="#101A36" />
              <ellipse cx="46.5" cy="35" rx="2.3" ry="2.7" fill="#101A36" />
              <circle cx="34.3" cy="34.1" r="0.85" fill="#FFFFFF" />
              <circle cx="47.3" cy="34.1" r="0.85" fill="#FFFFFF" />

              {/* Brows */}
              <path
                d="M30.5 30.3 Q33.5 29 36.2 30.2"
                fill="none"
                stroke={hairColor}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M43.8 30.2 Q46.5 29 49.5 30.3"
                fill="none"
                stroke={hairColor}
                strokeWidth="1.5"
                strokeLinecap="round"
              />

              {/* Nose & Smile */}
              <path
                d="M39.5 36.8 Q40.6 38.8 39.3 39.5"
                fill="none"
                stroke={skin.shade}
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M35.2 43.2 Q40 47 44.8 43.2"
                fill="none"
                stroke="#7C2D12"
                strokeWidth="1.7"
                strokeLinecap="round"
              />

              {/* Front Hair Variants */}
              {hairVariant === 0 ? (
                <path
                  d="M23.5 31 C23 20 31 15 41 15 C50 15 56.8 20 56.5 31 C53 25 46 23 39 24 C32 25 27 26 23.5 31 Z"
                  fill={hairColor}
                />
              ) : null}
              {hairVariant === 1 ? (
                <g fill={hairColor}>
                  <circle cx="29" cy="21" r="6" />
                  <circle cx="37" cy="18.5" r="6.5" />
                  <circle cx="46" cy="19" r="6.3" />
                  <circle cx="52.5" cy="23" r="5" />
                  <circle cx="25.5" cy="25.5" r="4.5" />
                </g>
              ) : null}
              {hairVariant === 2 ? (
                <path
                  d="M23.5 33 C23 19 32 14.5 40 14.5 C48 14.5 57 19 56.5 33 C52 24 45 23 40 25 C34 23 27 24.5 23.5 33 Z"
                  fill={hairColor}
                />
              ) : null}
              {hairVariant === 3 ? (
                <path
                  d="M24 30 C24 19 32 15.5 40 15.5 C49 15.5 56 20 56 30 C51 25 42 21.5 24 27 Z"
                  fill={hairColor}
                />
              ) : null}
              {hairVariant === 4 ? (
                <path
                  d="M24 31 C24 19 31 15.5 40 15.5 C49 15.5 56 19 56 31 C51 24 45 22.5 40 22.5 C35 22.5 29 24 24 31 Z"
                  fill={hairColor}
                />
              ) : null}

              {/* Deterministic Eyewear / Visor Accessories */}
              {accessoryVariant === 0 ? (
                /* Translucent cyan space-scholar visor */
                <g>
                  <rect
                    x="25.5"
                    y="30.5"
                    width="29"
                    height="9.2"
                    rx="4.6"
                    fill="#06D6E0"
                    fillOpacity="0.24"
                    stroke="#0891B2"
                    strokeWidth="1.4"
                  />
                  <line
                    x1="28"
                    y1="32.4"
                    x2="34"
                    y2="32.4"
                    stroke="#FFFFFF"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                </g>
              ) : null}

              {accessoryVariant === 1 ? (
                /* Sleek rectangular scholar glasses */
                <g fill="none" stroke="#101A36" strokeWidth="1.6">
                  <rect x="27" y="31.2" width="11.2" height="7.6" rx="2.4" fill="#FFFFFF" fillOpacity="0.16" />
                  <rect x="41.8" y="31.2" width="11.2" height="7.6" rx="2.4" fill="#FFFFFF" fillOpacity="0.16" />
                  <line x1="38.2" y1="34.5" x2="41.8" y2="34.5" />
                </g>
              ) : null}

              {accessoryVariant === 2 ? (
                /* Round indigo bio-frames */
                <g fill="none" stroke="#3B1DF7" strokeWidth="1.55">
                  <circle cx="33.5" cy="35" r="5.1" fill="#FFFFFF" fillOpacity="0.14" />
                  <circle cx="46.5" cy="35" r="5.1" fill="#FFFFFF" fillOpacity="0.14" />
                  <line x1="38.6" y1="34.7" x2="41.4" y2="34.7" />
                </g>
              ) : null}

              {accessoryVariant === 3 ? (
                /* Comms mic boom */
                <path
                  d="M23 39 Q27 44 33 44.5"
                  fill="none"
                  stroke="#101A36"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              ) : null}

              {/* Subtle animated visor / eye gleam */}
              <polygon
                points="0,28 10,28 2,42 -8,42"
                fill={`url(#${gleamGradId})`}
                className={`sa-gleam-${reactId}`}
              />
            </g>
          </svg>
        </div>

        {/* Compact Level Badge */}
        <span
          className={cn(
            "absolute inline-flex items-center justify-center rounded-full border-2 border-white bg-[#101A36] font-bold leading-none text-white shadow-sm",
            cfg.badgeClass
          )}
          title={`Level ${tier.level} — ${tier.tierName}`}
        >
          Lv.{tier.level}
        </span>
      </div>

      {showTierBadge ? (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6ECF5] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#101A36] shadow-xs">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: tier.ringColor }}
          />
          <span>{tier.tierName}</span>
          {streakCount > 0 ? (
            <span className="text-amber-600">· {streakCount}d</span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
