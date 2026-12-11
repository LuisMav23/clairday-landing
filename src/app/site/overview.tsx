"use client";

import { useEffect, useRef, useState } from "react";
import { WeatherMoon, type JiggiconHandle } from "jiggicons-react";

/**
 * The Mac app's Day overview, rebuilt in HTML with the same example data as its snapshot, so it
 * can play when it scrolls into view: the moon moves, the numbers count up, the two-week bars
 * grow left to right, then the tag bars and the "What's left" segments fill. It plays once and
 * stays still afterwards. Silent: sound on this page only answers something the visitor did.
 * The colours are the app's (DayOverviewView): past days in ink, today in the accent, days to
 * come and the "What's left" parts in the validated ordinal accent ramp.
 */

type Kind = "past" | "today" | "future";
type Day = { d: string; kind: Kind; n: number; dot?: "open" | "rest" | "cleared"; flag?: boolean; label?: boolean };

const DAYS: Day[] = [
  { d: "T", kind: "past", n: 0, dot: "open" },
  { d: "F", kind: "past", n: 0, dot: "open" },
  { d: "S", kind: "past", n: 0, dot: "rest" },
  { d: "S", kind: "past", n: 0, dot: "rest" },
  { d: "M", kind: "past", n: 5, dot: "cleared", label: true },
  { d: "T", kind: "past", n: 3, dot: "cleared" },
  { d: "W", kind: "today", n: 7, dot: "cleared", label: true },
  { d: "T", kind: "future", n: 2 },
  { d: "F", kind: "future", n: 3, label: true },
  { d: "S", kind: "future", n: 1 },
  { d: "S", kind: "future", n: 0 },
  { d: "M", kind: "future", n: 0, flag: true },
  { d: "T", kind: "future", n: 1, flag: true },
  { d: "W", kind: "future", n: 0 },
];
const MAX = 7;
// Focus this week, Sunday first: minutes on the timer each day (today is Wednesday).
const FOCUS = [0, 90, 40, 87, 0, 0, 0];
const FOCUS_DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const FOCUS_TODAY = 3;
const FOCUS_MAX = Math.max(...FOCUS);
const TAGS = [
  { tag: "#acme", n: 4 },
  { tag: "#home", n: 2 },
  { tag: "#api", n: 1 },
];
const LEFT = [
  { name: "Next 7 days", n: 7, step: 1 },
  { name: "Further out", n: 2, step: 2 },
  { name: "Waiting", n: 1, step: 3 },
];
const LEFT_TOTAL = LEFT.reduce((s, p) => s + p.n, 0);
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
  const week = count(217);

  return (
    <div
      ref={root}
      className={`ov is-${state}`}
      role="img"
      aria-label="Clear day. Finished at 5:42 PM. 1 hour 27 minutes of focus today, in 3 stretches. Nicely done. 7 done, 1 let go, 1 hour 27 minutes focused, 3 times, longest 50 minutes, 15 this week, 10 open. Cleared 3 of 3 workdays this week. Focus this week: 3 hours 37 minutes, about 1 hour 10 minutes a day, on 3 days. Where it went: #acme 4, #home 2, #api 1. What's left: 7 in the next 7 days, 2 further out, 1 waiting."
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
        <div className="ov-stat" style={{ "--i": 3 } as React.CSSProperties}>
          <b className="num">{count(10)}</b>
          <span>open</span>
        </div>
      </div>

      <div className="ov-rule" aria-hidden="true" />

      <div className="ov-time" aria-hidden="true">
        <div className="ov-time-head">
          <span>Last 7 days</span>
          <span>Next 7 days</span>
        </div>
        <div className="ov-cols">
          {DAYS.map((day, i) => {
            const h = day.n ? Math.max(6, (day.n / MAX) * 64) : 0;
            return (
              <div key={i} className={`ov-col is-${day.kind}`} style={{ "--i": i } as React.CSSProperties}>
                <div className="ov-plot">
                  {day.label && <span className="ov-val num">{day.n}</span>}
                  {day.n > 0 ? (
                    <span className="ov-bar" style={{ height: h }} />
                  ) : day.dot === "rest" ? (
                    <span className="ov-rest" />
                  ) : (
                    <span className="ov-stub" />
                  )}
                </div>
                <span className="ov-day">{day.d}</span>
                <span className="ov-mark">
                  {day.dot === "cleared" && <i className="dot-cleared" />}
                  {day.dot === "open" && <i className="dot-open" />}
                  {day.dot === "rest" && <i className="dot-rest" />}
                  {day.flag && (
                    <svg viewBox="0 0 10 10" className="ov-flag">
                      <path d="M2 9.5V1h6L6.6 3.3 8 5.6H2" />
                    </svg>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        <div className="ov-legend">
          <span><i className="sw sw-done" />done</span>
          <span><i className="sw sw-planned" />planned</span>
          <span>
            <svg viewBox="0 0 10 10" className="ov-flag"><path d="M2 9.5V1h6L6.6 3.3 8 5.6H2" /></svg>deadline
          </span>
          <span className="ov-cleared">Cleared 3 of 3 workdays this week</span>
        </div>
      </div>

      <div className="ov-rule" aria-hidden="true" />

      <div className="ov-focus" aria-hidden="true">
        <div className="ov-label">Focus this week</div>
        <div className="ov-focus-row">
          <div className="ov-focus-total">
            <b className="num">{Math.floor(week / 60)}h {week % 60}m</b>
            <span>about 1h 10m a day, on 3 days</span>
          </div>
          <div className="ov-focus-days">
            {FOCUS.map((m, i) => (
              <div key={i} className={`ov-fday${i === FOCUS_TODAY ? " is-today" : ""}`} style={{ "--i": i } as React.CSSProperties}>
                <span className="ov-fplot">
                  {m > 0 ? <span className="ov-fbar" style={{ height: Math.max(8, (m / FOCUS_MAX) * 44) }} /> : <span className="ov-fdot" />}
                </span>
                <span className="ov-day">{FOCUS_DAYS[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="ov-rule" aria-hidden="true" />

      <div className="ov-two" aria-hidden="true">
        <div className="ov-went">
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
        <div className="ov-left">
          <div className="ov-label">What’s left</div>
          <div className="ov-seg">
            {LEFT.map((p, i) => (
              <span
                key={p.name}
                className={`seg ramp-${p.step}`}
                style={{ flexGrow: p.n / LEFT_TOTAL, "--i": i } as React.CSSProperties}
              />
            ))}
          </div>
          {LEFT.map((p, i) => (
            <div key={p.name} className="ov-part" style={{ "--i": i } as React.CSSProperties}>
              <i className={`sw ramp-${p.step}`} />
              <span>{p.name}</span>
              <span className="num">{count(p.n)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
