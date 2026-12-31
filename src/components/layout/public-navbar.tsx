"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { PUBLIC_NAV_LINKS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full bg-white/80 backdrop-blur-xl transition-[border-color,box-shadow] duration-200",
        scrolled
          ? "border-b border-[#E3EAF2] shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)]"
          : "border-b border-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <BrandLogo href="/" size="md" priority />

        <div className="hidden items-center gap-7 lg:flex">
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6"
          >
            {PUBLIC_NAV_LINKS.map((link) =>
              link.external ? (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap text-[14px] font-medium text-slate-600 transition-colors hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2 rounded-md"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className="whitespace-nowrap text-[14px] font-medium text-slate-600 transition-colors hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2 rounded-md"
                >
                  {link.label}
                </Link>
              )
            )}
            <Link
              href="/login"
              className="whitespace-nowrap text-[14px] font-medium text-slate-600 transition-colors hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2 rounded-md"
            >
              Login
            </Link>
          </nav>

          <Link
            href="/register"
            className="inline-flex h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full bg-[#11151C] py-1.5 pl-4 pr-1.5 text-[14px] font-medium text-white shadow-[0_10px_22px_-8px_rgba(15,23,42,0.48),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-[1px] hover:bg-[#1E2634] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2"
          >
            <span>Get Started</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#11151C]">
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="public-mobile-menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#0F172A] shadow-[0_6px_14px_-6px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.98)] transition-colors hover:bg-[#F2F6FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div
          id="public-mobile-menu"
          className="border-t border-[#E3EAF2] bg-white/95 px-4 py-4 backdrop-blur-xl shadow-[0_16px_32px_-16px_rgba(15,23,42,0.16)] lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((link) =>
              link.external ? (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-[#F2F6FA] hover:text-[#0F172A]"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-[#F2F6FA] hover:text-[#0F172A]"
                >
                  {link.label}
                </Link>
              )
            )}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-[#F2F6FA] hover:text-[#0F172A]"
            >
              Login
            </Link>
          </nav>

          <div className="mt-3 border-t border-[#E3EAF2] pt-3">
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#11151C] px-5 text-sm font-medium text-white shadow-[0_10px_22px_-8px_rgba(15,23,42,0.45),inset_0_1px_1px_rgba(255,255,255,0.18)] transition-colors hover:bg-[#1E2634]"
            >
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
