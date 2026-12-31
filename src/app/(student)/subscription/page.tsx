import { Suspense } from "react";
import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import {
  listPayments,
  listSubscriptionPlans,
  listSubscriptions,
} from "@/services/billing";
import { isRazorpayEnabled } from "@/lib/payments/razorpay";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { formatCurrencyINR } from "@/lib/utils";

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

async function StudentSubscriptionContent() {
  const user = await requirePageUser();
  const [plans, subs, payments] = await Promise.all([
    listSubscriptionPlans({ activeOnly: true }),
    listSubscriptions({ uid: user.uid }),
    listPayments({ uid: user.uid }),
  ]);

  const activeSub = subs.find((s) => s.status === "active") ?? null;
  const razorpayReady = isRazorpayEnabled();

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="Subscription & Billing"
      subtitle="View active plan, expiry date, available plans, and payment history"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Current Subscription
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#101A36]">
                {activeSub ? activeSub.planName : "No active paid subscription"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {activeSub
                  ? `Valid until ${fmtDate(activeSub.endAtIso)}`
                  : "Browse plans configured by Spaceman Academy below."}
              </p>
            </div>
            <Badge variant={activeSub ? "success" : "neutral"}>
              {activeSub ? "Active" : "Free / Inactive"}
            </Badge>
          </div>
        </Card>

        {!razorpayReady ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="leading-relaxed">
              <strong>Online Checkout Pending Razorpay Credentials:</strong>{" "}
              Server-side order creation, HMAC signature verification, and
              idempotent webhook handling are ready. Once Razorpay credentials
              are added in environment variables, checkout activates
              automatically.
            </p>
          </div>
        ) : null}

        <section className="space-y-3">
          <h3 className="text-base font-semibold text-[#101A36]">
            Available Plans
          </h3>
          {plans.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-6 w-6" />}
              title="No subscription plans published yet"
              description="Administrators configure plan names, prices, durations, and included courses from the Admin Console."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {plans.map((p) => (
                <Card key={p.id} className="flex flex-col">
                  <CardHeader>
                    <CardTitle>{p.name}</CardTitle>
                    <CardDescription>{p.description}</CardDescription>
                    <p className="pt-2 text-2xl font-bold text-[#101A36]">
                      {formatCurrencyINR(p.priceInPaise)}
                      <span className="text-xs font-normal text-slate-500">
                        {" "}
                        / {p.durationDays} days
                      </span>
                    </p>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-2 text-xs text-slate-600">
                    {p.permissions.map((perm, idx) => (
                      <p key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{perm}</span>
                      </p>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment History</CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-slate-500">No payments recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {payments.map((pay) => (
                  <div
                    key={pay.id}
                    className="clay-tile flex items-center justify-between rounded-2xl p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#101A36]">{pay.planName}</p>
                      <p className="text-xs text-slate-500">
                        {fmtDate(pay.createdAtIso)} · {pay.razorpayOrderId}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-[#101A36]">
                        {formatCurrencyINR(pay.amountInPaise)}
                      </p>
                      <Badge variant={pay.status === "paid" ? "success" : "neutral"}>
                        {pay.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

export default function StudentSubscriptionPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <StudentSubscriptionContent />
    </Suspense>
  );
}

