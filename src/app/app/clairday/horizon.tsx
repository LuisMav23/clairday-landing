"use client";
import { useClair } from "./world";

/**
 * The top of every Clairday surface: the hour's sky with one sun on the horizon, where the page
 * begins (App/UI/Horizon.swift in the Mac app). The sun climbs as the day's tasks are finished.
 * With the sky turned off in Settings there's no sun and no colour, only the words.
 */
export function Sky({ className = "", clear = false, children }: { className?: string; clear?: boolean; children?: React.ReactNode }) {
  const w = useClair();
  const total = w.today.length + w.done.length;
  const rise = clear ? 1 : 0.4 + (0.6 * w.done.length) / Math.max(1, total);
  return (
    <div className={"skytop " + className} style={{ "--rise": rise } as React.CSSProperties}>
      {w.s.sky && <i className="sun" aria-hidden />}
      {children}
    </div>
  );
}
