import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function ResetPasswordPage() {
  return (
    <AuthShell
      badge="Set New Password"
      title="Choose a strong password"
      subtitle="Use at least 8 characters including uppercase, lowercase, and a number."
      footer={
        <p>
          <Link
            href="/login"
            className="font-semibold text-[#2457D6] hover:underline"
          >
            Return to Sign In
          </Link>
        </p>
      }
    >
      <Suspense fallback={<Skeleton className="h-44 w-full rounded-xl" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}

