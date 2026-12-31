import { Suspense } from "react";
import { Trophy } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getIsoWeekKey } from "@/services/dashboard";
import { getLeaderboard, getMonthKey } from "@/services/gamification";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminLeaderboardContent() {
  await requirePageUser(["super_admin"]);
  const weekKey = getIsoWeekKey();
  const monthKey = getMonthKey();
  const [weekly, monthly] = await Promise.all([
    getLeaderboard(weekKey, undefined, 50),
    getLeaderboard(monthKey, undefined, 50),
  ]);

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Leaderboard"
      subtitle="Monitor weekly and monthly student XP standings"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {[
          { title: `Weekly (${weekKey.replace("weekly_", "")})`, rows: weekly },
          { title: `Monthly (${monthKey.replace("monthly_", "")})`, rows: monthly },
        ].map((board) => (
          <Card key={board.title}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="h-4 w-4 text-amber-500" />
                {board.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {board.rows.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No entries recorded yet for this period.
                </p>
              ) : (
                <div className="space-y-2">
                  {board.rows.map((r) => (
                    <div
                      key={r.uid}
                      className="clay-tile flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-[#101A36]">
                        #{r.rank} {r.displayName}
                      </span>
                      <span className="font-semibold text-[#2457D6]">
                        {r.xp} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}

export default function AdminLeaderboardPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminLeaderboardContent />
    </Suspense>
  );
}

