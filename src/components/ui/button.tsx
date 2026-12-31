import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#2457D6] text-white shadow-[0_10px_22px_-8px_rgba(36,87,214,0.48),inset_0_1px_1px_rgba(255,255,255,0.34),inset_0_-3px_6px_rgba(13,39,110,0.28)] hover:bg-[#1D46B0]",
        navy:
          "bg-[#0F172A] text-white shadow-[0_10px_22px_-8px_rgba(15,23,42,0.48),inset_0_1px_1px_rgba(255,255,255,0.2),inset_0_-3px_6px_rgba(4,8,20,0.38)] hover:bg-[#162344]",
        outline:
          "border border-[#DCE5F0] bg-white/95 text-[#0F172A] shadow-[0_6px_16px_-8px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.98)] hover:bg-[#F2F6FA] hover:border-[#C8D6E6]",
        secondary:
          "bg-[#ECF3FF] text-[#2457D6] border border-[#D4E3FA] shadow-[0_6px_16px_-8px_rgba(36,87,214,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-[#E0ECFF]",
        ghost:
          "text-slate-700 hover:bg-[#EDF2F8] hover:text-[#0F172A]",
        destructive:
          "bg-red-600 text-white shadow-[0_10px_22px_-8px_rgba(220,38,38,0.42),inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-3px_6px_rgba(127,29,29,0.28)] hover:bg-red-700",
        link:
          "text-[#2457D6] underline-offset-4 hover:underline p-0 h-auto active:translate-y-0",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 rounded-xl px-3 text-xs",
        lg: "h-11.5 rounded-2xl px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";

export { buttonVariants };

