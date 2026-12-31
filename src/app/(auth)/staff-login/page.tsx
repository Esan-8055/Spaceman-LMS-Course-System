import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export default function StaffLoginPage() {
  return (
    <AuthShell
      badge="Authorized Staff Only"
      title="Faculty & Admin Sign In"
      subtitle="Restricted portal for Spaceman Academy faculty members and super administrators."
      footer={
        <p>
          Are you a student?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#2457D6] hover:underline"
          >
            Go to Student Sign In
          </Link>
        </p>
      }
    >
      <Suspense
        fallback={
          <SpacemanLoader
            variant="compact"
            label="Preparing staff portal sign in..."
          />
        }
      >
        <LoginForm staffOnly />
      </Suspense>
    </AuthShell>
  );
}

