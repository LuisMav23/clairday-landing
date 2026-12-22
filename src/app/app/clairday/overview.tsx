"use client";
import { useEffect, useRef } from "react";
import { WeatherMoon, type JiggiconHandle } from "jiggicons-react";
import { addDays, dayKey, startOfDay } from "../../../lib/dates";
import { shades } from "./day-column";
import { Glyph } from "./glyph";
import { clock, longDate } from "./theme";
import { useClair } from "./world";

/** The end of the list: a line draws across, the moon plays, then the look back fades in. */
export function ClearDay({ compact = false }: { compact?: boolean }) {
  const w = useClair();
  const moon = useRef<JiggiconHandle>(null);
  const play = w.clearedNow;
  useEffect(() => {
    if (play) moon.current?.play();
  }, [play]);
  const at = w.done[0]?.done;
  return (
    <div className={"clairday" + (compact ? " compact" : "") + (play ? " play" : "")}>
      <hr />
      <h2>
        <WeatherMoon ref={moon} size={compact ? 26 : 36} animate="none" />
        Clear day.
      </h2>
      <small>
        {compact && `${w.done.length} ${w.done.length === 1 ? "task" : "tasks"} done`}
        {at ? (compact ? " · finished at " : "Finished at ") + clock(at) : compact ? "" : "Nothing left for today."}
      </small>
      {!compact && <Overview />}
    </div>
  );
}

const LEFT = ["Today", "Next 7 days", "Further out", "Waiting"];

