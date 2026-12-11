"use client";

import { useEffect } from "react";

/** Registers the offline service worker in production only, so development never serves stale files. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Offline support is a bonus; the app works without it.
    });
  }, []);
  return null;
}
