import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth/guards";
import { listAnnouncements } from "@/services/operations";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { AnnouncementsManager } from "@/components/admin/announcements-manager";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ADMIN_NAV_ITEMS } from "@/lib/navigation";

async function AdminAnnouncementsContent() {
  await requirePageUser(["super_admin"]);
  const items = await listAnnouncements();

  return (
    <AppShell
      roleLabel="Super Admin"
      items={ADMIN_NAV_ITEMS}
      title="Announcements"
      subtitle="Broadcast updates and exam reminders to students"
      headerAction={<LogoutButton redirectTo="/staff-login" />}
    >
      <AnnouncementsManager initialItems={items} />
    </AppShell>
  );
}

export default function AdminAnnouncementsPage() {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <AdminAnnouncementsContent />
    </Suspense>
  );
}

