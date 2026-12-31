import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      badge="Account Recovery"
      title="Reset your password"
      subtitle="Enter your registered email address and we will send you a secure password reset link."
      footer={
        <p>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#2457D6] hover:underline"
          >
            Back to Sign In
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}

