import { Suspense } from "react";
import { Wallet } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { listPayments } from "@/services/billing";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";
import { formatCurrencyINR } from "@/lib/utils";

async function AdminPaymentsContent() {
  await requirePageUser(["super_admin"]);
  const payments = await listPayments();

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Payments Ledger"
      subtitle="Verified Razorpay orders and transaction statuses"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      {payments.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-6 w-6" />}
          title="No payment transactions yet"
          description="Verified Razorpay orders and webhook events will appear here once online checkout is enabled."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E3EAF2] bg-[#F2F6FA] uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F4F8FC] transition-colors">
                    <td className="px-4 py-3 font-mono">{p.razorpayOrderId}</td>
                    <td className="px-4 py-3 font-medium text-[#101A36]">{p.planName}</td>
                    <td className="px-4 py-3 font-semibold">
                      {formatCurrencyINR(p.amountInPaise)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={p.status === "paid" ? "success" : "neutral"}>
                        {p.status}
                      </Badge>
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

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminPaymentsContent />
    </Suspense>
  );
}

