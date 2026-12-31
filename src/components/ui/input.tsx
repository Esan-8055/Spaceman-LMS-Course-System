import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex h-10 w-full rounded-2xl border border-[#DCE5F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 shadow-[inset_0_2px_4px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow,background-color] focus-visible:outline-none focus-visible:border-[#2457D6] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2457D6]/20 disabled:cursor-not-allowed disabled:bg-[#F2F6FA] disabled:opacity-60",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

