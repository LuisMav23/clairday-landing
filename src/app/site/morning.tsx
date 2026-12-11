"use client";

import { useEffect, useRef, useState } from "react";
import { Flash, Leaf, ToggleLeft, type JiggiconHandle } from "jiggicons-react";
import { FULL, cue } from "./sound";

/**
 * The morning greeting, as on the Mac (App/Panel/MorningView.swift): the screen wakes, and the
 * panel says good morning with today's tasks and the days ahead. It plays once when it scrolls
 * into view, silently; "Show it again" replays it with the leaf's sound, because that one was
 * asked for. The asleep pose applies only under html.anim, so without JavaScript or with Reduce
 * Motion the greeting is simply there.
 */

const TODAY = [
  { text: "Ship v2", meta: "due Fri   #work" },
  { text: "Reply to Mara about the March invoice", meta: "#acme" },
  { text: "Stand-up notes", meta: "every weekday" },
];
const LINGER_MS = 650; // the check stays visible before the row folds away (as in the app)

type Phase = "asleep" | "open" | "started";

export function Morning() {
  const [phase, setPhase] = useState<Phase>("asleep");
  const [run, setRun] = useState(0);
  const scene = useRef<HTMLDivElement>(null);
  const again = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setPhase("open");
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The button that was pressed is gone, so focus moves to what took its place.
  useEffect(() => {
    if (phase === "started") again.current?.focus({ preventScroll: true });
  }, [phase]);

  return (
    <div ref={scene} className={`wake is-${phase}`}>
      <div className="wake-bar" aria-hidden="true">Wed 8:58 AM</div>
      {phase === "started" ? (
        <button
          ref={again}
          type="button"
          className="wake-again"
          onClick={() => {
            setRun((r) => r + 1);
            setPhase("open");
            cue(Leaf.icon, FULL);
          }}
        >
          Show it again
        </button>
      ) : (
        <Greeting
          key={run}
          awake={phase === "open"}
          replay={run > 0}
          onStart={() => {
            cue(Flash.icon);
            setPhase("started");
          }}
        />
      )}
      <div className="wake-lid" aria-hidden="true" />
    </div>
  );
}

function Greeting({ awake, replay, onStart }: { awake: boolean; replay: boolean; onStart: () => void }) {
  const [state, setState] = useState<("open" | "done" | "gone")[]>(TODAY.map(() => "open"));
  const leaf = useRef<JiggiconHandle>(null);
  const start = useRef<HTMLButtonElement>(null);
  const left = state.filter((s) => s === "open").length;

  useEffect(() => {
    if (!awake || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => leaf.current?.play(), replay ? 150 : 900);
    return () => clearTimeout(t);
  }, [awake, replay]);

  useEffect(() => {
    if (replay) start.current?.focus({ preventScroll: true });
  }, [replay]);

  const mark = (i: number, s: "done" | "gone") => setState((all) => all.map((x, j) => (j === i ? s : x)));

  return (
    <div className={`greet${replay ? " is-replay" : ""}`} role="group" aria-label="Morning greeting">
      <div className="greet-head">
        <Leaf ref={leaf} size={26} animate="none" className="greet-leaf" />
        <div>
          <h3>Good morning, Sam.</h3>
          <p>Wednesday{left > 0 && ` · ${left} ${left === 1 ? "task" : "tasks"}`}</p>
        </div>
      </div>

      <h4>Today</h4>
      {state.every((s) => s === "gone") && <p className="greet-none" role="status">Nothing on Today.</p>}
      <ul className="panel-list">
        {TODAY.map((t, i) => (
          <li
            key={t.text}
            inert={state[i] === "gone"}
            className={state[i] === "gone" ? "is-done is-leaving" : state[i] === "done" ? "is-done" : undefined}
            style={{ "--i": i } as React.CSSProperties}
          >
            <div className="row-inner">
              <button
                type="button"
                className="tick"
                role="checkbox"
                aria-checked={state[i] !== "open"}
                aria-label={`Complete ${t.text}`}
                disabled={state[i] !== "open"}
                onClick={() => {
                  mark(i, "done");
                  cue(ToggleLeft.icon);
                  setTimeout(() => mark(i, "gone"), LINGER_MS);
                }}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4 6.8 11 12 5.4" /></svg>
              </button>
              <span className="row">
                <span className="title">{t.text}</span>
                <span className="meta">{t.meta}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="greet-ahead">
        <h4>Coming up</h4>
        <dl>
          <div><dt>Tomorrow</dt><dd>Call Anna · Review Jun’s pull request</dd></div>
          <div><dt>Fri</dt><dd>Book dentist</dd></div>
        </dl>
      </div>

      <div className="panel-foot">
        <button ref={start} type="button" className="greet-start" onClick={onStart}>
          <kbd aria-hidden="true">↵</kbd> start the day
        </button>
        {left > 0 && <span className="foot-note" aria-hidden="true">Tick a circle to finish it</span>}
      </div>
    </div>
  );
}
