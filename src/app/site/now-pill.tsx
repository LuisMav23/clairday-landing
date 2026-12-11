"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The Now pill, behaving as it does on the Mac: tucked into the edge as a thin accent tab,
 * it slides out when the pointer reaches that edge and tucks back 0.6 s after it leaves.
 * When the scene first scrolls into view it slides out once by itself, so people see it move.
 * On touch, a tap toggles it.
 */
export function NowPill() {
  const [out, setOut] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const tuck = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        timer = setTimeout(() => setOut(true), 500);
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const cancelTuck = () => {
    if (tuck.current) clearTimeout(tuck.current);
    tuck.current = null;
  };

  return (
    <div
      ref={scene}
      className={`pill-scene${out ? " is-out" : ""}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        if (r.right - e.clientX < 72 || (e.target as Element).closest(".pill")) {
          cancelTuck();
          setOut(true);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        cancelTuck();
        tuck.current = setTimeout(() => setOut(false), 600);
      }}
      onClick={(e) => {
        if ((e.nativeEvent as PointerEvent).pointerType === "mouse") return;
        setOut((o) => !o);
      }}
      role="img"
      aria-label="The Now pill at the edge of the screen: Ship v2, 25 minutes in, due Friday, 1 of 3 steps. Next step: Bump the version."
    >
      <div className="pill-window" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <div className="pill" aria-hidden="true">
        <span className="pill-tab" />
        <span className="pill-circle" />
        <span className="pill-body">
          <span className="pill-title">Ship v2</span>
          <span className="pill-meta"><b>Now</b>  25 min   due Fri   1 of 3 steps</span>
          <span className="pill-step"><i />Bump the version</span>
        </span>
      </div>
      <span className="pill-hint" aria-hidden="true">
        <span className="hint-pointer">{out ? "Move away and it tucks back in" : "Point at the right edge"}</span>
        <span className="hint-touch">{out ? "Tap to tuck it back in" : "Tap to slide it out"}</span>
      </span>
    </div>
  );
}
