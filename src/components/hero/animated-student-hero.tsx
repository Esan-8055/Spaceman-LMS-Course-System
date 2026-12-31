import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface EyeSocket {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

interface StudentBlinkConfig {
  id: string;
  lidColor: string;
  lashColor: string;
  tiltDeg: number;
  left: EyeSocket;
  right: EyeSocket;
  animationName: "hero-blink-single" | "hero-blink-double";
  durationSec: number;
  delaySec: number;
}

// Coordinates calibrated 1:1 to public/hero/hero-group-wide.jpg (1344 x 448)
const STUDENT_EYES: readonly StudentBlinkConfig[] = [
  {
    id: "s1",
    lidColor: "#C86D4B",
    lashColor: "#3D1E16",
    tiltDeg: 4,
    left: { cx: 91, cy: 154, rx: 18, ry: 13 },
    right: { cx: 137, cy: 160, rx: 18, ry: 13 },
    animationName: "hero-blink-single",
    durationSec: 5.4,
    delaySec: 0.8,
  },
  {
    id: "s2",
    lidColor: "#DD9364",
    lashColor: "#2C1810",
    tiltDeg: 6,
    left: { cx: 218, cy: 200, rx: 17, ry: 11 },
    right: { cx: 264, cy: 207, rx: 17, ry: 11 },
    animationName: "hero-blink-single",
    durationSec: 4.8,
    delaySec: 2.3,
  },
  {
    id: "s3",
    lidColor: "#B5604B",
    lashColor: "#331912",
    tiltDeg: 8,
    left: { cx: 358, cy: 179, rx: 20, ry: 14 },
    right: { cx: 411, cy: 189, rx: 20, ry: 14 },
    animationName: "hero-blink-double",
    durationSec: 6.8,
    delaySec: 1.5,
  },
  {
    id: "s4",
    lidColor: "#CE7F6E",
    lashColor: "#3A1E15",
    tiltDeg: 6,
    left: { cx: 466, cy: 138, rx: 17, ry: 12 },
    right: { cx: 508, cy: 148, rx: 17, ry: 12 },
    animationName: "hero-blink-single",
    durationSec: 5.9,
    delaySec: 3.1,
  },
  {
    id: "s5",
    lidColor: "#DA866A",
    lashColor: "#2F1711",
    tiltDeg: 5,
    left: { cx: 510, cy: 260, rx: 20, ry: 14 },
    right: { cx: 560, cy: 269, rx: 19, ry: 14 },
    animationName: "hero-blink-single",
    durationSec: 4.5,
    delaySec: 0.4,
  },
  {
    id: "s6",
    lidColor: "#C67861",
    lashColor: "#341B13",
    tiltDeg: 2,
    left: { cx: 601, cy: 176, rx: 14, ry: 10 },
    right: { cx: 638, cy: 178, rx: 14, ry: 10 },
    animationName: "hero-blink-single",
    durationSec: 6.2,
    delaySec: 4.1,
  },
  {
    id: "s7",
    lidColor: "#DA866E",
    lashColor: "#29120D",
    tiltDeg: 2,
    left: { cx: 642, cy: 265, rx: 25, ry: 16 },
    right: { cx: 705, cy: 268, rx: 25, ry: 16 },
    animationName: "hero-blink-double",
    durationSec: 5.6,
    delaySec: 1.1,
  },
  {
    id: "s8",
    lidColor: "#C0644B",
    lashColor: "#2E1510",
    tiltDeg: 2,
    left: { cx: 708, cy: 142, rx: 13, ry: 10 },
    right: { cx: 742, cy: 142, rx: 13, ry: 10 },
    animationName: "hero-blink-single",
    durationSec: 5.1,
    delaySec: 2.7,
  },
  {
    id: "s9",
    lidColor: "#C8764F",
    lashColor: "#2B150E",
    tiltDeg: -10,
    left: { cx: 799, cy: 222, rx: 20, ry: 14 },
    right: { cx: 854, cy: 205, rx: 20, ry: 14 },
    animationName: "hero-blink-single",
    durationSec: 4.9,
    delaySec: 3.6,
  },
  {
    id: "s10",
    lidColor: "#DF845E",
    lashColor: "#331912",
    tiltDeg: -3,
    left: { cx: 937, cy: 178, rx: 24, ry: 18 },
    right: { cx: 997, cy: 171, rx: 24, ry: 18 },
    animationName: "hero-blink-double",
    durationSec: 6.4,
    delaySec: 2.0,
  },
  {
    id: "s11",
    lidColor: "#DF9272",
    lashColor: "#311811",
    tiltDeg: -5,
    left: { cx: 1100, cy: 218, rx: 19, ry: 14 },
    right: { cx: 1151, cy: 210, rx: 19, ry: 14 },
    animationName: "hero-blink-single",
    durationSec: 4.7,
    delaySec: 1.4,
  },
  {
    id: "s12",
    lidColor: "#DC967D",
    lashColor: "#361C14",
    tiltDeg: -3,
    left: { cx: 1218, cy: 154, rx: 18, ry: 13 },
    right: { cx: 1266, cy: 149, rx: 18, ry: 13 },
    animationName: "hero-blink-single",
    durationSec: 5.7,
    delaySec: 0.2,
  },
];

function renderEyeLid(
  eye: EyeSocket,
  key: string,
  student: StudentBlinkConfig
) {
  const clipId = `eye-clip-${student.id}-${key}`;
  const x = eye.cx - eye.rx - 2;
  const y = eye.cy - eye.ry - 2;
  const w = eye.rx * 2 + 4;
  const h = eye.ry * 2 + 4;

  return (
    <g
      key={clipId}
      transform={`rotate(${student.tiltDeg} ${eye.cx} ${eye.cy})`}
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse cx={eye.cx} cy={eye.cy} rx={eye.rx} ry={eye.ry} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <g
          className="hero-eyelid"
          style={{
            animationName: student.animationName,
            animationDuration: `${student.durationSec}s`,
            animationDelay: `${student.delaySec}s`,
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
          }}
        >
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={4}
            fill={student.lidColor}
          />
          {/* Subtle upper-lid crease depth & curved lower lash edge */}
          <rect
            x={x}
            y={y + h - 4}
            width={w}
            height={4}
            fill={student.lashColor}
            fillOpacity={0.82}
          />
        </g>
      </g>
    </g>
  );
}

export function AnimatedStudentHero() {
  return (
    <section
      aria-label="Welcome to Spaceman Academy"
      className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(180deg,#F9FBFD_0%,#FCFDFF_36%,#FFFFFF_62%,#FFFFFF_100%)] pt-4 sm:pt-5 lg:min-h-[calc(100svh-4rem)] lg:pt-5"
    >
      {/* Subtle porcelain atmospheric aura behind headline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-56 w-[44rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(206,226,246,0.52)_0%,rgba(249,251,253,0)_74%)]"
      />

      {/* Centered Hero Headline & CTAs */}
      <div className="relative z-20 mx-auto w-full max-w-3xl shrink-0 px-4 text-center sm:px-6 lg:px-8">
        <h1 className="mx-auto max-w-2xl text-[2rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[2.65rem] lg:text-[2.95rem]">
          Master Life Sciences,
          <span className="block bg-gradient-to-r from-[#0F172A] via-[#1D46B0] to-[#2457D6] bg-clip-text text-transparent">
            Build Your Future.
          </span>
        </h1>

        <p className="mx-auto mt-2.5 max-w-[540px] text-sm leading-[1.55] text-slate-600 sm:text-[15px]">
          Structured 14-unit video lessons, NTA-style CBT exams, and faculty
          mentorship for CSIR-NET Life Sciences aspirants.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register"
            className="inline-flex h-11 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-[#11151C] py-1.5 pl-5 pr-1.5 text-sm font-semibold text-white shadow-[0_14px_28px_-10px_rgba(15,23,42,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-[background-color,transform,box-shadow] hover:-translate-y-[1px] hover:bg-[#1E2634] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2 sm:pl-6"
          >
            <span>Start Learning Free</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#11151C]">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/courses"
            className="inline-flex h-11 items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-[#DCE5F0] bg-white/95 pl-2 pr-5 text-sm font-medium text-[#0F172A] shadow-[0_10px_22px_-10px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.98)] transition-[background-color,border-color,transform,box-shadow] hover:-translate-y-[1px] hover:border-[#C5D5E8] hover:bg-[#F4F8FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6] focus-visible:ring-offset-2 sm:pr-6"
          >
            <Image
              src="/hero/hero-avatar-pill.jpg"
              alt=""
              width={28}
              height={28}
              priority
              unoptimized
              className="h-7 w-7 rounded-full object-cover object-top ring-1 ring-[#DCE5F0]"
            />
            Explore Courses
          </Link>
        </div>
      </div>

      {/* Full-bleed edge-to-edge 3:1 living student banner locked 1:1 with SVG eye-blink overlay */}
      <div className="relative z-10 mt-1 flex flex-1 items-end select-none lg:-mt-4">
        <div
          className="relative aspect-[3/1] w-full"
          style={{
            animation: "hero-scene-breathe 8s ease-in-out infinite",
          }}
        >
          <Image
            src="/hero/hero-group-wide.jpg"
            alt="Joyful group of diverse Life Sciences students smiling together at Spaceman Academy"
            width={1344}
            height={448}
            priority
            unoptimized
            className="block h-full w-full object-cover object-bottom"
            draggable={false}
          />

          {/* Pixel-locked eyelid blink animation overlay across all 12 students */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1344 448"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {STUDENT_EYES.flatMap((student) => [
              renderEyeLid(student.left, "l", student),
              renderEyeLid(student.right, "r", student),
            ])}
          </svg>
        </div>
      </div>
    </section>
  );
}
