"use client";
import { useEffect, useRef } from "react";
import { addDays, dayKey } from "../../../lib/dates";
import { Board } from "./board";
import { Details } from "./details";
import { Glyph, type GlyphName } from "./glyph";
import { ClearDay } from "./overview";
import { Chips, Key, Row } from "./parts";
import { clock, dueText, longDate } from "./theme";
import { skyStyle, surface, useClair } from "./world";
import { Heading } from "./window";

const STAGE_ICON: Record<string, GlyphName> = { dawn: "sunrise", morning: "cloudsun", afternoon: "sun", sunset: "sunrise", evening: "moon" };

function Foot({ keys }: { keys: [string, string, (() => void)?][] }) {
  const w = useClair();
  return (
    <div className="pfoot">
      {keys.map(([k, label, run]) => (
        <button key={label} onClick={run} tabIndex={run ? 0 : -1}>
          <Key>{k}</Key>
          {label}
        </button>
      ))}
      <button className="openapp" onClick={() => w.show(w.panelMode === "board" ? "Board" : "Today")}>
        Open Clairday
      </button>
    </div>
  );
}

/** Quick Entry: the panel one keystroke away. It appears at once; nothing slides. */
export function Panel() {
  const w = useClair();
  const field = useRef<HTMLTextAreaElement>(null);
  const { input, panelMode: mode } = w;
  const picking = !!w.sel || !!w.details;
  useEffect(() => {
    if (!picking) field.current?.focus();
    else if (document.activeElement === field.current) field.current?.blur();
  }, [picking, mode]);
  const found = input.startsWith("/") ? w.find(input.slice(1)) : null;
  const doing = w.today.filter((t) => t.doing),
    rest = w.today.filter((t) => !t.doing),
    tonight = rest.filter(w.isTonight),
    todo = rest.filter((t) => !w.isTonight(t));
  const row = (t: (typeof w.tasks)[number]) => <Row key={t.id} t={t} inline={w.details === t.id ? <Details t={t} inline /> : undefined} />;
  const close = () => w.setSheet("");
  const swap = () => {
    w.select("");
    w.setPanelMode(mode === "list" ? "board" : "list");
  };
  return (
    <div className={surface(w, "panel" + (mode === "board" ? " wide" : ""))} style={skyStyle(w)} role="dialog" aria-label="Quick Entry">
      <div className="pinput">
        <button className={"plus" + (input ? " live" : "")} aria-label="Add task" onClick={() => (found ? found[0] && w.openDetails(found[0].id) : (w.add(input, w.from.source, w.from.context), w.setInput("")))}>
          <Glyph name={found ? "search" : "plus"} size={18} width={1.6} />
        </button>
        <textarea
          ref={field}
          rows={Math.min(5, input.split("\n").length)}
          aria-label="New task"
          placeholder="Add a task, or / to search"
          value={input}
          onFocus={() => {
            w.select("");
            w.setDetails("");
          }}
          onChange={(e) => w.setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (found) {
                if (found[0]) w.openDetails(found[0].id);
                return;
              }
              if (!input.trim()) return;
              w.add(input, w.from.source, w.from.context, true);
              w.setInput("");
              if (e.metaKey || e.ctrlKey) close();
            } else if (e.key === "Tab" && !e.shiftKey) {
              e.preventDefault();
              swap();
            } else if (e.key === "ArrowDown" && !input.includes("\n") && w.today[0]) {
              e.preventDefault();
              e.stopPropagation();
              w.select((found || w.today)[0]?.id || "");
            }
          }}
        />
        {!input && (
          <small>
            <Glyph name={STAGE_ICON[w.sky.stage]} size={15} width={1.4} />
            {clock(w.now)}
          </small>
        )}
      </div>
      <Chips text={input} setText={w.setInput} />
      <div className="pbody">
        {found ? (
          found.length ? found.map(row) : <p className="none">No task matches that.</p>
        ) : mode === "board" ? (
          <Board />
        ) : mode === "focus" ? (
          <FocusCard />
        ) : w.today.length ? (
          <>
            <div className="phead">
              <b>Today</b> {w.today.length} left
              <span />
              <button onClick={() => w.setPanelMode("focus")}>
                Focus <Key>F</Key>
              </button>
              <button onClick={() => w.setSheet("Close the day")}>Close the day</button>
            </div>
            {doing.length > 0 && <Heading name="Doing" count={doing.length} accent />}
            {doing.map(row)}
            {doing.length > 0 && todo.length > 0 && <Heading name="To do" count={todo.length} />}
            {todo.map(row)}
            {tonight.length > 0 && <Heading name="Tonight" icon="moon" />}
            {tonight.map(row)}
          </>
        ) : (
          <ClearDay compact />
        )}
      </div>
      <Foot
        keys={
          mode === "focus"
            ? [["esc", "close", close], ["⇥", "list", () => w.setPanelMode("list")]]
            : w.sel
              ? [["↑↓", "move"], ["X", "done", () => w.complete(w.sel)], ["S", "start", () => w.setDoing(w.sel, true)], ["T", "tomorrow", () => w.tomorrow(w.sel)], ["O", "details", () => w.openDetails(w.sel)], ["esc", "back", () => w.select("")]]
              : [["⇥", mode === "board" ? "list" : "board", swap], ["esc", "close", close], ["?", "all keys", () => w.setSheet("Shortcuts")]]
        }
      />
    </div>
  );
}

const mmss = (n: number) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");

