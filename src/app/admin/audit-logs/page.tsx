import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { listAuditLogs } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AuditLogsContent() {
  await requirePageUser(["super_admin"]);
  const logs = await listAuditLogs(150);

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Audit Logs"
      subtitle="Immutable trail of privileged administrative actions"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      {logs.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
          title="No audit events yet"
          description="Administrative actions such as course edits, exam creation, faculty invites, and role changes are recorded here automatically."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3EAF2] bg-[#F2F6FA] font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Resource</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{log.action}</Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-[#101A36]">
                      {log.summary}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{log.actorRole}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {log.resourceType}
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

export default function AuditLogsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AuditLogsContent />
    </Suspense>
  );
}

