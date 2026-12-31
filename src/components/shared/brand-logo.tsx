import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
  priority?: boolean;
}

const SIZE_CLASSES = {
  sm: "h-6.5 w-auto max-w-[180px]",
  md: "h-7.5 w-auto max-w-[215px] sm:h-8",
  lg: "h-9 w-auto max-w-[255px] sm:h-10",
} as const;

export function BrandLogo({
  href = "/",
  tone = "light",
  size = "md",
  className,
  priority = false,
}: BrandLogoProps) {
  const src =
    tone === "dark"
      ? "/site-logos/header-logo-white.svg"
      : "/site-logos/header-logo-blue.svg";

  return (
    <Link
      href={href}
      aria-label="Spaceman Academy home"
      className={cn(
        "inline-flex shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2",
        tone === "dark" && "focus-visible:ring-offset-[#101A36]",
        className
      )}
    >
      <Image
        src={src}
        alt="Spaceman Academy"
        width={666}
        height={96}
        priority={priority}
        unoptimized
        className={cn("object-contain select-none", SIZE_CLASSES[size])}
      />
    </Link>
  );
}
