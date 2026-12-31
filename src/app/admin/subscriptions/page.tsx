import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { listCourses } from "@/services/courses";
import { listUsersByRole } from "@/services/operations";
import { listSubscriptionPlans, listSubscriptions } from "@/services/billing";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { SubscriptionsManager } from "@/components/admin/subscriptions-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminSubscriptionsContent() {
  await requirePageUser(["super_admin"]);
  const [plans, subscriptions, courses, students] = await Promise.all([
    listSubscriptionPlans({ activeOnly: false }),
    listSubscriptions(),
    listCourses({ publishedOnly: false }),
    listUsersByRole("student"),
  ]);

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Subscriptions & Plans"
      subtitle="Configure dynamic plans and manage cohort enrollments"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <SubscriptionsManager
        initialPlans={plans}
        initialSubscriptions={subscriptions}
        courses={courses}
        students={students}
      />
    </AppShell>
  );
}

export default function AdminSubscriptionsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminSubscriptionsContent />
    </Suspense>
  );
}

