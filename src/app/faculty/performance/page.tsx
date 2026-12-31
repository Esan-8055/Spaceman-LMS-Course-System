import { Suspense } from "react";
import { BarChart3 } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { listAllExamResultsForStaff } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { FACULTY_NAV_ITEMS } from "@/lib/navigation";

async function FacultyPerformanceContent() {
  const user = await requirePageUser(["faculty", "super_admin"]);
  const all = await listAllExamResultsForStaff(150);
  const results =
    user.role === "faculty" && user.assignedCourseIds.length > 0
      ? all.filter((r) => user.assignedCourseIds.includes(r.courseId))
      : all;

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={FACULTY_NAV_ITEMS}
      title="Student Performance"
      subtitle="Examination results for your assigned courses"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      {results.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No student results yet"
          description="Results for exams in your assigned courses will appear here after submission."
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
                      {r.examTitle}{" "}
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

export default function FacultyPerformancePage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <FacultyPerformanceContent />
    </Suspense>
  );
}

