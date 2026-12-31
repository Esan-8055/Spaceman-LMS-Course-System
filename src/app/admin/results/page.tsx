import { Suspense } from "react";
import { BarChart3 } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { listAllExamResultsForStaff } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminResultsContent() {
  await requirePageUser(["super_admin"]);
  const results = await listAllExamResultsForStaff(150);

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Examination Results"
      subtitle="All server-scored student attempts"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      {results.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No examination attempts recorded yet"
          description="Student examination scores and accuracy breakdowns will appear here automatically after submissions."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E3EAF2] bg-[#F2F6FA] text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Examination</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {results.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F4F8FC] transition-colors">
                    <td className="px-4 py-3 font-medium text-[#101A36]">
                      {r.studentName}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{r.examTitle}</span>{" "}
                      <Badge variant="neutral" className="ml-1">
                        {r.examType.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#101A36]">
                      {r.score} / {r.totalMarks} ({r.percentage}%)
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {r.correctCount}✓ / {r.incorrectCount}✗
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </AppShell>
  );
}

export default function AdminResultsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminResultsContent />
    </Suspense>
  );
}

