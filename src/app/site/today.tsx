"use client";

import { useState } from "react";
import { ToggleLeft, WeatherMoon } from "jiggicons-react";
import { Glyph } from "../app/clairday/glyph";
import { AppSky, Facts, Tick, sunRise } from "./bits";
import { FULL, cue } from "./sound";

/**
 * Today's queue, and nothing else from the window: what's next at the top, the rest below.
 * Ticking the top task moves the next one up, and the sun with it; the last one opens the sky.
 */

type Job = { id: number; text: string; facts: string[]; step?: string; done: boolean; leaving: boolean };
const START: Job[] = [
  { id: 1, text: "Ship v2", facts: ["due Fri", "pin:", "#work"], step: "Bump the version", done: false, leaving: false },
  { id: 2, text: "Reply to Mara about the March invoice", facts: ["#acme"], done: false, leaving: false },
  { id: 3, text: "Call the dentist", facts: ["bell:3:00 PM", "#home"], done: false, leaving: false },
  { id: 4, text: "Stand-up notes", facts: ["repeat:Weekdays"], done: false, leaving: false },
];
const LINGER_MS = 650;
const FOLD_MS = 220;

export function Today() {
  const [jobs, setJobs] = useState(START);
  const [focusing, setFocusing] = useState(false);
  const [said, setSaid] = useState("");
  const open = jobs.filter((j) => !j.done).length;
  const done = START.length - jobs.filter((j) => j.id < 10).length;

  const complete = (job: Job, first: boolean) => {
    setJobs((list) => list.map((j) => (j.id === job.id ? { ...j, done: true } : j)));
    cue(ToggleLeft.icon);
    setSaid(`Done: ${job.text}.`);
    setTimeout(() => setJobs((list) => list.map((j) => (j.id === job.id ? { ...j, leaving: true } : j))), LINGER_MS);
    setTimeout(() => {
      setJobs((list) => list.filter((j) => j.id !== job.id));
      if (first) setFocusing(false);
      if (open === 1) cue(WeatherMoon.icon, FULL);
    }, LINGER_MS + FOLD_MS);
  };

  const row = (j: Job, i: number) => (
    <li key={j.id} className={[i === 0 && "tw-next", j.done && "is-done", j.leaving && "is-leaving"].filter(Boolean).join(" ") || undefined}>
      <div className="tw-fold">
        {i === 0 && (
          <div className="tw-lead">{focusing ? "In focus" : "Up next"}</div>
        )}
        <div className="tw-row">
          <Tick done={j.done} label={`Complete ${j.text}`} onClick={() => complete(j, i === 0)} />
          <span className="row">
            <span className="title">{j.text}</span>
            <Facts facts={j.facts} />
          </span>
          {i === 0 && (
            <button type="button" className="tw-focus" onClick={() => setFocusing(!focusing)}>
              <Glyph name={focusing ? "stop" : "play"} size={12} />
              {focusing ? "25 min left" : "Focus"}
            </button>
          )}
        </div>
        {i === 0 && j.step && <div className="tw-step"><Glyph name="turn" size={13} />{j.step}</div>}
      </div>
    </li>
  );

  return (
    <div className="tw" role="group" aria-label="Today’s tasks in Clairday">
      <AppSky className={`tw-head${jobs.length ? "" : " is-clear clear-play"}`} rise={sunRise(START.length - open, open)}>
        <p className="tw-date">Wednesday, December 2</p>
        <h3 key={jobs.length ? "on" : "clear"} className="clear-line">{jobs.length ? "Today" : "Clear day."}</h3>
        <p className="tw-count">{jobs.length ? [open > 0 && `${open} left`, done > 0 && `${done} done`].filter(Boolean).join(" · ") : "Finished at 10:42 AM"}</p>
      </AppSky>
      <div className="tw-page">
        <div className="tw-main">
          {jobs.length > 0 ? (
            <ul className="tw-list">{jobs.map(row)}</ul>
          ) : (
            <div className="tw-clear">
              <button type="button" className="tw-again" onClick={() => setJobs(START)}>Put everything back</button>
            </div>
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  );
}
