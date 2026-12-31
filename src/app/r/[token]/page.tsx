import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/lib/auth/guards";
import { decryptRouteToken } from "@/lib/security/route-token";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface EncryptedTarget {
  type: "course" | "lesson" | "exam" | "result" | "material";
  id: string;
  courseId?: string;
}

async function EncryptedRouteResolver({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  await requirePageUser();
  const payload = decryptRouteToken<EncryptedTarget>(token);

  if (!payload || !payload.type || !payload.id) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9FBFD] clay-canvas px-4">
        <Card className="w-full max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#0F172A]">
            Invalid or Expired Secure Link
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This encrypted route token could not be verified. Please open the
            resource again from your dashboard.
          </p>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "default" }), "mt-6")}
          >
            Return to Dashboard
          </Link>
        </Card>
      </div>
    );
  }

  switch (payload.type) {
    case "course":
      redirect(`/courses/${encodeURIComponent(token)}`);
    case "exam":
      redirect(`/exams/${encodeURIComponent(token)}`);
    case "result":
      redirect(`/results/${encodeURIComponent(token)}`);
    default:
      redirect("/dashboard");
  }
}

export default function EncryptedRoutePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <DashboardSkeleton />
        </div>
      }
    >
      <EncryptedRouteResolver params={params} />
    </Suspense>
  );
}
