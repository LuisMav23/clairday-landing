"use client";
import { useState } from "react";
import { addDays, dayKey, startOfDay } from "../../../lib/dates";
import type { Task } from "../model";
import { Board } from "./board";
import { Details } from "./details";
import { Glyph, type GlyphName } from "./glyph";
import { JustOne } from "./just-one";
import { Sky } from "./horizon";
import { Overview } from "./overview";
import { Composer, Row } from "./parts";
import { DayColumn } from "./day-column";
import { clock, dayName, longDate, tagTint } from "./theme";
import { skyStyle, surface, useClair, type View, type World } from "./world";

const TABS: [View, GlyphName, string][] = [
  ["Today", "sun", "⌘1"],
  ["Board", "board", "⌘3"],
  ["Overview", "bars", "⌘4"],
  ["Done", "done", "⌘2"],
];

/** Clairday's main window, under the traffic lights: tabs on the sky, one sun on the horizon, a page below. */
export function ClairdayWindow() {
  const w = useClair();
  const open = w.tasks.find((t) => t.id === w.details);
  const side = !!open && w.sheet !== "Panel";
  const [scrolled, setScrolled] = useState(false);
  return (
    <div className={surface(w, "win" + (side ? " withdetails" : "") + (scrolled ? " scrolled" : ""))} style={skyStyle(w)}>
      <div className="topbar">
        <nav className="tabs" aria-label="Screens">
          {TABS.map(([name, icon, key]) => (
            <button key={name} title={`${name} (${key})`} aria-current={w.view === name ? "page" : undefined} onClick={() => {
              if (w.view === name) return;
              setScrolled(false);
              w.show(name);
            }}>
              <Glyph name={icon} size={14} width={1.9} />
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <button className="find" title="Search (⌘F)" aria-label="Search" aria-pressed={w.view === "Search"} onClick={() => w.show(w.view === "Search" ? "Today" : "Search")}>
          <Glyph name="search" size={15} width={2} />
        </button>
      </div>
      <div className="page" key={w.view} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 40)}>
        <Sky className={"winsky" + (w.view === "Search" ? " low" : w.view === "Today" && isClear(w) ? " open" : "")} clear={isClear(w)} />
        {w.view === "Today" && <Today />}
        {w.view === "Board" && (
          <div className="sheet boardpage">
            <Header title={w.status ? "Today" : "Days ahead"} />
            <Composer placeholder="Add a task. “fri” or “tomorrow 4pm” sets the day." />
            <Board />
          </div>
        )}
        {w.view === "Overview" && (
          <div className="sheet">
            <Header title={isClear(w) ? "Clear day." : "Today so far"} />
            <Overview />
          </div>
        )}
        {w.view === "Done" && <DoneLog />}
        {w.view === "Search" && <Search />}
      </div>
      {side && open && <Details key={open.id} t={open} />}
      {w.marked.length > 1 && <BulkBar />}
      {w.sheet === "Just One" && <JustOne />}
    </div>
  );
}

/** Everything on Today is done, and nothing is filtered: the sky opens and says so. */
const isClear = (w: World) => !w.tag && !w.today.length && (w.done.length > 0 || w.clearedNow);

export function Header({ title }: { title: string }) {
  const w = useClair();
  const days = Array.from({ length: 7 }, (_, i) => addDays(w.day, i - 6));
  const free = w.s.meeting > new Date(w.now).getHours();
  const clear = title === "Clear day.";
  return (
    <div className={"header" + (clear ? " clear" : "") + (clear && w.clearedNow ? " play" : "")}>
      <div>
        <small className="dateline">
          {longDate(w.day)}
          {w.s.weather && (
            <>
              <i>·</i>
              <Glyph name={w.sky.dark ? "moon" : "cloudsun"} size={16} width={1.4} />
              14°C
            </>
          )}
        </small>
        <h2>{title}</h2>
        <small className="tally">
          {clear && <span>{w.done[0] ? "Finished at " + clock(w.done[0].done) : "Nothing left for today."}</span>}
          {w.today.length > 0 && <span>{w.today.length} left</span>}
          {w.today.length > 0 && w.done.length > 0 && <i>·</i>}
          {!clear && w.done.length > 0 && <span>{w.done.length} done</span>}
          {title === "Today" && free && w.today.length > 0 && (
            <>
              <i>·</i>
              <span>
                {w.s.event} at {((w.s.meeting + 11) % 12) + 1}:00
              </span>
            </>
          )}
        </small>
      </div>
      <div className="week" title="The last 7 days">
        {days.map((d) => {
          const now = d === w.day,
            n = w.doneOn(d),
            rest = [0, 6].includes(new Date(d).getDay());
          const state = now ? (w.today.length === 0 && n > 0 ? "clear now" : rest ? "rest" : "") : n > 2 ? "clear" : rest && !n ? "rest" : "";
          return (
            <span key={d} className={now ? "this" : ""}>
              <i className={state} />
              {new Date(d).toLocaleDateString("en-US", { weekday: "narrow" })}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function Heading({ name, count, icon, accent }: { name: string; count?: number; icon?: GlyphName; accent?: boolean }) {
  return (
    <div className={"heading" + (accent ? " accent" : "") + (icon ? " quiet" : "")}>
      {icon && <Glyph name={icon} size={14} />}
      <b>{name}</b>
      {count !== undefined && <span>{count}</span>}
      <i />
    </div>
  );
}

function TagRow({ list, ink }: { list: Task[]; ink?: boolean }) {
  const w = useClair();
  const names = [...new Set(list.flatMap((t) => t.tags))];
  if (w.tag && !names.includes(w.tag)) names.push(w.tag);
  return (
    <div className={"tagrow" + (ink ? " ink" : "")}>
      {["", ...names].map((x) => (
        <button key={x} aria-pressed={w.tag === x} onClick={() => w.setTag(x)}>
          {x && !ink && <i style={{ background: tagTint(x, w.dark) }} />}
          {x ? "#" + x : "All"}
        </button>
      ))}
    </div>
  );
}

function laterGroups(list: Task[], day: number) {
  const out = new Map<string, { icon: GlyphName; tasks: Task[] }>();
  for (const t of list) {
    const name = t.waiting ? "Waiting" : t.someday || !t.due ? "Someday" : dayName(t.due, day);
    const icon: GlyphName = t.waiting ? "hourglass" : t.someday || !t.due ? "tray" : "calendar";
    if (!out.has(name)) out.set(name, { icon, tasks: [] });
    out.get(name)!.tasks.push(t);
  }
  return [...out];
}

function Today() {
  const w = useClair();
  const [allDone, setAllDone] = useState(false);
  const clear = isClear(w);
  const today = w.today.filter(w.match),
    done = w.done.filter(w.match),
    later = w.later.filter(w.match);
  const lead = (w.s.focus && today.find((t) => t.id === w.s.target)) || (!w.tag && today[0]) || null;
  const doing = today.filter((t) => t.doing),
    rest = today.filter((t) => !t.doing);
  const tonight = rest.filter(w.isTonight),
    todo = rest.filter((t) => !w.isTonight(t));
  const row = (t: Task) => <Row key={t.id} t={t} hero={t === lead} />;
  const shown = allDone ? done : done.slice(0, 3);
  return (
    <div className="sheet">
      <Header title={clear ? "Clear day." : "Today"} />
      <Composer placeholder={w.tag ? `Add to #${w.tag}` : "What’s on your mind?"} />
      <div className="columns">
      <div className="list">
        <div className="filters">
          <TagRow list={[...w.active, ...w.done]} />
          {today.length > 0 && (
            <button className="one card" onClick={() => w.setSheet("Just One")}>
              <Glyph name="sparkles" size={15} />
              Just One
            </button>
          )}
        </div>
        {today.length > 0 ? (
          <div className="card rows">
            {(doing.length > 1 || (doing.length === 1 && doing[0] !== lead)) && <Heading name="Doing" count={doing.length} accent />}
            {doing.map(row)}
            {doing.length > 0 && todo.length > 0 && <Heading name="To do" count={todo.length} />}
            {todo.map((t, i) => [
              !doing.length && i === 1 && todo[0] === lead && todo.length > 3 ? <Heading key="todo" name="To do" count={todo.length - 1} /> : null,
              row(t),
            ])}
            {tonight.length > 0 && <Heading name="Tonight" icon="moon" />}
            {tonight.map(row)}
            {done.length > 0 && <Heading name="Done today" count={done.length} icon="done" />}
            {shown.map(row)}
            {done.length > 3 && (
              <button className="more" onClick={() => setAllDone(!allDone)}>
                {allDone ? "Show fewer" : `${done.length - 3} more done today`}
              </button>
            )}
          </div>
        ) : w.tag ? (
          <p className="none">Nothing on Today with #{w.tag}.</p>
        ) : w.done.length || w.clearedNow ? (
          <Overview />
        ) : (
          <p className="none">Nothing on Today.</p>
        )}
        {w.sky.dark && today.length > 0 && !w.tag && (
          <div className="closeline">
            Done for the day?
            <button className="plain" onClick={() => w.setSheet("Close the day")}>
              Close the day <kbd>⌘⇧D</kbd>
            </button>
          </div>
        )}
        {later.length > 0 && (
          <section className="later" id="clairday-later">
            <button className="fold" aria-expanded={w.showLater} onClick={() => w.setShowLater(!w.showLater)}>
              <b>Later</b> {later.length}
              <Glyph name="right" size={13} width={2.4} />
            </button>
            {w.showLater && (
              <div className="card groups">
                {laterGroups(later, w.day).map(([name, g]) => (
                  <div className="group" key={name}>
                    <span>
                      <Glyph name={g.icon} size={15} />
                      {name}
                    </span>
                    <div>
                      {g.tasks.map((t) => (
                        <Row key={t.id} t={t} showDay={false} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      {!w.details && !clear && <DayColumn />}
      </div>
    </div>
  );
}

function DoneLog() {
  const w = useClair();
  const log = w.tasks.filter((t) => t.done).sort((a, b) => b.done - a.done);
  const groups = new Map<number, Task[]>();
  log.filter(w.match).forEach((t) => {
    const d = startOfDay(t.done);
    groups.set(d, [...(groups.get(d) || []), t]);
  });
  async function copy() {
    const monday = addDays(w.day, -((new Date(w.day).getDay() + 6) % 7));
    try {
      await navigator.clipboard.writeText(log.filter((t) => t.done >= monday).map((t) => "- " + t.text).join("\n"));
      w.say("Copied this week");
    } catch {
      w.say("Couldn’t reach the clipboard");
    }
  }
  return (
    <div className="sheet">
      <div className="header">
        <div>
          <small>Everything you finished</small>
          <h2>Done</h2>
        </div>
        <button className="copyweek card" onClick={copy}>
          <Glyph name="copy" size={15} />
          Copy this week
        </button>
      </div>
      <div className="filters">
        <TagRow list={log} ink />
      </div>
      {[...groups].map(([d, list]) => (
        <div className="log" key={d} data-day={dayKey(d)}>
          <small>{d === w.day ? "Today" : d === addDays(w.day, -1) ? "Yesterday" : longDate(d)}</small>
          {list.map((t) => (
            <Row key={t.id} t={t} />
          ))}
        </div>
      ))}
      {!groups.size && <p className="none">What you finish lands here.</p>}
    </div>
  );
}

function Search() {
  const w = useClair();
  const [q, setQ] = useState("");
  const found = q.trim() ? w.find(q) : [];
  return (
    <div className="sheet">
      <div className="composer card searchfield">
        <div className="line">
          <span className="plus">
            <Glyph name="search" size={16} />
          </span>
          <input autoFocus aria-label="Search" placeholder="Search tasks, notes, steps and #tags" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {found.length > 0 && <div className="card rows">{found.map((t) => <Row key={t.id} t={t} />)}</div>}
      {q.trim() && !found.length && <p className="none">Nothing matches “{q.trim()}”.</p>}
    </div>
  );
}

function BulkBar() {
  const w = useClair();
  const ids = w.marked;
  const each = (fn: (id: string) => void) => () => {
    ids.forEach(fn);
    w.mark([]);
  };
  const acts: [GlyphName, string, () => void][] = [
    ["done", "Complete", each((id) => w.complete(id))],
    ["clock", "Tomorrow", each((id) => w.patch(id, { due: w.tom, doing: false, someday: false }))],
    ["bookmark", "Later", each(w.someday)],
    ["copy", "Duplicate", () => { w.duplicate(ids); w.mark([]); }],
    ["trash", "Delete", () => w.remove(ids)],
  ];
  return (
    <div className="bulk">
      <b>{ids.length} selected</b>
      <i />
      {acts.map(([icon, label, run]) => (
        <button key={label} onClick={run}>
          <Glyph name={icon} size={14} />
          <span>{label}</span>
        </button>
      ))}
      <i />
      <button aria-label="Clear selection" onClick={() => w.mark([])}>
        <Glyph name="x" size={13} />
      </button>
    </div>
  );
}
