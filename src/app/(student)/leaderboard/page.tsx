import { Suspense } from "react";
import { Award, Crown, Medal, Sparkles, Trophy } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { getIsoWeekKey } from "@/services/dashboard";
import { getNavbarSummary } from "@/services/navbar";
import {
  getLeaderboard,
  getMonthKey,
  getStudentAchievements,
  type LeaderboardRowDTO,
} from "@/services/gamification";
import {
  GamifiedAvatar,
  getGamifiedTier,
} from "@/components/gamification/gamified-avatar";
import { AnimatedStreakFlame } from "@/components/gamification/streak-fire-badge";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { Badge } from "@/components/ui/badge";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function PodiumCard({
  row,
  isStreakActive,
}: {
  row: LeaderboardRowDTO;
  isStreakActive: boolean;
}) {
  const isFirst = row.rank === 1;
  const rankStyles =
    row.rank === 1
      ? {
          card: "border-[#D4E3FA] bg-gradient-to-b from-[#F5F8FF] to-white shadow-[0_14px_30px_-18px_rgba(36,87,214,0.35)]",
          pill: "bg-amber-100 text-amber-800 border-amber-200",
        }
      : row.rank === 2
        ? {
            card: "border-[#E6ECF5] bg-[#F8FAFC]",
            pill: "bg-slate-200/80 text-slate-700 border-slate-300/80",
          }
        : {
            card: "border-[#E6ECF5] bg-[#F8FAFC]",
            pill: "bg-orange-100/80 text-orange-800 border-orange-200/80",
          };

  return (
    <div
      className={cn(
        "relative flex flex-col items-center rounded-2xl border p-4 text-center transition-all",
        rankStyles.card,
        row.isCurrentUser && "ring-2 ring-[#2457D6]/35"
      )}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold",
            rankStyles.pill
          )}
        >
          {isFirst ? (
            <Crown className="h-3 w-3" />
          ) : (
            <Medal className="h-3 w-3" />
          )}
          #{row.rank}
        </span>
        {row.isCurrentUser ? <Badge variant="indigo">You</Badge> : null}
      </div>

      <div className="mt-3">
        <GamifiedAvatar
          name={row.displayName}
          xp={row.xp}
          size={isFirst ? "lg" : "md"}
          showTierBadge
        />
      </div>

      <p className="mt-2.5 w-full truncate text-sm font-semibold text-[#101A36]">
        {row.displayName}
      </p>
      <p className="text-[11px] text-slate-500">
        {row.testsCompleted} test{row.testsCompleted === 1 ? "" : "s"}
      </p>

      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E6ECF5] bg-white px-3 py-1 text-xs font-bold text-[#2457D6] shadow-xs">
        <AnimatedStreakFlame active={isStreakActive} size="sm" />
        <span>{row.xp.toLocaleString("en-IN")} XP</span>
      </div>
    </div>
  );
}

