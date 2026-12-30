"use client";

import { useEffect, useRef, useState } from "react";
import { Flash, Leaf, ToggleLeft } from "jiggicons-react";
import { AppSky, Facts, Tick, sunRise } from "./bits";
import { FULL, cue } from "./sound";

/**
 * The morning greeting, as on the Mac (App/Panel/MorningView.swift): the screen wakes, and the
 * panel says good morning with today's tasks and the next meeting. It plays once when it scrolls
 * into view, silently; "Show it again" replays it with its sound, because that one was
 * asked for. The asleep pose applies only under html.anim, so without JavaScript or with Reduce
 * Motion the greeting is simply there.
 */

const TODAY = [
  { text: "Ship v2", meta: ["due Fri", "pin:", "#work"] },
  { text: "Reply to Mara about the March invoice", meta: ["#acme"] },
  { text: "Stand-up notes", meta: ["repeat:Weekdays"] },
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
  const start = useRef<HTMLButtonElement>(null);
  const left = state.filter((s) => s === "open").length;

  useEffect(() => {
    if (replay) start.current?.focus({ preventScroll: true });
  }, [replay]);

  const mark = (i: number, s: "done" | "gone") => setState((all) => all.map((x, j) => (j === i ? s : x)));

  return (
    <div className={`greet${replay ? " is-replay" : ""}`} role="group" aria-label="Morning greeting">
      <AppSky className="greet-head" rise={awake ? sunRise(TODAY.length - left, left) : 0}>
        <h3>Good morning, Sam.</h3>
        <p>Wednesday, December 2{left > 0 && ` · ${left} ${left === 1 ? "task" : "tasks"}`}</p>
      </AppSky>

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
              <Tick
                done={state[i] !== "open"}
                label={`Complete ${t.text}`}
                onClick={() => {
                  mark(i, "done");
                  cue(ToggleLeft.icon);
                  setTimeout(() => mark(i, "gone"), LINGER_MS);
                }}
              />
              <span className="row">
                <span className="title">{t.text}</span>
                <Facts facts={t.meta} />
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="greet-ahead">
        <h4>Next meeting</h4>
        <dl>
          <div><dt>1:00 PM</dt><dd>Design review</dd></div>
        </dl>
      </div>

      <div className="panel-foot">
        <button ref={start} type="button" className="greet-start" onClick={onStart}>
          <kbd aria-hidden="true">↵</kbd> start the day
        </button>
      </div>
    </div>
  );
}
