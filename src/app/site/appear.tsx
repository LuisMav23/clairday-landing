"use client";

import { useEffect } from "react";

/**
 * Plays each section's appear animation once, when it comes on screen. Every element marked
 * with data-anim gets "is-in" the first time a fifth of it is visible; site.css holds the
 * animation for each kind (each one acts out what that section does). The page's inline script
 * adds "anim" to <html> before first paint (and only without Reduce Motion), so the start poses
 * never flash, and without JavaScript everything simply shows.
 */
export function Appear() {
  useEffect(() => {
    if (!document.documentElement.classList.contains("anim")) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target;
          el.classList.add("is-in");
          io.unobserve(el);
          // Once it has played, it's settled: later re-renders (a card dropped on the board) don't replay it.
          setTimeout(() => el.classList.add("is-settled"), 3000);
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -6% 0px" },
    );
    document.querySelectorAll(".site [data-anim]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}

/** Runs before paint: opt in to the start poses only when motion is welcome. */
export const APPEAR_SCRIPT =
  "try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('anim')}catch(e){}";
