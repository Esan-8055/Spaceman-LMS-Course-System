"use client";

import { useEffect } from "react";
import { getFirebaseAnalytics } from "@/lib/firebase/client";

/**
 * Safely initializes Firebase Analytics on mount in supported browsers only.
 */
export function AnalyticsBootstrap() {
  useEffect(() => {
    void getFirebaseAnalytics();
  }, []);

  return null;
}

