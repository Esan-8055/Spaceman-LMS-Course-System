import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F9FBFD] clay-canvas px-4 py-12">
      <div className="mb-7">
        <BrandLogo href="/" size="lg" priority />
      </div>
      <Card className="w-full max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[#0F172A]">Access Denied</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Your account role does not have permission to open this route. Access
          is enforced server-side via verified role claims.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            My Dashboard
          </Link>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Home
          </Link>
        </div>
      </Card>
    </div>
  );
}

