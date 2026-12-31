import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import { TestimonialsShowcase } from "@/components/landing/testimonials-showcase";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { STUDENT_TESTIMONIALS } from "@/data/testimonials";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Student Testimonials",
  description:
    "Verified student feedback and qualifier experiences from CSIR-NET Life Sciences and competitive exam aspirants at Spaceman Academy.",
};

export default function TestimonialsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F9FBFD] clay-canvas">
      <PublicNavbar />

      <main className="flex-1">
        {/* Top Back Navigation & Page Header */}
        <section className="mx-auto max-w-7xl px-4 pt-10 pb-4 sm:px-6 lg:px-8 lg:pt-12">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center rounded-full border border-[#D4E3FA] bg-[#ECF3FF] px-3.5 py-1 text-xs font-semibold text-[#2457D6]">
                Spaceman Academy Alumni &amp; Learners
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
                Student Feedback &amp; Stories
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Honest reflections from our CSIR-NET and GATE Life Sciences
                students on concept clarity, concise notes, bilingual support,
                weekly testing, and personal mentorship.
              </p>
            </div>

            <Link
              href="/register"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-[#11151C] px-6 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(15,23,42,0.48),inset_0_1px_1px_rgba(255,255,255,0.18)] transition-[background-color,transform] hover:-translate-y-[1px] hover:bg-[#1E2634] md:self-auto"
            >
              Start Learning Free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Auto-Moving 3-Card Spotlight Carousel */}
        <TestimonialsShowcase showViewAllLink={false} />

        {/* Complete Grid of All Verified Student Reviews */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="mb-8 flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              All {STUDENT_TESTIMONIALS.length} Student Reviews
            </h2>
            <span className="rounded-full border border-[#E2EAF3] bg-[#F2F6FA] px-3.5 py-1 text-xs font-semibold text-[#0F172A]">
              Verified Student Feedback
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {STUDENT_TESTIMONIALS.map((item) => (
              <article
                key={item.id}
                className="clay-card flex min-h-[320px] flex-col overflow-hidden rounded-[28px] lg:min-h-[375px]"
              >
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECF3FF] text-[#2457D6]"
                    >
                      <Quote className="h-4 w-4 fill-current" />
                    </span>

                    {item.achievement ? (
                      <span className="inline-flex items-center rounded-full border border-[#D4E3FA] bg-[#ECF3FF] px-3 py-1 text-[11px] font-semibold text-[#2457D6]">
                        {item.achievement}
                      </span>
                    ) : null}
                  </div>

                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-600">
                    “{item.quote}”
                  </blockquote>
                </div>

                <div className="flex items-center gap-3 border-t border-[#E3EAF2] bg-[#F4F8FC]/90 px-6 py-4">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ring-white shadow-sm",
                      item.avatarBg
                    )}
                  >
                    {item.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0F172A]">
                      {item.name}
                    </p>
                    <p className="truncate text-xs font-medium text-[#2457D6]">
                      {item.affiliation}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

