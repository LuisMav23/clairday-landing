"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The Focus notch, behaving as it does on the Mac (App/Panel/Notch.swift), at the app's sizes in
 * points: the camera's cutout is 180 × 32, open it's 230 wider with 8-point shoulders. Point at
 * it and it opens to the task you're on with a Focus button; Focus asks how long; then a line of
 * light round its edge counts down, here sped up so a whole focus takes 20 seconds. At the end:
 * Done, or five more. On first scroll into view it opens once by itself. On touch, tap it.
 */

type Phase = "rest" | "task" | "choose" | "message" | "running" | "peek" | "over";
type Shape = { w: number; h: number; s: number; c: number; inset: number };

const CUT = { w: 180, h: 32 };
const RIM = 4;
const SCREEN = { w: 520, h: 230 };
const DEMO_MS = 20000; // a whole focus, sped up
const LENGTHS = [15, 25, 45, 60];

const target = (phase: Phase, line: boolean): Shape => {
  switch (phase) {
    case "task":
    case "peek":
      return { w: CUT.w + 230, h: CUT.h + 58, s: 8, c: 22, inset: 3 };
    case "choose":
    case "over":
      return { w: CUT.w + 230, h: CUT.h + 78, s: 8, c: 22, inset: 3 };
    case "message":
      return { w: CUT.w + 140, h: CUT.h + 36, s: 8, c: 18, inset: 3 };
    default:
      return line
        ? { w: CUT.w + 2 * RIM, h: CUT.h + RIM, s: 0, c: 9 + RIM, inset: RIM / 2 }
        : { w: CUT.w, h: CUT.h, s: 0, c: 9, inset: RIM / 2 };
  }
};

const notchPath = ({ w, h, s, c }: Shape) => {
  const W = w + 2 * s, l = s, t = W - s;
  return `M0 0 Q${l} 0 ${l} ${s} L${l} ${h - c} Q${l} ${h} ${l + c} ${h} L${t - c} ${h} Q${t} ${h} ${t} ${h - c} L${t} ${s} Q${t} 0 ${W} 0 Z`;
};
const outlinePath = ({ w, h, s, c: corner, inset }: Shape) => {
  const W = w + 2 * s, l = s + inset, t = W - s - inset, b = h - inset, c = Math.max(corner - inset, 0);
  return `M${l} ${s} L${l} ${b - c} Q${l} ${b} ${l + c} ${b} L${t - c} ${b} Q${t} ${b} ${t} ${b - c} L${t} ${s}`;
};

