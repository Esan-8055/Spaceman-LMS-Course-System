import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_1px_3px_rgba(15,23,42,0.04)]",
  {
    variants: {
      variant: {
        default: "bg-[#ECF3FF] text-[#2457D6] border border-[#D4E3FA]",
        navy: "bg-[#0F172A] text-white border border-transparent shadow-[0_4px_10px_-4px_rgba(15,23,42,0.34)]",
        neutral: "bg-[#F4F7FB] text-slate-700 border border-[#E6ECF5]",
        success: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
        warning: "bg-amber-50 text-amber-800 border border-amber-200/80",
        danger: "bg-red-50 text-red-700 border border-red-200/80",
        indigo: "bg-[#EEF1FF] text-[#3B1DF7] border border-[#D7DEFF]",
        cyan: "bg-[#E6FAFC] text-[#0891B2] border border-[#B8F2F7]",
        streak:
          "bg-gradient-to-r from-amber-50 to-orange-50 text-orange-700 border border-orange-200/80",
        glow: "bg-gradient-to-r from-[#2457D6] to-[#3B1DF7] text-white border border-transparent shadow-[0_6px_16px_-4px_rgba(59,29,247,0.42)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
