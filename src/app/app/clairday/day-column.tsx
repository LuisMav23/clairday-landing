"use client";
import { addDays, dayKey } from "../../../lib/dates";
import { clock, span } from "./theme";
import { HOUR, useClair } from "./world";

/** Beside Today when there's room: the hours left, what's coming, then your months. */
export function DayColumn() {
  const w = useClair();
  const { s, now, day } = w;
  const minute = Math.round((now - day) / 60000),
    hour = Math.floor(minute / 60),
    end = s.workEnd;
  const last = Math.min(24, hour + 10, Math.max(hour >= end ? hour + 3 : end, hour + 3));
  const hours = Array.from({ length: Math.max(0, last - hour) }, (_, i) => hour + i);
  const y = (m: number) => ((m - hour * 60) / 60) * 28;
  const meeting = s.event && s.meeting + 1 > hour + (minute % 60) / 60 && s.meeting < last;
  const timed = w.today.filter((t) => t.time && hours.includes(Number(t.time.slice(0, 2))));
  const start = day + s.meeting * HOUR;
  const [head, sub] =
    meeting && start <= now
      ? [`In ${s.event}`, `until ${clock(start + HOUR)}`]
      : meeting
        ? [`Free until ${clock(start)}`, `then ${s.event}`]
        : hour >= end
          ? ["Workday’s done", `it ended at ${clock(day + end * HOUR)}`]
          : minute < 540
            ? [`Workday starts ${clock(day + 9 * HOUR)}`, `ends ${clock(day + end * HOUR)}`]
            : [`${span(end * 60 - minute)} left`, `in your workday · ends ${clock(day + end * HOUR)}`];
  const soon = [
    ["Tomorrow", w.later.filter((t) => !t.waiting && t.due === w.tom).length],
    ["This week", w.later.filter((t) => !t.waiting && t.due && t.due > w.tom && t.due < addDays(day, 7)).length],
    ["Waiting", w.later.filter((t) => t.waiting).length],
    ["Someday", w.later.filter((t) => t.someday && !t.waiting).length],
  ].filter(([, n]) => n) as [string, number][];
  return (
    <aside className="daycol">
      <h3>Your day</h3>
      <div className="card hourscard">
        {(meeting || timed.length > 0) && (
          <div className="hours" style={{ height: hours.length * 28 }}>
            {hours.map((h) => (
              <span key={h} style={{ top: (h - hour) * 28 - 7 }}>
                <em>
                  {h % 12 || 12} {h < 12 || h === 24 ? "AM" : "PM"}
                </em>
                <i />
              </span>
            ))}
            {meeting && (
              <b style={{ top: Math.max(0, y(s.meeting * 60)) + 1, height: Math.max(18, y(s.meeting * 60 + 60) - Math.max(0, y(s.meeting * 60)) - 2) }}>{s.event}</b>
            )}
            {timed.map((t) => {
              const [h, m] = t.time.split(":").map(Number);
              return (
                <button key={t.id} style={{ top: y(h * 60 + m) - 8 }} onClick={() => w.select(t.id)}>
                  <i />
                  {t.text}
                </button>
              );
            })}
            <u style={{ top: y(minute) }} />
          </div>
        )}
        <p>
          <strong>{head}</strong>
          {sub}
        </p>
      </div>
      {soon.length > 0 && (
        <>
          <h3>Coming up</h3>
          <div className="card soon">
            {soon.map(([name, n]) => (
              <button
                key={name}
                onClick={() => {
                  w.setShowLater(true);
                  requestAnimationFrame(() => document.getElementById("clairday-later")?.scrollIntoView({ block: "start", behavior: "smooth" }));
                }}
              >
                {name}
                <span>{n}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <Months />
    </aside>
  );
}

/** How busy a day was against your own busy days, in four steps (never below 1, 2 and 3 tasks). */
export function shades(counts: number[]) {
  const busy = counts.filter(Boolean).sort((a, b) => a - b);
  const q = (p: number, floor: number) => Math.max(floor, busy[Math.floor((busy.length - 1) * p)] || 0);
  const [a, b, c] = [q(0.25, 1), q(0.5, 2), q(0.75, 3)];
  return (n: number) => (!n ? 0 : n <= a ? 1 : n <= b ? 2 : n <= c ? 3 : 4);
}

function Months() {
  const w = useClair();
  const first = Object.keys(w.s.past).sort()[0];
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(w.day);
    return new Date(d.getFullYear(), d.getMonth() - i, 1);
  }).filter((m) => !first || dayKey(new Date(m.getFullYear(), m.getMonth() + 1, 0).getTime()) >= first);
  const level = shades(Object.values(w.s.past));
  return (
    <div className="card months">
      {months.map((m, index) => {
        const size = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
        const days = Array.from({ length: size }, (_, i) => new Date(m.getFullYear(), m.getMonth(), i + 1).getTime());
        const total = days.reduce((n, d) => n + w.doneOn(d), 0);
        return (
          <section key={+m}>
            <div className="monthhead">
              <b>{m.toLocaleDateString("en-US", { month: "long" })}</b>
              {total > 0 && <span>{total} done</span>}
            </div>
            <div className="cells">
              {index === 0 && ["S", "M", "T", "W", "T", "F", "S"].map((x, i) => <em key={i}>{x}</em>)}
              {days.map((d, i) => {
                const n = w.doneOn(d),
                  rest = [0, 6].includes(new Date(d).getDay());
                return (
                  <button
                    key={d}
                    tabIndex={-1}
                    style={i ? undefined : { gridColumnStart: m.getDay() + 1 }}
                    title={new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) + (n ? ` · ${n} done` : "")}
                    className={`l${level(n)}${d > w.day ? " ahead" : !n && rest ? " rest" : ""}${d === w.day ? " now" : ""}`}
                    onClick={() => n && w.show("Done")}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
