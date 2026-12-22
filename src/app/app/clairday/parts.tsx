"use client";
import { useRef, useState } from "react";
import { parse, type Task } from "../model";
import { Glyph, type GlyphName } from "./glyph";
import { clockOf, dayName, dueText, tagTint } from "./theme";
import { useClair } from "./world";

export function Check({ done, hot, onClick, label }: { done: boolean; hot?: boolean; onClick: () => void; label: string }) {
  return (
    <button
      className={"check" + (done ? " on" : "") + (hot ? " hot" : "")}
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
        <circle className="ring" cx="10" cy="10" r="9.120" />
        <circle className="disc" cx="10" cy="10" r="10" />
        <path className="tick" d="M5.700 10.300 9 13.600l5.400-7" pathLength="1" />
      </svg>
    </button>
  );
}
export function Tag({ name }: { name: string }) {
  const w = useClair();
  return (
    <button
      className="tag"
      title={"Show everything tagged #" + name}
      style={{ background: `color-mix(in srgb, ${tagTint(name, w.dark)} 18%, transparent)` }}
      onClick={(e) => {
        e.stopPropagation();
        if (w.sheet === "Panel") return;
        w.show("Today");
        w.setTag(name);
      }}
    >
      #{name}
    </button>
  );
}
export const Key = ({ children }: { children: React.ReactNode }) => <kbd>{children}</kbd>;
export function Seg({ items, value, onPick, label }: { items: string[]; value: number; onPick: (i: number) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {items.map((x, i) => (
        <button key={x} aria-pressed={i === value} onClick={() => onPick(i)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function IconButton({ name, label, onClick, size = 15 }: { name: GlyphName; label: string; onClick: () => void; size?: number }) {
  return (
    <button
      className="ib"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Glyph name={name} size={size} />
    </button>
  );
}

/** The quiet line under a title. Cards on the board write tags as plain text. */
export function Meta({ t, showDay = true, card = false }: { t: Task; showDay?: boolean; card?: boolean }) {
  const w = useClair();
  const out: React.ReactNode[] = [];
  if (!t.done) {
    if (showDay && t.due && t.due > w.day) out.push(<span key="d">{dayName(t.due, w.day)}</span>);
    if (t.time) out.push(<span key="t"><Glyph name="bell" size={13} />{clockOf(t.time)}</span>);
    if (t.deadline) {
      const d = dueText(t.deadline, w.day);
      out.push(<span key="due" className={d.urgent ? "urgent" : ""}>{d.text}{t.deadlineTime && " " + clockOf(t.deadlineTime)}</span>);
    }
    if (t.repeat) out.push(<span key="r"><Glyph name="repeat" size={13} />{!card && (t.repeat === "weekdays" ? "Weekdays" : t.repeat === "daily" ? "Daily" : "Weekly")}</span>);
    if (t.waiting) out.push(<span key="w">waiting on {t.waiting}</span>);
    if (t.pin) out.push(<span key="p" title="Pinned"><Glyph name="pin" size={12} /></span>);
    if (t.aside > w.now) out.push(<span key="a"><Glyph name="skip" size={12} />not now</span>);
    if (t.owner) out.push(<span key="o"><Glyph name="sparkle" size={12} />@{t.owner}{t.doing && " is on it"}</span>);
    if (card && t.steps.length > 0) out.push(<span key="s"><Glyph name="steps" size={13} />{t.steps.filter((x) => x.done).length}/{t.steps.length}</span>);
    if (card && t.notes) out.push(<span key="n"><Glyph name="lines" size={13} /></span>);
  } else if (t.minutes > 0) out.push(<span key="m"><Glyph name="timer" size={13} />took {t.minutes} min</span>);
  if (card) t.tags.forEach((x) => out.push(<span key={"#" + x}>#{x}</span>));
  else t.tags.forEach((x) => out.push(<Tag key={"#" + x} name={x} />));
  return out.length ? <div className="meta">{out}</div> : null;
}

export function Row({ t, hero = false, showDay = true, inline }: { t: Task; hero?: boolean; showDay?: boolean; inline?: React.ReactNode }) {
  const w = useClair();
  const finishing = w.lingering.includes(t.id),
    done = !!t.done || finishing;
  const sel = w.sel === t.id || w.marked.includes(t.id),
    focusing = !!w.s.focus && w.s.target === t.id;
  const [over, setOver] = useState(false);
  const inToday = w.isToday(t);
  const tools = !done && (
    <div className="rowtools">
      <IconButton name={t.doing ? "pause" : "play"} size={13} label={t.doing ? "Put back in To do (S)" : "Start (S)"} onClick={() => w.setDoing(t.id, !t.doing)} />
      <IconButton name="expand" size={14} label="Open details (O)" onClick={() => w.openDetails(t.id)} />
      <IconButton name={inToday ? "clock" : "calendar"} size={17} label={inToday ? "Do tomorrow (T)" : "Do today (T)"} onClick={() => w.tomorrow(t.id)} />
      {inToday && <IconButton name="bookmark" size={16} label="Later (L)" onClick={() => w.someday(t.id)} />}
      <IconButton name="x" size={13} label="Delete" onClick={() => w.remove([t.id])} />
    </div>
  );
  const marks = !done && (t.steps.length > 0 || t.notes) && (
    <div className="marks">
      {t.steps.length > 0 && <span>{t.steps.filter((x) => x.done).length}/{t.steps.length}</span>}
      {t.notes && <Glyph name="lines" size={13} />}
    </div>
  );
  const check = <Check done={done} hot={sel} label={"Complete " + t.text} onClick={() => w.complete(t.id)} />;
  const body = (
    <div className="words">
      <button
        className="title"
        aria-expanded={w.details === t.id}
        onClick={(e) => {
          e.stopPropagation();
          if (e.metaKey || e.ctrlKey) {
            const list = w.marked.length ? w.marked : w.sel && w.sel !== t.id ? [w.sel] : [];
            w.mark(list.includes(t.id) ? list.filter((x) => x !== t.id) : [...list, t.id]);
          } else if (w.sel === t.id) w.openDetails(t.id);
          else {
            w.mark([]);
            w.select(t.id);
            if (w.details) w.setDetails(w.sheet === "Panel" ? "" : t.id);
          }
        }}
      >
        <span className={"strike" + (finishing ? " draw" : t.done ? " drawn" : "")}>{t.text}</span>
      </button>
      {!inline && <Meta t={t} showDay={showDay} />}
    </div>
  );
  return (
    <div
      className={`row${hero ? " hero" : ""}${sel ? " sel" : ""}${done ? " isdone" : ""}${t.doing && !hero ? " doing" : ""}${over ? " over" : ""}${w.fresh === t.id ? " fresh" : ""}`}
      data-task={t.id}
      draggable={!inline}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        w.reorder(e.dataTransfer.getData("text/plain"), t.id);
      }}
      onDoubleClick={() => w.details !== t.id && w.openDetails(t.id)}
      onContextMenu={(e) => {
        e.preventDefault();
        w.select(t.id);
        w.setMenu({ x: e.clientX, y: e.clientY, id: t.id });
      }}
    >
      {hero ? (
        <>
          <div className="herotop">
            <span className="lead">
              <Glyph name={focusing ? "timer" : t.doing ? "play" : "sunrise"} size={16} />
              {focusing ? "In focus" : t.doing ? "In progress" : "Up next"}
            </span>
            {marks}
            {tools}
          </div>
          <div className="heromain">
            {check}
            {body}
            <button className="cta" onClick={() => (focusing ? w.stopFocus() : w.startFocus(t.id))}>
              <Glyph name={focusing ? "stop" : "play"} size={13} />
              {focusing ? Math.ceil(w.left / 60) + " min left" : "Focus"}
            </button>
          </div>
          {t.steps.some((x) => !x.done) && (
            <button className="nextstep" onClick={() => w.openDetails(t.id)}>
              <Glyph name="turn" size={13} />
              {t.steps.find((x) => !x.done)?.text}
            </button>
          )}
        </>
      ) : (
        <div className="rowmain">
          {check}
          {body}
          {marks}
          {tools}
        </div>
      )}
      {inline}
    </div>
  );
}

/** What the parser understood, as chips. Tapping a tag takes it back out. */
export function Chips({ text, setText }: { text: string; setText: (x: string) => void }) {
  const w = useClair();
  if (!text.trim() || text.startsWith("/")) return null;
  const p = parse(text.split("\n")[0], w.day, w.s.meeting, w.now, w.s.event, w.s.workEnd);
  const chips: [GlyphName | "", string][] = [];
  if (p.someday) chips.push(["tray", "Someday"]);
  else if (p.due && p.due > w.day) chips.push(["calendar", dayName(p.due, w.day)]);
  if (p.time) chips.push(["bell", clockOf(p.time)]);
  if (p.deadline) chips.push(["flag", dueText(p.deadline, w.day).text + (p.deadlineTime ? " " + clockOf(p.deadlineTime) : "")]);
  if (p.repeat) chips.push(["repeat", p.repeat === "weekdays" ? "Weekdays" : p.repeat === "daily" ? "Daily" : "Weekly"]);
  if (p.waiting) chips.push(["hourglass", "waiting on " + p.waiting]);
  if (p.pin) chips.push(["pin", "Pinned"]);
  if (p.owner) chips.push(["sparkle", "@" + p.owner]);
  if (!chips.length && !p.tags.length) return null;
  return (
    <div className="chips">
      {chips.map(([icon, label]) => (
        <span className="chip" key={label}>
          {icon && <Glyph name={icon} size={12} />}
          {label}
        </span>
      ))}
      {p.tags.map((x) => (
        <button className="chip" key={x} title="Remove tag" onClick={() => setText(text.replace("#" + x, "").trimEnd())}>
          #{x}
        </button>
      ))}
    </div>
  );
}
/** The field at the top of Today and the board. */
export function Composer({ placeholder }: { placeholder: string }) {
  const w = useClair();
  const [text, setText] = useState("");
  const [turns, setTurns] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);
  function submit() {
    if (!text.trim()) return field.current?.focus();
    const missing = w.tag && !new RegExp("#" + w.tag + "\\b", "i").test(text);
    w.add(missing ? text + " #" + w.tag : text, "", "", true);
    setText("");
    setTurns(turns + 1);
  }
  return (
    <div className="composer card">
      <div className="line">
        <button className={"plus" + (text ? " live" : "")} aria-label="Add task" onClick={submit} style={{ rotate: turns * 90 + "deg" }}>
          <Glyph name="plus" size={17} width={1.6} />
        </button>
        <textarea
          ref={field}
          rows={Math.min(6, text.split("\n").length)}
          placeholder={placeholder}
          aria-label="New task"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
      </div>
      <Chips text={text} setText={setText} />
    </div>
  );
}
