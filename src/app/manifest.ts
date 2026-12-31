import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Spaceman Academy — CSIR-NET Life Sciences LMS",
    short_name: "Spaceman Academy",
    description:
      "Structured 14-unit preparation, video lessons, online CBT examinations, analytics, and mentorship for CSIR-NET Life Sciences.",
    start_url: "/",
    display: "standalone",
    background_color: "#F9FBFD",
    theme_color: "#0F172A",
    icons: [
      {
        src: "/site-logos/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/site-logos/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/site-logos/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}