async function LeaderboardContent() {
  const user = await requirePageUser();
  const weekKey = getIsoWeekKey();
  const monthKey = getMonthKey();

  const [weekly, monthly, badges, navbarData] = await Promise.all([
    getLeaderboard(weekKey, user.uid, 30),
    getLeaderboard(monthKey, user.uid, 30),
    getStudentAchievements(user.uid),
    getNavbarSummary(user),
  ]);

  const tier = getGamifiedTier(user.totalXp);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Leaderboard & Achievements"
      subtitle="Server-validated XP points, streaks, and badges"
      displayName={user.displayName}
      streakCount={user.streakCount}
      totalXp={user.totalXp}
      navbarData={navbarData}
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <div className="space-y-6">
        {/* Minimal Gamified Progress Banner */}
        <section className="rounded-2xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start sm:items-center gap-4">
              <GamifiedAvatar
                name={user.displayName}
                role={user.role}
                xp={user.totalXp}
                streakCount={user.streakCount}
                size="xl"
                showTierBadge
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="indigo">
                    <Sparkles className="h-3 w-3" />
                    Level {tier.level} · {tier.tierName}
                  </Badge>
                  <Badge variant="cyan">
                    {unlockedCount}/{badges.length} Badges
                  </Badge>
                </div>

                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101A36] tabular-nums">
                  {user.totalXp.toLocaleString("en-IN")} XP
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  XP is earned once per unique completed lesson and submitted
                  exam.
                </p>

                <div className="mt-3 max-w-sm">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                    <span>Level {tier.level} Progress</span>
                    <span className="font-semibold text-[#101A36]">
                      {tier.progressPercent}% · Next at{" "}
                      {tier.nextLevelXp.toLocaleString("en-IN")} XP
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#06D6E0] via-[#2457D6] to-[#3B1DF7]"
                      style={{ width: `${tier.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <div className="flex items-center gap-3 rounded-2xl border border-[#E6ECF5] bg-[#F8FAFC] px-4 py-3">
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl border",
                    user.streakCount > 0
                      ? "border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50"
                      : "border-[#E6ECF5] bg-white"
                  )}
                >
                  <AnimatedStreakFlame
                    active={user.streakCount > 0}
                    size="md"
                  />
                </div>
                <div>
                  <p className="text-lg font-bold text-[#101A36] tabular-nums">
                    {user.streakCount}d
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    Current Streak
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[#E6ECF5] bg-[#F8FAFC] px-4 py-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-bold text-[#101A36] tabular-nums">
                    {user.longestStreak}d
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    Best Streak
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Achievement Badges */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#101A36]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EEF1FF] text-[#3B1DF7]">
                <Award className="h-4 w-4" />
              </span>
              Achievement Badges
            </h3>
            <Badge variant="neutral">
              {unlockedCount} of {badges.length} Unlocked
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {badges.map((b) => (
              <div
                key={b.code}
                className={cn(
                  "rounded-2xl border p-4 transition-all",
                  b.unlocked
                    ? "border-[#D4E3FA] bg-white shadow-[0_12px_28px_-20px_rgba(36,87,214,0.25)]"
                    : "border-[#E6ECF5] bg-white/70 opacity-75"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={b.unlocked ? "success" : "neutral"}>
                    {b.unlocked ? "Unlocked" : "Locked"}
                  </Badge>
                  <Award
                    className={cn(
                      "h-4 w-4",
                      b.unlocked ? "text-[#3B1DF7]" : "text-slate-400"
                    )}
                  />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#101A36]">
                  {b.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {b.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Weekly & Monthly Leaderboards */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {[
            {
              title: `Weekly (${weekKey.replace("weekly_", "")})`,
              rows: weekly,
            },
            {
              title: `Monthly (${monthKey.replace("monthly_", "")})`,
              rows: monthly,
            },
          ].map((board) => {
            const topThree = board.rows.slice(0, 3);
            const restRows = board.rows.slice(3);

            return (
              <section
                key={board.title}
                className="rounded-2xl border border-[#E6ECF5] bg-white p-5 sm:p-6 shadow-[0_14px_34px_-20px_rgba(16,26,54,0.12)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                      <Trophy className="h-4.5 w-4.5" />
                    </div>
                    <h3 className="text-base font-semibold text-[#101A36]">
                      {board.title}
                    </h3>
                  </div>
                  <Badge variant="neutral">
                    {board.rows.length}{" "}
                    {board.rows.length === 1 ? "Learner" : "Learners"}
                  </Badge>
                </div>

                {board.rows.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-[#DCE5F0] bg-[#F8FAFC] p-6 text-center">
                    <p className="text-sm text-slate-500">
                      No XP entries recorded for this period yet.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    {/* Top 3 Podium */}
                    <div
                      className={cn(
                        "grid gap-3",
                        topThree.length === 1
                          ? "grid-cols-1"
                          : topThree.length === 2
                            ? "grid-cols-1 sm:grid-cols-2"
                            : "grid-cols-1 sm:grid-cols-3"
                      )}
                    >
                      {topThree.map((r) => (
                        <PodiumCard
                          key={r.uid}
                          row={r}
                          isStreakActive={
                            r.isCurrentUser ? user.streakCount > 0 : r.xp > 0
                          }
                        />
                      ))}
                    </div>

                    {/* Ranks 4+ */}
                    {restRows.length > 0 ? (
                      <div className="space-y-2 border-t border-[#EEF2F7] pt-4">
                        {restRows.map((r) => (
                          <div
                            key={r.uid}
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-sm transition-colors",
                              r.isCurrentUser
                                ? "border-[#2457D6]/40 bg-[#ECF3FF]/75"
                                : "border-[#E6ECF5] bg-[#F8FAFC]/80 hover:bg-white"
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#101A36] text-xs font-bold text-white tabular-nums">
                                {r.rank}
                              </span>
                              <GamifiedAvatar
                                name={r.displayName}
                                xp={r.xp}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#101A36]">
                                  {r.displayName}
                                  {r.isCurrentUser ? " (You)" : ""}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {r.testsCompleted} test
                                  {r.testsCompleted === 1 ? "" : "s"} completed
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#E6ECF5] bg-white px-2.5 py-1 text-xs font-semibold text-[#2457D6]">
                              <AnimatedStreakFlame
                                active={
                                  r.isCurrentUser
                                    ? user.streakCount > 0
                                    : r.xp > 0
                                }
                                size="sm"
                              />
                              <span className="tabular-nums">
                                {r.xp.toLocaleString("en-IN")} XP
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <DashboardSkeleton />
        </div>
      }
    >
      <LeaderboardContent />
    </Suspense>
  );
}
