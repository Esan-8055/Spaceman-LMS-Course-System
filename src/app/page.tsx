import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Users,
} from "lucide-react";
import { AnimatedStudentHero } from "@/components/hero/animated-student-hero";
import { PlatformModulesShelf } from "@/components/landing/platform-modules-shelf";
import { ExamEngineOrbitalShowcase } from "@/components/landing/exam-engine-orbital-showcase";
import { TestimonialsShowcase } from "@/components/landing/testimonials-showcase";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const PORTALS = [
  {
    icon: BookOpen,
    role: "Student Portal",
    href: "/dashboard",
    description:
      "Personal dashboard, enrolled courses, video lessons, CBT exams, analytics, streaks, doubts, and subscriptions.",
    cta: "Open Student Portal",
  },
  {
    icon: GraduationCap,
    role: "Faculty Portal",
    href: "/faculty",
    description:
      "Assigned courses and units, lesson materials, authorized question authoring, student performance, and doubt replies.",
    cta: "Open Faculty Portal",
  },
  {
    icon: Users,
    role: "Super Admin Console",
    href: "/admin",
    description:
      "Full academy operations: students, faculty, 14-unit syllabus, question bank, exams, subscriptions, announcements, and audit logs.",
    cta: "Open Admin Console",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F9FBFD] clay-canvas">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <AnimatedStudentHero />

        {/* Interactive 3D Accordion Bookshelf — Platform Modules */}
        <PlatformModulesShelf />

        {/* 3rd Section: Online Examination Engine Showcase */}
        <ExamEngineOrbitalShowcase />

        {/* Role Portals */}
        <section id="portals" className="border-t border-[#E3EAF2] bg-[#F9FBFD] clay-canvas">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <Badge variant="navy">Role-Based Workspaces</Badge>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A]">
                Three dedicated portals with least-privilege access
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {PORTALS.map((portal) => {
                const Icon = portal.icon;
                return (
                  <Card key={portal.role} className="flex flex-col">
                    <CardHeader className="flex-1">
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0F172A] text-white shadow-[0_8px_18px_-6px_rgba(15,23,42,0.45),inset_0_1px_1px_rgba(255,255,255,0.2)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle>{portal.role}</CardTitle>
                      <CardDescription>{portal.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Link
                        href={portal.href}
                        className={cn(
                          buttonVariants({ variant: "outline" }),
                          "w-full justify-between"
                        )}
                      >
                        {portal.cta}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Auto-Moving Student Testimonials Section Before Footer */}
        <TestimonialsShowcase />
      </main>

      <PublicFooter />
    </div>
  );
}