function FocusCard() {
  const w = useClair();
  const on = w.s.focus > 0;
  const t = (on && w.target) || w.current;
  if (!t) return <ClearDay compact />;
  const step = t.steps.find((x) => !x.done),
    part = on ? 1 - w.s.focus / w.s.total : 0;
  return (
    <>
      <div className="phead lead">
        <Glyph name={on ? "headphones" : "sunrise"} size={16} />
        <b>{on ? "In focus" : "Up next"}</b>
        {on && "until " + clock(w.now + w.left * 1000)}
        <span />
        <button onClick={() => w.setPanelMode("list")}>
          <Glyph name="list" size={15} /> Show the list
        </button>
      </div>
      <div className="card focuscard">
        <div className="focusrow">
          {on && (
            <div className="dial">
              <svg viewBox="0 0 80 80" aria-hidden>
                <circle cx="40" cy="40" r="37" />
                <circle cx="40" cy="40" r="37" pathLength="1" strokeDasharray={`${part} 1`} />
              </svg>
              <b>{mmss(w.left)}</b>
              <small>of {w.s.length} min</small>
            </div>
          )}
          <div>
            <small>{[t.deadline && dueText(t.deadline, w.day).text, ...t.tags.map((x) => "#" + x)].filter(Boolean).join(" · ") || "Today"}</small>
            <h2>{t.text}</h2>
            {step && (
              <button className="thestep" onClick={() => w.nextStep(t.id)}>
                <Glyph name="steps" size={15} />
                {step.text}
                <span>
                  {t.steps.filter((x) => x.done).length}/{t.steps.length}
                </span>
              </button>
            )}
          </div>
        </div>
        <div className="focusacts">
          {on ? (
            <>
              <span className="pair">
                <button className="soft" onClick={() => w.moreFocus(-5)}>−5</button>
                <button className="soft" onClick={() => w.moreFocus(5)}>+5</button>
              </span>
              <span />
              <button className="soft" onClick={w.stopFocus}>Stop timer</button>
              <button className="cta" onClick={() => w.complete(t.id)}>
                <Glyph name="check" size={13} width={2.4} />
                Complete task
              </button>
            </>
          ) : (
            <>
              {[15, 25, 45].map((n) => (
                <button key={n} className={n === 25 ? "cta" : "soft"} onClick={() => w.startFocus(t.id, n)}>
                  {n} min
                </button>
              ))}
              <button className="soft" onClick={() => w.notNow(t.id)}>Not now</button>
              <span />
              <button className="soft" onClick={() => w.complete(t.id)}>
                <Glyph name="check" size={13} width={2.4} />
                Complete task
              </button>
            </>
          )}
        </div>
      </div>
      {w.s.fast && <small className="fastnote">In this demo a focus session takes 20 seconds.</small>}
    </>
  );
}

/** The first time you sit down on a workday. */
export function Morning() {
  const w = useClair();
  const ahead = Array.from({ length: 6 }, (_, i) => addDays(w.day, i + 1))
    .map((d) => ({
      d,
      tasks: w.later.filter((t) => t.due === d && !t.waiting),
      due: w.active.filter((t) => t.deadline === dayKey(d)),
    }))
    .filter((x) => x.tasks.length || x.due.length)
    .slice(0, 3);
  return (
    <div className={surface(w, "panel morning")} style={skyStyle(w)} role="dialog" aria-label="Good morning">
      <div className="pbody">
        <h2>
          <Glyph name="leaf" size={27} width={1.5} />
          Good morning.
        </h2>
        <p>
          {longDate(w.day)} · {w.today.length} {w.today.length === 1 ? "task" : "tasks"}
        </p>
        {w.today.length > 0 && <h6>Today</h6>}
        {w.today.slice(0, 5).map((t) => (
          <Row key={t.id} t={t} />
        ))}
        {ahead.length > 0 && <h6>Coming up</h6>}
        {ahead.map(({ d, tasks, due }) => (
          <div className="soonline" key={d}>
            <b>{d === w.tom ? "Tomorrow" : new Date(d).toLocaleDateString("en-US", { weekday: "short" })}</b>
            <span>{[...tasks, ...due.filter((t) => !tasks.includes(t))].slice(0, 2).map((t) => t.text).join(" · ")}</span>
            {tasks.length > 2 && <span>+{tasks.length - 2}</span>}
            {due.length > 0 && <Glyph name="flagged" size={11} />}
          </div>
        ))}
      </div>
      <Foot keys={[["↵", "start the day", () => w.show("Today")], ["N", "add a task", () => w.quick()], ["esc", "close", () => w.setSheet("")]]} />
    </div>
  );
}

/** Holding the shortcut: a glance at what's on, gone when you let go. */
export function Peek() {
  const w = useClair();
  const t = w.current,
    step = t?.steps.find((x) => !x.done);
  return (
    <div className={surface(w, "peek")} style={skyStyle(w)}>
      {t ? (
        <>
          <b className="lead">{t.doing ? "Doing" : "Up next"}</b>
          <h2>{t.text}</h2>
          <small>{[t.deadline && dueText(t.deadline, w.day).text, ...t.tags.map((x) => "#" + x)].filter(Boolean).join(" · ")}</small>
          {step && <small>Next step: {step.text} · {t.steps.filter((x) => x.done).length}/{t.steps.length}</small>}
          {w.today.filter((x) => x !== t).slice(0, 3).map((x) => (
            <p key={x.id}>
              <i />
              {x.text}
            </p>
          ))}
        </>
      ) : (
        <h2>Clear day.</h2>
      )}
      <small>{w.today.length} left today · let go to close</small>
    </div>
  );
}
