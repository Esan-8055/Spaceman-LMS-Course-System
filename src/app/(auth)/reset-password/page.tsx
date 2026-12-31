import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { SpacemanLoader } from "@/components/shared/spaceman-loader";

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
      <Suspense
        fallback={
          <SpacemanLoader
            variant="compact"
            label="Preparing password reset..."
          />
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}

