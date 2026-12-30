"use client";

import { useEffect, useRef, useState } from "react";
import { ToggleLeft } from "jiggicons-react";
import { Glyph, type GlyphName } from "../app/clairday/glyph";
import { AppSky, Tick } from "./bits";
import { cue } from "./sound";

/**
 * The Now pill, behaving as it does on the Mac: tucked into the edge as a thin accent tab,
 * it slides out when the pointer reaches that edge and tucks back 0.6 s after it leaves.
 * Pointing at it swaps its facts for quick actions; resting there opens the task's card (a click
 * or tap does too, for touch and keyboards).
 * When the scene first scrolls into view it slides out once by itself, so people see it move.
 * On touch, a tap toggles it.
 */

type Job = { title: string; tag?: string; due?: string; steps: string[] };
const JOBS: Job[] = [
  { title: "Ship v2", due: "Fri", tag: "#work", steps: ["Write release notes", "Bump the version", "Tag the build"] },
  { title: "Reply to Mara about the March invoice", tag: "#acme", steps: [] },
  { title: "Stand-up notes", steps: [] },
];
const LINGER_MS = 650;

const Action = ({ name, label, run }: { name: GlyphName; label: string; run: () => void }) => (
  <button type="button" className="pill-act" title={label} aria-label={label} onClick={run}><Glyph name={name} size={15} /></button>
);

export function NowPill() {
  const [out, setOut] = useState(false);
  const [card, setCard] = useState(false);
  const [at, setAt] = useState(0);
  const [ticked, setTicked] = useState(["Write release notes"]);
  const [finishing, setFinishing] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const tuck = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  const hide = () => {
    setOut(false);
    setCard(false);
  };
  const restCard = (show: boolean) => {
    if (rest.current) clearTimeout(rest.current);
    rest.current = setTimeout(() => setCard(show), show ? 450 : 300);
  };
  const next = () => {
    if (rest.current) clearTimeout(rest.current);
    setAt((n) => (n + 1) % JOBS.length);
    setCard(false);
  };

  const job = JOBS[at];
  const left = job.steps.filter((s) => !ticked.includes(s)).length;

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
        tuck.current = setTimeout(hide, 600);
      }}
      onClick={(e) => {
        if ((e.nativeEvent as PointerEvent).pointerType === "mouse" || (e.target as Element).closest(".pill")) return;
        if (out) hide();
        else setOut(true);
      }}
      role="group"
      aria-label="The Now pill at the edge of the screen. It shows the task you’re on, with quick actions and its steps."
    >
      <div className="pill-window" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <span className="pill-tab" aria-hidden="true" />
      <div
        className="pill"
        onFocus={() => { cancelTuck(); setOut(true); }}
        onPointerEnter={(e) => e.pointerType === "mouse" && restCard(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && restCard(false)}
      >
        {card && (
          <div className="pill-card">
            <AppSky className="pill-sky">
              <span className="pill-lead">{at === 0 ? "Doing" : "Up next"}</span>
              <span className="pill-name">{job.title}</span>
            </AppSky>
            {job.due && <span className="pill-fact"><Glyph name="flag" size={15} />Due {job.due}</span>}
            {job.tag && <span className="pill-fact"><Glyph name="hash" size={15} />{job.tag}</span>}
            {job.steps.length > 0 && <span className="pill-steps">Steps <i>{job.steps.length - left} of {job.steps.length}</i></span>}
            {job.steps.map((s) => (
              <span key={s} className={`pill-step${ticked.includes(s) ? " is-done" : ""}`}>
                <Tick done={ticked.includes(s)} label={`Complete ${s}`} onClick={() => { setTicked([...ticked, s]); cue(ToggleLeft.icon); }} />
                {s}
              </span>
            ))}
          </div>
        )}
        <div className="pill-bar">
          <Tick
            done={finishing}
            label={`Complete ${job.title}`}
            onClick={() => {
              setFinishing(true);
              cue(ToggleLeft.icon);
              setTimeout(() => { setFinishing(false); next(); }, LINGER_MS);
            }}
          />
          <button type="button" className={`pill-open${finishing ? " is-done" : ""}`} aria-expanded={card} onClick={() => setCard(true)}>
            <b>{at === 0 ? "Now" : "Next"}</b>
            <span>{job.title}</span>
          </button>
          <span className="pill-facts" aria-hidden="true">
            {job.due && `due ${job.due}`}
            {left > 0 && <span><Glyph name="steps" size={14} />{left} left</span>}
          </span>
          <span className="pill-acts">
            <Action name="skip" label="Not now" run={next} />
            <Action name="clock" label="Do tomorrow" run={next} />
            <Action name="dots" label="Details" run={() => setCard(true)} />
          </span>
        </div>
      </div>
      <span className="pill-hint" aria-hidden="true">
        <span className="hint-pointer">{out ? "Rest on it for the steps. Move away and it tucks back in." : "Point at the right edge"}</span>
        <span className="hint-touch">{out ? "Tap it for the steps, or outside to tuck it in" : "Tap to slide it out"}</span>
      </span>
    </div>
  );
}
