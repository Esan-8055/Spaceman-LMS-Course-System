import { Suspense } from "react";
import { ShieldCheck, Wallet } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminSettingsContent() {
  await requirePageUser(["super_admin"]);
  const adminOk = isFirebaseAdminConfigured();
  const routeKeyOk = Boolean(process.env.ROUTE_ENCRYPTION_KEY);
  const razorpayEnabled = process.env.NEXT_PUBLIC_RAZORPAY_ENABLED === "true";

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Platform Settings"
      subtitle="Runtime environment & integration status (no secrets displayed)"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              Security &amp; Backend Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Firebase Project</span>
              <Badge variant="default">
                {process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "Unset"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Firebase Admin SDK</span>
              <Badge variant={adminOk ? "success" : "danger"}>
                {adminOk ? "Connected" : "Missing Keys"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">AES-256-GCM Route Tokens</span>
              <Badge variant={routeKeyOk ? "success" : "danger"}>
                {routeKeyOk ? "Active" : "Missing Key"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="h-4 w-4 text-[#2457D6]" />
              Payments &amp; Rules Deployment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Razorpay Checkout</span>
              <Badge variant={razorpayEnabled ? "success" : "warning"}>
                {razorpayEnabled ? "Enabled" : "Gated (Sprint 9)"}
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Remember to deploy <code className="font-mono">firestore.rules</code>,{" "}
              <code className="font-mono">firestore.indexes.json</code>, and{" "}
              <code className="font-mono">storage.rules</code> via Firebase CLI before
              opening the platform publicly.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminSettingsContent />
    </Suspense>
  );
}

