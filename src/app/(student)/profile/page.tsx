import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { ProfileForm } from "@/components/auth/profile-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";

async function ProfileContent() {
  const user = await requirePageUser();

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title="My Profile"
      subtitle="Manage your personal information and daily learning goal"
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <Card>
        <CardHeader>
          <CardTitle>Account Details</CardTitle>
          <CardDescription>
            Changes are validated and persisted securely via server-side API.
            Privileged fields (role, status, XP, subscription) cannot be edited
            from the browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            initialDisplayName={user.displayName}
            initialEmail={user.email}
            initialPhone={user.phone ?? ""}
            initialDailyGoalMinutes={user.dailyGoalMinutes}
            roleLabel={getRoleLabel(user.role)}
          />
        </CardContent>
      </Card>
    </AppShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <ProfileContent />
    </Suspense>
  );
}