/** Springs the black toward its target size: a little give opening, none closing. */
function useShape(goal: Shape, still: boolean) {
  const [shape, setShape] = useState(goal);
  const state = useRef({ x: goal, v: { w: 0, h: 0, s: 0, c: 0, inset: 0 } as Shape });
  useEffect(() => {
    if (still) {
      state.current.x = goal;
      const raf = requestAnimationFrame(() => setShape(goal));
      return () => cancelAnimationFrame(raf);
    }
    const opening = goal.h > state.current.x.h;
    const [k, d] = opening ? [320, 22] : [420, 41]; // stiffness, damping (≈ no bounce closing)
    let raf = 0;
    let last = performance.now();
    const keys = ["w", "h", "s", "c", "inset"] as const;
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const { x, v } = state.current;
      const nx = { ...x }, nv = { ...v };
      let moving = false;
      for (const key of keys) {
        const a = -k * (x[key] - goal[key]) - d * v[key];
        nv[key] = v[key] + a * dt;
        nx[key] = x[key] + nv[key] * dt;
        if (Math.abs(nx[key] - goal[key]) > 0.05 || Math.abs(nv[key]) > 0.05) moving = true;
      }
      // Never smaller than the camera's own notch.
      nx.w = Math.max(nx.w, CUT.w);
      nx.h = Math.max(nx.h, CUT.h);
      state.current = moving ? { x: nx, v: nv } : { x: goal, v: { w: 0, h: 0, s: 0, c: 0, inset: 0 } };
      setShape(state.current.x);
      if (moving) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [goal.w, goal.h, goal.s, goal.c, goal.inset, still]); // eslint-disable-line react-hooks/exhaustive-deps
  return shape;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const timeOfDay = (min: number) => `${Math.floor(min / 60) > 12 ? Math.floor(min / 60) - 12 : Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")} AM`;

const Mark = ({ size = 15 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className="fn-mark">
    <path d="M2 18.5H22M7 18.5a5 5 0 0 1 10 0M12 6.5V9.5M4.4 10.6l2 2M19.6 10.6l-2 2" />
  </svg>
);

export function FocusNotch() {
  const scene = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("rest");
  const [minutes, setMinutes] = useState(25);
  const [run, setRun] = useState<{ start: number; ms: number } | null>(null);
  const [now, setNow] = useState(0);
  const [k, setK] = useState(1);
  const [still, setStill] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const leave = useRef<ReturnType<typeof setTimeout> | null>(null);

  const running = run !== null;
  const progress = run ? Math.min(1, (now - run.start) / run.ms) : 0;
  const elapsed = progress * minutes * 60;
  const shape = useShape(target(phase, running), still);

  // Fit the screen to the column.
  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const ro = new ResizeObserver(([e]) => setK(e.contentRect.width / SCREEN.w));
    ro.observe(el);
    let timer: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        timer = setTimeout(() => setPhase((p) => (p === "rest" ? "task" : p)), 600);
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  // The clock, while focusing.
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (t - run.start >= run.ms) {
        setPhase("over");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  const cancelLeave = () => {
    if (leave.current) clearTimeout(leave.current);
    leave.current = null;
  };
  const point = () => {
    cancelLeave();
    setPhase((p) => (p === "rest" ? (running ? "peek" : "task") : p));
  };
  const away = () => {
    cancelLeave();
    leave.current = setTimeout(() => setPhase((p) => (p === "task" ? "rest" : p === "peek" ? "rest" : p)), 500);
  };
  const choose = (m: number) => {
    setMinutes(m);
    setSaid(null);
    setPhase("message");
    setTimeout(() => {
      const t = performance.now();
      setNow(t);
      setRun({ start: t, ms: DEMO_MS });
      setPhase("rest");
    }, 1400);
  };
  const answer = (done: boolean) => {
    if (done) {
      setRun(null);
      setPhase("rest");
      setSaid("Done. Ship v2 is ticked off.");
      return;
    }
    // Five more: the same focus, 5 minutes longer.
    const total = minutes + 5;
    const t = performance.now();
    setMinutes(total);
    setRun({ start: t - (DEMO_MS * minutes) / total, ms: DEMO_MS });
    setNow(t);
    setPhase("rest");
  };

  const W = shape.w + 2 * shape.s;
  const lineLeft = phase === "over" ? 1 : Math.max(0.004, 1 - progress);
  const showLine = running && (phase === "rest" || phase === "peek" || phase === "over");
  const minute = 10 * 60 + 42 + (running ? Math.floor(elapsed / 60) : 0);
  const hint =
    said ??
    (phase === "rest" && !running ? "Point at the notch" :
      phase === "task" ? "Press Focus" :
      phase === "choose" ? "Pick how long" :
      phase === "over" ? "Done, or five more?" :
      running ? `Sped up: ${minutes} minutes take 20 seconds. Point at the notch to see how long.` : "");

  return (
    <div
      ref={scene}
      className="fn-scene"
      style={{ height: SCREEN.h * k + 40 }}
      onPointerLeave={(e) => e.pointerType === "mouse" && away()}
      role="group"
      aria-label="Try the Focus notch: rest the pointer on the notch and it opens to Ship v2 with a Focus button. Choose 25 minutes and a line of light around the notch counts down. When it ends, Done or 5 more."
    >
      <div className="fn-screen" style={{ width: SCREEN.w, height: SCREEN.h, transform: `scale(${k})` }}>
        <div className="fn-menubar" aria-hidden="true">
          <b>Xcode</b>
          <span>File</span>
          <span>Edit</span>
          <span className="fn-right">
            <Mark size={13} />
            {running && <span className="num">{clock(elapsed)}</span>}
          </span>
          <span className="num">Wed {timeOfDay(minute)}</span>
        </div>
        <div className="fn-window" aria-hidden="true"><span /><span /><span /><span /></div>

        <div
          className="fn-notch"
          style={{ left: SCREEN.w / 2 - W / 2, width: W, height: shape.h }}
          onPointerEnter={(e) => e.pointerType === "mouse" && point()}
          onPointerLeave={(e) => e.pointerType === "mouse" && (phase === "task" || phase === "peek") && away()}
          onClick={(e) => {
            if ((e.nativeEvent as PointerEvent).pointerType === "mouse") return;
            if (phase === "rest") point();
          }}
        >
          <svg width={W} height={shape.h} viewBox={`0 0 ${W} ${shape.h}`} className="fn-black" aria-hidden="true">
            <defs><clipPath id="fn-clip"><path d={notchPath(shape)} /></clipPath></defs>
            <path d={notchPath(shape)} fill="#000" />
            {showLine && (
              <g clipPath="url(#fn-clip)">
                <path d={outlinePath(shape)} pathLength={1} className="fn-line" strokeDasharray={`${lineLeft} 2`} strokeDashoffset={-(0.5 - lineLeft / 2)} />
                <path d={outlinePath(shape)} pathLength={1} className="fn-core" strokeDasharray={`${lineLeft} 2`} strokeDashoffset={-(0.5 - lineLeft / 2)} />
              </g>
            )}
          </svg>
          <div className="fn-inside" style={{ left: shape.s, width: shape.w, height: shape.h, borderRadius: `0 0 ${shape.c}px ${shape.c}px` }}>
            {phase !== "rest" && phase !== "message" && (
              <div className="fn-wings" key={`w-${phase}`}>
                <Mark />
                {phase === "task" && <span className="fn-small">3 left</span>}
                {phase === "peek" && <span className="fn-small num"><b>{clock(elapsed)}</b> of {minutes} min</span>}
              </div>
            )}
            {(phase === "task" || phase === "peek") && (
              <div className="fn-task" key={`t-${phase}`}>
                <span className="fn-circle" />
                <span className="fn-task-body">
                  <span className="fn-title-row">
                    <span className="fn-title">Ship v2</span>
                    {phase === "task" ? (
                      <button type="button" className="fn-cap is-prominent" onClick={() => setPhase("choose")}>Focus</button>
                    ) : (
                      <>
                        <button type="button" className="fn-cap" onClick={() => answer(false)}>+5</button>
                        <button type="button" className="fn-cap" onClick={() => { setRun(null); setPhase("rest"); setSaid("Stopped. The task stays in Doing."); }}>Stop</button>
                      </>
                    )}
                  </span>
                  <span className="fn-meta num">
                    <b>{phase === "task" ? "Now" : `Until ${timeOfDay(10 * 60 + 42 + minutes)}`}</b> · due Fri
                  </span>
                </span>
              </div>
            )}
            {phase === "choose" && (
              <div className="fn-ask" key="choose">
                <div className="fn-ask-title"><span>Focus on </span>Ship v2</div>
                <div className="fn-caps">
                  {LENGTHS.map((m) => (
                    <button type="button" key={m} className={`fn-cap${m === 25 ? " is-prominent" : ""}`} onClick={() => choose(m)}>{m} min</button>
                  ))}
                  <span className="fn-cap is-quiet" title="In the app, Other… lets you type any length">Other…</span>
                </div>
              </div>
            )}
            {phase === "message" && (
              <div className="fn-message" key="message">
                <Mark /><b>Focus</b><span className="num">until {timeOfDay(10 * 60 + 42 + minutes)}</span>
              </div>
            )}
            {phase === "over" && (
              <div className="fn-ask" key="over">
                <div className="fn-ask-title num"><em>{minutes} min</em> on Ship v2</div>
                <div className="fn-caps">
                  <button type="button" className="fn-cap is-prominent" onClick={() => answer(true)}>Done</button>
                  <button type="button" className="fn-cap" onClick={() => answer(false)}>5 more</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <span className="fn-hint" aria-live="polite">{hint}</span>
    </div>
  );
}