export function Overview() {
  const w = useClair();
  const { day } = w;
  const days = Array.from({ length: 14 }, (_, i) => addDays(day, i - 6));
  const monday = addDays(day, -((new Date(day).getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).reduce((n, d) => n + (d <= day ? w.doneOn(d) : 0), 0);
  const focused = w.tasks.filter((t) => !t.done || t.done >= day).reduce((n, t) => n + t.minutes, 0);
  const counts = days.map((d) => (d <= day ? w.doneOn(d) : w.later.filter((t) => !t.waiting && t.due === d).length));
  const most = Math.max(1, ...counts);
  const tallest = [Math.max(...counts.slice(0, 6)), Math.max(...counts.slice(7))];
  const marked = [counts.indexOf(tallest[0]), 7 + counts.slice(7).indexOf(tallest[1])];
  const flags = new Set(w.active.map((t) => t.deadline).filter(Boolean));
  const work = days.slice(0, 7).filter((d) => d >= monday && d < day && ![0, 6].includes(new Date(d).getDay()));
  const tags = [...new Set(w.done.flatMap((t) => t.tags))]
    .map((x) => [x, w.done.filter((t) => t.tags.includes(x)).length] as const)
    .sort((a, b) => b[1] - a[1]);
  const longest = [...w.done].sort((a, b) => b.minutes - a.minutes)[0];
  const waiting = w.later.filter((t) => t.waiting).length;
  const next = w.later.filter((t) => !t.waiting && t.due && t.due <= addDays(day, 7)).length;
  const left = [w.today.length, next, w.later.length - waiting - next, waiting];
  const total = w.today.length + w.done.length;
  const stats: [number, string][] = [
    [w.done.length, "done"],
    ...(focused ? ([[focused, "min focused"]] as [number, string][]) : []),
    [week, "this week"],
    [w.active.length, "open"],
  ];
  return (
    <div className="overview">
      <div className="stats">
        {stats.map(([n, label]) => (
          <div key={label}>
            <strong>{n}</strong>
            {label}
          </div>
        ))}
      </div>
      {w.today.length > 0 && (
        <div className="meter">
          <span>
            {w.done.length} of {total} done
          </span>
          <span>{w.today.length} left</span>
          <i>
            <b style={{ width: (100 * w.done.length) / total + "%" }} />
          </i>
        </div>
      )}
      <section>
        <div className="caps">
          Last 7 days<span>Next 7 days</span>
        </div>
        <div className="timeline">
          {days.map((d, i) => {
            const n = counts[i],
              rest = [0, 6].includes(new Date(d).getDay());
            return (
              <div key={d} className={i === 6 ? "now" : i > 6 ? "next" : ""} title={`${longDate(d)} · ${n} ${i > 6 ? "planned" : "done"}`}>
                <span className="bar">
                  {n > 0 && (i === 6 || marked.includes(i)) && <em>{n}</em>}
                  <i className={n ? "" : rest && i < 6 ? "rest" : "zero"} style={n ? { height: Math.max(9, (n / most) * 64) } : undefined} />
                </span>
                <span>{new Date(d).toLocaleDateString("en-US", { weekday: "narrow" })}</span>
                <span className="under">
                  {i <= 6 ? (
                    <u className={i === 6 ? (w.today.length ? "" : "clear now") : n > 2 ? "clear" : rest && !n ? "rest" : ""} />
                  ) : (
                    flags.has(dayKey(d)) && <Glyph name="flagged" size={11} />
                  )}
                </span>
              </div>
            );
          })}
        </div>
        <div className="legend">
          <span>
            <i className="done" /> done
          </span>
          <span>
            <i className="planned" /> planned
          </span>
          <span>
            <Glyph name="flagged" size={11} /> deadline
          </span>
          {work.length > 0 && (
            <span className="end">
              Cleared {work.filter((d) => w.doneOn(d) > 2).length} of {work.length} {work.length === 1 ? "workday" : "workdays"} this week
            </span>
          )}
        </div>
      </section>
      <section className="split">
        <div>
          <div className="caps">Where it went</div>
          {tags.map(([x, n]) => (
            <div className="went" key={x}>
              #{x}
              <span>
                <i style={{ width: (n / tags[0][1]) * 78 + "%" }} />
                {n}
              </span>
            </div>
          ))}
          {!tags.length && <small>Finish something and it shows here.</small>}
          {longest?.minutes > 0 && (
            <p>
              Longest <b>{longest.text}</b> · {longest.minutes} min
            </p>
          )}
        </div>
        <div>
          <div className="caps">What’s left</div>
          <div className="segments">{left.map((n, i) => n > 0 && <i key={i} className={"s" + i} style={{ flexGrow: n }} />)}</div>
          {left.map((n, i) => (
            <div className="leftrow" key={i}>
              <i className={"s" + i} />
              {LEFT[i]}
              <span>{n}</span>
            </div>
          ))}
        </div>
      </section>
      <Year />
    </div>
  );
}

function Year() {
  const w = useClair();
  const year = new Date(w.day).getFullYear();
  const jan = new Date(year, 0, 1).getTime(),
    lead = (new Date(jan).getDay() + 6) % 7;
  const size = Math.round((new Date(year + 1, 0, 1).getTime() - jan) / 86400000);
  const days = Array.from({ length: size }, (_, i) => addDays(jan, i));
  const level = shades(Object.values(w.s.past));
  const total = days.reduce((n, d) => n + (d <= w.day ? w.doneOn(d) : 0), 0);
  const columns = Math.ceil((size + lead) / 7);
  return (
    <section>
      <div className="caps">
        Tasks completed
        <span className="plaincaps">
          {total} in {year}
        </span>
      </div>
      <div className="year" style={{ gridTemplateColumns: `30px repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: 12 }, (_, m) => {
          const at = Math.floor((Math.round((new Date(year, m, 1).getTime() - jan) / 86400000) + lead) / 7);
          return (
            <em key={m} style={{ gridRow: 1, gridColumn: `${at + 2} / span 4` }}>
              {new Date(year, m, 1).toLocaleDateString("en-US", { month: "short" })}
            </em>
          );
        })}
        {["Mon", "Wed", "Fri", "Sun"].map((x, i) => (
          <em key={x} className="weekday" style={{ gridRow: i * 2 + 2, gridColumn: 1 }}>
            {x}
          </em>
        ))}
        {days.map((d, i) => {
          const n = d <= w.day ? w.doneOn(d) : 0;
          return (
            <i
              key={d}
              title={startOfDay(d) <= w.day ? `${longDate(d)} · ${n} done` : undefined}
              className={`l${level(n)}${d > w.day ? " ahead" : ""}${d === w.day ? " now" : ""}`}
              style={{ gridRow: ((i + lead) % 7) + 2, gridColumn: Math.floor((i + lead) / 7) + 2 }}
            />
          );
        })}
      </div>
    </section>
  );
}
