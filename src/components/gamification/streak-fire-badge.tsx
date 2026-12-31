import { useId } from "react";
import { Target, Trophy } from "lucide-react";
import { getGamifiedTier } from "@/components/gamification/gamified-avatar";
import { cn } from "@/lib/utils";

const FLAME_SIZE_CLASS = {
  sm: "h-5 w-5",
  md: "h-7 w-7",
  lg: "h-11 w-11",
} as const;

export interface AnimatedStreakFlameProps {
  active: boolean;
  size?: "sm" | "md" | "lg";
}

/**
 * Multi-layered SVG streak flame with GPU-friendly CSS flicker and rising ember.
 * Renders a calm dormant ember when inactive and honors prefers-reduced-motion.
 */
export function AnimatedStreakFlame({
  active,
  size = "md",
}: AnimatedStreakFlameProps) {
  const uid = useId().replace(/:/g, "");
  const outerGradId = `sa-flame-out-${uid}`;
  const midGradId = `sa-flame-mid-${uid}`;
  const innerGradId = `sa-flame-in-${uid}`;

  if (!active) {
    return (
      <svg
        viewBox="0 0 40 44"
        className={cn(FLAME_SIZE_CLASS[size], "shrink-0")}
        role="img"
        aria-label="Dormant streak ember"
      >
        <path
          d="M20 6 C24 13 31 18.5 31 27.5 C31 34.4 26.1 39.5 20 39.5 C13.9 39.5 9 34.4 9 27.5 C9 21.8 12.2 17.4 15.2 14 C15.6 17.2 17.3 18.8 18.4 19 C17.9 14.3 18.7 10 20 6 Z"
          fill="#CBD5E1"
        />
        <path
          d="M20 21 C22.5 24 25.5 26.5 25.5 30.5 C25.5 34 23 36.8 20 36.8 C17 36.8 14.5 34 14.5 30.5 C14.5 27.2 17 24.4 20 21 Z"
          fill="#E2E8F0"
        />
        <ellipse cx="20" cy="40.5" rx="7.5" ry="1.8" fill="#94A3B8" opacity="0.35" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 40 44"
      className={cn(FLAME_SIZE_CLASS[size], "shrink-0 overflow-visible")}
      role="img"
      aria-label="Active learning streak flame"
    >
      <style>{`
        @keyframes saFlameOuter-${uid} {
          0%, 100% { transform: scaleY(1) scaleX(1) rotate(-1deg); }
          35% { transform: scaleY(1.06) scaleX(0.97) rotate(1.5deg); }
          70% { transform: scaleY(0.96) scaleX(1.03) rotate(-0.8deg); }
        }
        @keyframes saFlameInner-${uid} {
          0%, 100% { transform: scaleY(1) translateY(0px); }
          50% { transform: scaleY(1.09) translateY(-1.2px); }
        }
        @keyframes saEmberRise-${uid} {
          0% { transform: translate(0px, 0px) scale(0.7); opacity: 0; }
          25% { opacity: 0.95; }
          80% { transform: translate(1.8px, -11px) scale(1); opacity: 0.55; }
          100% { transform: translate(2.5px, -15px) scale(0.4); opacity: 0; }
        }
        @keyframes saEmberRiseAlt-${uid} {
          0% { transform: translate(0px, 0px) scale(0.6); opacity: 0; }
          30% { opacity: 0.85; }
          100% { transform: translate(-2.4px, -13px) scale(0.35); opacity: 0; }
        }
        .sa-f-out-${uid} {
          transform-box: fill-box;
          transform-origin: 50% 92%;
          animation: saFlameOuter-${uid} 1.9s ease-in-out infinite;
        }
        .sa-f-in-${uid} {
          transform-box: fill-box;
          transform-origin: 50% 92%;
          animation: saFlameInner-${uid} 1.35s ease-in-out infinite;
        }
        .sa-f-emb1-${uid} {
          transform-box: fill-box;
          transform-origin: center;
          animation: saEmberRise-${uid} 2.2s ease-out infinite;
        }
        .sa-f-emb2-${uid} {
          transform-box: fill-box;
          transform-origin: center;
          animation: saEmberRiseAlt-${uid} 2.6s ease-out 0.9s infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .sa-f-out-${uid},
          .sa-f-in-${uid},
          .sa-f-emb1-${uid},
          .sa-f-emb2-${uid} {
            animation: none !important;
          }
          .sa-f-emb1-${uid},
          .sa-f-emb2-${uid} {
            opacity: 0.65;
          }
        }
      `}</style>

      <defs>
        <linearGradient id={outerGradId} x1="0" y1="1" x2="0.2" y2="0">
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="55%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <linearGradient id={midGradId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>
        <linearGradient id={innerGradId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#FFFBEB" />
        </linearGradient>
      </defs>

      {/* Subtle warm ambient halo */}
      <circle cx="20" cy="27" r="14" fill="#F59E0B" opacity="0.16" />

      {/* Outer Coral-Amber Flame */}
      <path
        className={`sa-f-out-${uid}`}
        d="M20.5 4.5 C24.8 11.2 32 17.5 32 27.2 C32 34.4 26.8 39.8 20 39.8 C13.2 39.8 8 34.4 8 27.2 C8 20.6 11.8 15.8 14.8 12.6 C15 16.1 16.9 17.8 18.2 18.2 C17.6 13.4 18.7 8.8 20.5 4.5 Z"
        fill={`url(#${outerGradId})`}
      />

      {/* Middle Warm Flame */}
      <path
        className={`sa-f-out-${uid}`}
        d="M20.2 13.5 C23.3 18.2 27.6 22.3 27.6 28.4 C27.6 33.4 24.2 37.4 20 37.4 C15.8 37.4 12.4 33.4 12.4 28.4 C12.4 23.8 15.3 19.2 20.2 13.5 Z"
        fill={`url(#${midGradId})`}
      />

      {/* Inner Bright Gold Core */}
      <path
        className={`sa-f-in-${uid}`}
        d="M20 21.5 C22.2 24.4 24.5 27 24.5 30.6 C24.5 33.8 22.5 36.2 20 36.2 C17.5 36.2 15.5 33.8 15.5 30.6 C15.5 27.4 17.6 24.6 20 21.5 Z"
        fill={`url(#${innerGradId})`}
      />

      {/* Rising Ember Sparks */}
      <circle cx="24" cy="14" r="1.4" fill="#FBBF24" className={`sa-f-emb1-${uid}`} />
      <circle cx="15.5" cy="16" r="1.1" fill="#FB923C" className={`sa-f-emb2-${uid}`} />
    </svg>
  );
}

export interface StreakFireCardProps {
  streakCount: number;
  longestStreak: number;
  dailyGoalMinutes: number;
  minutesToday: number;
  totalXp: number;
}

/**
 * Minimal white studio gamification card summarizing live streak, daily goal,
 * and XP tier progression strictly from server-derived props.
 */
export function StreakFireCard({
  streakCount,
  longestStreak,
  dailyGoalMinutes,
  minutesToday,
  totalXp,
}: StreakFireCardProps) {
  const safeStreak = Math.max(0, Math.floor(streakCount));
  const safeLongest = Math.max(0, Math.floor(longestStreak));
  const safeGoal = Math.max(0, Math.floor(dailyGoalMinutes));
  const safeMinutesToday = Math.max(0, Math.floor(minutesToday));
  const safeXp = Math.max(0, Math.floor(totalXp));

  const goalPercent =
    safeGoal > 0
      ? Math.min(100, Math.round((safeMinutesToday / safeGoal) * 100))
      : 0;

  const tier = getGamifiedTier(safeXp);
  const isActive = safeStreak > 0;

  return (
    <section
      aria-label="Study streak and XP progress"
      className="rounded-2xl border border-[#E6ECF5] bg-white p-5 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.14)]"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border",
              isActive
                ? "border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/70"
                : "border-[#E6ECF5] bg-[#F8FAFC]"
            )}
          >
            <AnimatedStreakFlame active={isActive} size="lg" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl font-bold tracking-tight text-[#101A36]">
                {safeStreak} {safeStreak === 1 ? "Day" : "Days"}
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  isActive
                    ? "bg-amber-50 text-amber-700 border border-amber-200/80"
                    : "bg-[#F2F6FA] text-slate-600 border border-[#E6ECF5]"
                )}
              >
                {isActive ? "Streak Active" : "No Streak Yet"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {isActive
                ? "Keep completing a lesson or exam daily to extend your streak."
                : "Complete a lesson or practice exam today to ignite your streak."}
            </p>
          </div>
        </div>

        <div className="shrink-0 rounded-xl border border-[#E6ECF5] bg-[#F8FAFC] px-3 py-2 text-right">
          <div className="flex items-center justify-end gap-1 text-[11px] font-medium text-slate-500">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            <span>Best</span>
          </div>
          <p className="mt-0.5 text-sm font-bold text-[#101A36]">
            {safeLongest}d
          </p>
        </div>
      </div>

      {/* Progress Bars */}
      <div className="mt-5 space-y-4">
        {/* Daily Goal Bar */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#101A36]">
              <Target className="h-3.5 w-3.5 text-[#06D6E0]" />
              Daily Study Goal
            </span>
            <span className="font-medium text-slate-600">
              {safeGoal > 0
                ? `${safeMinutesToday} / ${safeGoal} min (${goalPercent}%)`
                : `${safeMinutesToday} min today`}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#06D6E0] to-[#2457D6] transition-all duration-300"
              style={{ width: `${goalPercent}%` }}
            />
          </div>
        </div>

        {/* XP Rank Progress Bar */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#101A36]">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: tier.ringColor }}
              />
              Lv.{tier.level} · {tier.tierName}
            </span>
            <span className="font-medium text-slate-600">
              {safeXp.toLocaleString("en-IN")} / {tier.nextLevelXp.toLocaleString("en-IN")} XP
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${tier.progressPercent}%`,
                backgroundColor: tier.ringColor,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
