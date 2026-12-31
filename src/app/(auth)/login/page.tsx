import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export default function LoginPage() {
  return (
    <AuthShell
      badge="Student Sign In"
      title="Welcome back"
      subtitle="Sign in with your Spaceman Academy account to access courses, lessons, and CBT exams."
      footer={
        <div className="space-y-2">
          <p>
            New to Spaceman Academy?{" "}
            <Link
              href="/register"
              className="font-semibold text-[#2457D6] hover:underline"
            >
              Create an account
            </Link>
          </p>
          <p className="text-xs">
            Faculty or Super Admin?{" "}
            <Link
              href="/staff-login"
              className="font-medium text-[#101A36] hover:underline"
            >
              Use Staff Login
            </Link>
          </p>
        </div>
      }
    >
      <Suspense
        fallback={
          <SpacemanLoader
            variant="compact"
            label="Preparing student sign in..."
          />
        }
      >
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
