"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/**
 * Eases the page's scroll, so the day goes by slowly: the sun's descent and the sky's colour
 * follow the scroll (site.css drives them with scroll timelines), and a glide makes them read as
 * one long sunset instead of jumps. Lenis moves the real scroll position, so scroll timelines,
 * IntersectionObserver reveals and anchor links all keep working.
 *
 * Only the mouse wheel and trackpad are eased; keys keep their own scroll and touch keeps the
 * phone's momentum. Off with Reduce Motion. Lenis puts a class on <html>, which must not stay there once this page is hidden (the
 * web app at /app shares the document), so it's destroyed on unmount.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      anchors: { duration: 1.6 },
      allowNestedScroll: true,
      autoRaf: true,
    });
    return () => lenis.destroy();
  }, []);
  return null;
}
