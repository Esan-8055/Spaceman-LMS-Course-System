import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { AnalyticsBootstrap } from "@/components/shared/analytics-bootstrap";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const viewport: Viewport = {
  themeColor: "#F9FBFD",
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Spaceman Academy — CSIR-NET Life Sciences LMS",
    template: "%s | Spaceman Academy",
  },
  description:
    "Structured courses, 14-unit preparation framework, video lessons, online CBT examinations, analytics, and mentorship for CSIR-NET Life Sciences and competitive exams.",
  icons: {
    icon: [
      { url: "/site-logos/favicon.svg", type: "image/svg+xml" },
      { url: "/site-logos/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/site-logos/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/site-logos/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/site-logos/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/site-logos/favicon.ico", sizes: "any" },
    ],
    apple: [
      {
        url: "/site-logos/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: ["/site-logos/favicon.ico"],
  },
  openGraph: {
    type: "website",
    siteName: "Spaceman Academy",
    title: "Spaceman Academy — CSIR-NET Life Sciences LMS",
    description:
      "Structured courses, 14-unit preparation framework, video lessons, online CBT examinations, analytics, and mentorship for CSIR-NET Life Sciences.",
    images: [
      {
        url: "/site-logos/social-share-image-og-blue-1200x630.png",
        width: 1200,
        height: 630,
        alt: "Spaceman Academy — CSIR-NET Life Sciences LMS",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Spaceman Academy — CSIR-NET Life Sciences LMS",
    description:
      "Structured courses, 14-unit preparation framework, video lessons, online CBT examinations, analytics, and mentorship for CSIR-NET Life Sciences.",
    images: ["/site-logos/social-share-image-og-blue-1200x630.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F9FBFD] text-[#0F172A] clay-canvas">
        {children}
        <AnalyticsBootstrap />
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            style: {
              background: "rgba(255, 255, 255, 0.96)",
              border: "1px solid #E3EAF2",
              borderRadius: "18px",
              color: "#0F172A",
              backdropFilter: "blur(12px)",
              boxShadow:
                "0 16px 34px -14px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.96)",
            },
          }}
        />
      </body>
    </html>
  );
}
