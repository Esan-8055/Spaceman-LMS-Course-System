"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Monitor, Phone } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

const QUICK_LINKS = [
  { label: "Home", href: "https://www.spacemanacademy.com/", external: true },
  {
    label: "About Us & Founder",
    href: "https://www.spacemanacademy.com/about",
    external: true,
  },
  {
    label: "Student Results & Toppers",
    href: "/testimonials",
    external: false,
  },
  {
    label: "14 Units Curriculum & Quizzes",
    href: "https://www.spacemanacademy.com/courses",
    external: true,
  },
  {
    label: "Interactive Syllabus Checklist",
    href: "https://www.spacemanacademy.com/syllabus",
    external: true,
  },
  {
    label: "Blogs & Study Notes",
    href: "https://www.spacemanacademy.com/blogs",
    external: true,
  },
] as const;

export function PublicFooter() {
  const footerRef = useRef<HTMLElement | null>(null);
  const bgLayerRef = useRef<HTMLDivElement | null>(null);
  const contentLayerRef = useRef<HTMLDivElement | null>(null);
  const wordmarkLayerRef = useRef<HTMLDivElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mediaQuery.matches);
    sync();
    mediaQuery.addEventListener("change", sync);
    return () => mediaQuery.removeEventListener("change", sync);
  }, []);

  // Multi-plane 3D scroll parallax across background, foreground content, and giant wordmark
  useEffect(() => {
    const resetTransforms = () => {
      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = "translate3d(0, 0px, 0) scale(1.04)";
      }
      if (contentLayerRef.current) {
        contentLayerRef.current.style.transform = "translate3d(0, 0px, 0) rotateX(0deg)";
      }
      if (wordmarkLayerRef.current) {
        wordmarkLayerRef.current.style.transform = "translate3d(0, 0px, 0) scale(1)";
      }
    };

    if (reducedMotion) {
      resetTransforms();
      return;
    }

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const footer = footerRef.current;
      if (!footer) return;

      const rect = footer.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Progress in [0, 1] as footer enters viewport until bottom aligns
      const rawProgress = (vh - rect.top) / Math.max(1, Math.min(vh, rect.height + 120));
      const p = Math.max(0, Math.min(1, rawProgress));
      const easeOut = 1 - Math.pow(1 - p, 2);

      const bgY = (1 - easeOut) * -28;
      const contentY = (1 - easeOut) * 26;
      const contentRotateX = (1 - easeOut) * 5.5;
      const wordmarkY = (1 - easeOut) * 42;
      const wordmarkScale = 0.96 + easeOut * 0.04;

      if (bgLayerRef.current) {
        bgLayerRef.current.style.transform = `translate3d(0, ${bgY.toFixed(1)}px, 0) scale(1.08)`;
      }
      if (contentLayerRef.current) {
        contentLayerRef.current.style.transform = `translate3d(0, ${contentY.toFixed(1)}px, 0) rotateX(${contentRotateX.toFixed(2)}deg)`;
      }
      if (wordmarkLayerRef.current) {
        wordmarkLayerRef.current.style.transform = `translate3d(0, ${wordmarkY.toFixed(1)}px, 0) scale(${wordmarkScale.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <footer
      ref={footerRef}
      style={{ perspective: "1200px" }}
      className="relative mt-auto overflow-hidden bg-[#050811] text-slate-300"
    >
      {/* Plane 1: Study-Themed Twilight Background with 3D Parallax Depth */}
      <div
        ref={bgLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 will-change-transform"
        style={{ transform: "translate3d(0, 0px, 0) scale(1.08)" }}
      >
        <Image
          src="/footer/spaceman-footer-bg.jpg"
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className="object-cover object-center opacity-95"
        />
        {/* Gentle twilight gradient preserving study desk & stars while darkening lower half */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,8,17,0.42)_0%,rgba(5,8,17,0.08)_30%,rgba(5,8,17,0.58)_55%,rgba(5,8,17,0.95)_76%,#050811_100%)]" />
      </div>

      {/* Plane 2: Foreground 3D Content Layer */}
      <div
        ref={contentLayerRef}
        style={{ transformStyle: "preserve-3d" }}
        className="relative z-10 mx-auto max-w-7xl px-4 pt-8 pb-4 will-change-transform sm:px-6 lg:px-8 lg:pt-10"
      >
        {/* Top Motto Line over the starry twilight sky */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-200 backdrop-blur-xs">
            CSIR-NET Life Sciences Academy
          </span>

          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5B041] sm:text-xs">
            UNDERSTAND BIOLOGY.{" "}
            <span className="text-white/95">THINK BEYOND MEMORY.</span>
          </p>
        </div>

        {/* Open Scenic Study Desk Horizon Window */}
        <div className="h-36 sm:h-44 lg:h-52" aria-hidden="true" />

        {/* Signature Continuous Hairline + 3 Content Columns */}
        <div className="border-t border-white/25 pt-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
            {/* Column 1: Spaceman Academy Identity & Exam Scope */}
            <div className="md:col-span-5">
              <BrandLogo href="/" tone="dark" size="md" />

              <p className="mt-4 max-w-sm text-xs font-extrabold uppercase leading-relaxed tracking-[0.08em] text-[#F5B041] sm:text-[13px]">
                UNDERSTAND BIOLOGY. THINK BEYOND MEMORY.
              </p>

              <p className="mt-2.5 text-sm text-slate-300">
                Online &amp; Offline Life Sciences Coaching
              </p>

              <div className="mt-4 inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold tracking-wide text-slate-200 backdrop-blur-xs">
                CSIR-DBT JRF-NET • GATE • SET • TRB
              </div>
            </div>

            {/* Column 2: Quick Links */}
            <div className="md:col-span-4">
              <h3 className="text-sm font-bold tracking-tight text-white">
                Quick Links
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300/95">
                {QUICK_LINKS.map((item) => (
                  <li key={item.label}>
                    {item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block transition-all duration-200 hover:translate-x-1 hover:text-white"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className="inline-block transition-all duration-200 hover:translate-x-1 hover:text-white"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Contact Details */}
            <div className="md:col-span-3">
              <h3 className="text-sm font-bold tracking-tight text-white">
                Contact Details
              </h3>
              <ul className="mt-4 space-y-3.5 text-sm">
                <li className="flex items-start gap-3">
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Call / WhatsApp
                    </p>
                    <a
                      href="tel:+917200789759"
                      className="block text-slate-300 transition-colors hover:text-white"
                    >
                      +91 72007 89759
                    </a>
                    <a
                      href="tel:+919385530290"
                      className="block text-slate-300 transition-colors hover:text-white"
                    >
                      +91 93855 30290
                    </a>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <Mail
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B041]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">Email</p>
                    <a
                      href="mailto:hello@spacemanacademy.com"
                      className="break-all text-slate-300 transition-colors hover:text-white"
                    >
                      hello@spacemanacademy.com
                    </a>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-sky-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Offline Classes
                    </p>
                    <p className="text-slate-300">Chennai, Tamil Nadu, India</p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <Monitor
                    className="mt-0.5 h-4 w-4 shrink-0 text-purple-400"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Online Classes
                    </p>
                    <p className="text-slate-300">Available across India</p>
                  </div>
                </li>
              </ul>

              <div className="mt-5">
                <Link
                  href="/doubts"
                  className="inline-flex items-center justify-center rounded-full border border-white/30 bg-white/5 px-4 py-1.5 text-xs font-medium text-white/95 backdrop-blur-xs transition-all hover:border-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  Send a message
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Discreet Legal Metadata Row */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400/80">
          <p>© Spaceman Academy. All rights reserved.</p>
          <p>CSIR-DBT JRF-NET · GATE · SET · TRB</p>
        </div>
      </div>

      {/* Plane 3: Giant Edge-to-Edge Metallic Fade Wordmark with 3D Depth */}
      <div
        ref={wordmarkLayerRef}
        aria-hidden="true"
        className="relative z-10 -mb-2 mt-1 w-full overflow-hidden select-none px-2 text-center will-change-transform"
      >
        <span className="block bg-gradient-to-b from-white/75 via-slate-300/40 to-transparent bg-clip-text text-[clamp(3.6rem,17.2vw,14.5rem)] font-black uppercase leading-[0.82] tracking-[-0.04em] text-transparent">
          SPACEMAN
        </span>
      </div>
    </footer>
  );
}
