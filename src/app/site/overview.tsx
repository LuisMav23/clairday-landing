"use client";

import { useEffect, useRef, useState } from "react";
import { WeatherMoon, type JiggiconHandle } from "jiggicons-react";

/**
 * The end of the Mac app's Day overview, rebuilt in HTML with the same example data as its
 * snapshot: what you did and where the time went, nothing else from the window. It plays when
 * it scrolls into view: the moon moves, the numbers count up, then the tag bars fill. It plays once and
 * stays still afterwards. Silent: sound on this page only answers something the visitor did.
 * The colours are the app's (DayOverviewView).
 */

const TAGS = [
  { tag: "#acme", n: 4 },
  { tag: "#home", n: 2 },
  { tag: "#api", n: 1 },
];
const COUNT_MS = 1100;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function Overview() {
  const root = useRef<HTMLDivElement>(null);
  const moon = useRef<JiggiconHandle>(null);
  const [state, setState] = useState<"pre" | "play" | "done">("pre");
  const [t, setT] = useState(1); // count-up progress; 1 = the real numbers (also before JS runs)

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setState("play");
        moon.current?.play();
        if (still) return;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / COUNT_MS);
          setT(easeOut(p));
          if (p < 1) raf = requestAnimationFrame(tick);
          else setState("done");
        };
        setT(0);
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const count = (n: number) => Math.round(n * t);
  const minutes = count(87);

  return (
    <div
      ref={root}
      className={`ov is-${state}`}
      role="img"
      aria-label="Clear day. Finished at 5:42 PM. 1 hour 27 minutes of focus today, in 3 stretches. Nicely done. 7 done, 1 let go, 1 hour 27 minutes focused, 3 times, longest 50 minutes, 15 this week. Where it went: #acme 4, #home 2, #api 1. Longest: Ship v2 release notes, 55 minutes."
    >
      <div className="ov-head" aria-hidden="true">
        <h3 className="ov-title">
          <WeatherMoon ref={moon} size={28} animate="none" className="ov-moon" />
          Clear day.
        </h3>
        <p className="ov-sub">Finished at 5:42 PM</p>
        <p className="ov-said">1h 27m of focus today, in 3 stretches. Nicely done.</p>
      </div>

      <div className="ov-stats" aria-hidden="true">
        <div className="ov-stat" style={{ "--i": 0 } as React.CSSProperties}>
          <b className="num">{count(7)}</b>
          <span>done</span>
          <small>1 let go</small>
        </div>
        <div className="ov-stat" style={{ "--i": 1 } as React.CSSProperties}>
          <b className="num">
            {Math.floor(minutes / 60) > 0 && `${Math.floor(minutes / 60)}h `}
            {minutes % 60}m
          </b>
          <span>focused</span>
          <small>3 times · longest 50 min</small>
        </div>
        <div className="ov-stat" style={{ "--i": 2 } as React.CSSProperties}>
          <b className="num">{count(15)}</b>
          <span>this week</span>
        </div>
      </div>

      <div className="ov-rule" aria-hidden="true" />

      <div className="ov-went" aria-hidden="true">
        <div className="ov-label">Where it went</div>
        {TAGS.map((tg, i) => (
          <div key={tg.tag} className="ov-tag" style={{ "--i": i } as React.CSSProperties}>
            <span className="ov-tag-name">{tg.tag}</span>
            <span className="ov-tag-track">
              <span className="ov-tag-bar" style={{ width: `${(tg.n / TAGS[0].n) * 100}%` }} />
              <span className="ov-tag-n num">{tg.n}</span>
            </span>
          </div>
        ))}
        <p className="ov-longest">
          Longest
          <span className="ov-longest-task">
            <b>Ship v2 release notes</b> <span>55 min</span>
          </span>
        </p>
      </div>
    </div>
  );
}
