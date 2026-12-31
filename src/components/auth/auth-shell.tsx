import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Card } from "@/components/ui/card";

interface AuthShellProps {
  badge?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({
  badge,
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F9FBFD] clay-canvas px-4 py-12">
      {/* Subtle luminous glacier-pearl ambient studio rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(198,221,245,0.52)_0%,rgba(236,228,220,0.22)_46%,transparent_74%)] blur-2xl"
      />
      <div className="relative z-10 mb-7">
        <BrandLogo href="/" size="lg" priority />
      </div>

      <Card className="relative z-10 w-full max-w-md p-6 sm:p-8">
        <div className="mb-6">
          {badge ? (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4E3FA] bg-[#ECF3FF] px-3 py-1 text-xs font-medium text-[#2457D6] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_-2px_rgba(36,87,214,0.16)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {badge}
            </span>
          ) : null}
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {subtitle}
          </p>
        </div>

        {children}

        {footer ? (
          <div className="mt-6 border-t border-[#E3EAF2] pt-5 text-center text-sm text-slate-600">
            {footer}
          </div>
        ) : null}
      </Card>

      <p className="relative z-10 mt-6 flex items-center gap-1.5 text-xs text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
        Protected by encrypted HTTP-only sessions &amp; Firebase Auth
      </p>
    </div>
  );
}

