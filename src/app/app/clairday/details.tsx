"use client";
import { useState } from "react";
import { dayKey } from "../../../lib/dates";
import { parse, type Task } from "../model";
import { Glyph, type GlyphName } from "./glyph";
import { Check, IconButton, Seg } from "./parts";
import { clockOf, dayName, dueText } from "./theme";
import { useClair } from "./world";

const blurOnEnter = (e: React.KeyboardEvent<HTMLElement>) => {
  if (e.key === "Enter") {
    e.preventDefault();
    e.currentTarget.blur();
  }
};

function Prop({ icon, name, children }: { icon: GlyphName; name: string; children: React.ReactNode }) {
  return (
    <div className="prop">
      <span>
        <Glyph name={icon} size={15} />
        {name}
      </span>
      <div>{children}</div>
    </div>
  );
}
/** A value that opens the browser's own date or time picker. */
function Picker({ type, value, label, text, onPick }: { type: "date" | "time"; value: string; label: string; text: string; onPick: (v: string) => void }) {
  return (
    <label className="picker">
      {text}
      <input
        type={type}
        aria-label={label}
        value={value}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            // Some browsers only open it from the field itself.
          }
        }}
        onChange={(e) => onPick(e.target.value)}
      />
    </label>
  );
}

const EXTRA: [string, GlyphName][] = [
  ["Remind", "bell"],
  ["Deadline", "flag"],
  ["Repeat", "repeat"],
  ["Waiting on", "hourglass"],
  ["Assigned to", "sparkle"],
];

export function Details({ t, inline = false }: { t: Task; inline?: boolean }) {
  const w = useClair();
  const [adding, setAdding] = useState(false);
  const [extra, setExtra] = useState<string[]>([]);
  const [noting, setNoting] = useState(false);
  const save = (p: Partial<Task>) => w.patch(t.id, p);
  const list = w.active,
    at = list.findIndex((x) => x.id === t.id);
  const doneSteps = t.steps.filter((x) => x.done).length;
  const has: Record<string, boolean> = { Remind: !!t.time, Deadline: !!t.deadline, Repeat: !!t.repeat, "Waiting on": !!t.waiting, "Assigned to": !!t.owner };
  const on = (name: string) => has[name] || extra.includes(name);
  const body = (
    <>
      {!inline && (
        <textarea className="dtitle" aria-label="Title" rows={1} defaultValue={t.text} key={t.text} onKeyDown={blurOnEnter}
          onBlur={(e) => e.target.value.trim() && e.target.value !== t.text && save({ text: e.target.value.trim() })} />
      )}
      <div className="props">
        <Prop icon="calendar" name="When">
          <Picker type="date" label="When" value={t.someday ? "" : dayKey(t.due || w.day)}
            text={t.someday ? "Someday" : !t.due || t.due <= w.day ? "Today" : dayName(t.due, w.day)}
            onPick={(v) => save(v ? { due: new Date(v + "T00:00").getTime(), someday: false, waiting: "" } : { due: null, someday: true })} />
        </Prop>
        {on("Remind") && (
          <Prop icon="bell" name="Remind">
            <Picker type="time" label="Remind" value={t.time} text={t.time ? clockOf(t.time) : "Pick a time"} onPick={(time) => save({ time })} />
          </Prop>
        )}
        {on("Deadline") && (
          <Prop icon="flag" name="Deadline">
            <Picker type="date" label="Deadline" value={t.deadline} text={t.deadline ? dueText(t.deadline, w.day).text : "Pick a day"} onPick={(deadline) => save({ deadline })} />
          </Prop>
        )}
        {on("Repeat") && (
          <Prop icon="repeat" name="Repeat">
            <select aria-label="Repeat" value={t.repeat || ""} onChange={(e) => save({ repeat: (e.target.value || null) as Task["repeat"] })}>
              <option value="">Never</option>
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekly">Weekly</option>
            </select>
          </Prop>
        )}
        {(["Waiting on", "Assigned to"] as const).map(
          (name) =>
            on(name) && (
              <Prop key={name} icon={name === "Waiting on" ? "hourglass" : "sparkle"} name={name}>
                <input aria-label={name} placeholder="Someone" defaultValue={name === "Waiting on" ? t.waiting : t.owner} onKeyDown={blurOnEnter}
                  onBlur={(e) => save(name === "Waiting on" ? { waiting: e.target.value } : { owner: e.target.value.replace("@", "") })} />
              </Prop>
            ),
        )}
        <Prop icon="hash" name="Tags">
          {t.tags.map((x) => (
            <button className="chip" key={x} title="Remove tag" onClick={() => save({ tags: t.tags.filter((y) => y !== x) })}>
              #{x}
            </button>
          ))}
          <input className="addtag" aria-label="Add a tag" placeholder="+" onKeyDown={(e) => {
            if (e.key !== "Enter" || !e.currentTarget.value.trim()) return;
            save({ tags: [...new Set([...t.tags, ...e.currentTarget.value.split(/[# ,]+/).filter(Boolean)])] });
            e.currentTarget.value = "";
          }} />
        </Prop>
        <Prop icon="status" name="Status">
          <Seg label="Status" items={["To do", "Doing", "Done"]} value={t.done ? 2 : t.doing ? 1 : 0} onPick={(i) => w.moveTo(t.id, i)} />
        </Prop>
        <button className="addprop" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Glyph name="plus" size={14} />
          Add a property
        </button>
        {adding && (
          <div className="extra">
            {EXTRA.filter(([name]) => !on(name)).map(([name, icon]) => (
              <button key={name} className="chip" onClick={() => { setExtra([...extra, name]); setAdding(false); }}>
                <Glyph name={icon} size={12} />
                {name}
              </button>
            ))}
            <button className="chip" onClick={() => save({ pin: !t.pin })}>
              <Glyph name="pin" size={12} />
              {t.pin ? "Unpin" : "Pin"}
            </button>
          </div>
        )}
      </div>
      <h5>
        Steps
        {t.steps.length > 0 && (
          <>
            <span>{doneSteps}/{t.steps.length}</span>
            <i><b style={{ width: (100 * doneSteps) / t.steps.length + "%" }} /></i>
          </>
        )}
      </h5>
      {t.steps.map((step, i) => (
        <div className={"step" + (step.done ? " on" : "")} key={i + step.text}>
          <button role="checkbox" aria-checked={step.done} aria-label={step.text}
            onClick={() => save({ steps: t.steps.map((x) => (x === step ? { ...x, done: !x.done } : x)) })}>
            {step.done && <Glyph name="check" size={11} width={3} />}
          </button>
          <input aria-label="Step" defaultValue={step.text} onKeyDown={blurOnEnter}
            onBlur={(e) => e.target.value !== step.text && save({ steps: e.target.value.trim() ? t.steps.map((x) => (x === step ? { ...x, text: e.target.value } : x)) : t.steps.filter((x) => x !== step) })} />
          <IconButton name="out" size={13} label="Make it a task" onClick={() => w.mutate((all) => [parse(step.text, w.day), ...all.map((x) => (x.id === t.id ? { ...x, steps: x.steps.filter((y) => y.text !== step.text) } : x))])} />
          <IconButton name="x" size={12} label="Remove step" onClick={() => save({ steps: t.steps.filter((x) => x !== step) })} />
        </div>
      ))}
      <div className="step add">
        <Glyph name="plus" size={13} />
        <input aria-label="Add a step" placeholder={t.steps.length ? "Add another step" : "Add a step"} onKeyDown={(e) => {
          if (e.key !== "Enter" || !e.currentTarget.value.trim()) return;
          save({ steps: [...t.steps, { text: e.currentTarget.value.trim(), done: false }] });
          e.currentTarget.value = "";
        }} />
      </div>
      {t.note || noting ? (
        <div className="leftoff">
          <span><Glyph name="bookmark" size={14} />Where you left off</span>
          <input autoFocus={noting} aria-label="Where you left off" placeholder="One line for next time" defaultValue={t.note} onKeyDown={blurOnEnter}
            onBlur={(e) => { save({ note: e.target.value }); setNoting(false); }} />
        </div>
      ) : (
        <button className="leavenote" onClick={() => setNoting(true)}>
          <Glyph name="note" size={15} />
          Leave a note
        </button>
      )}
      <h5>Description</h5>
      <textarea className="desc" aria-label="Description" placeholder="Notes and links" rows={4} defaultValue={t.notes} key={"n" + t.notes}
        onBlur={(e) => e.target.value !== t.notes && save({ notes: e.target.value })} />
      {t.source && (
        <button className="leavenote" onClick={() => { w.pick(t.source, t.context); w.open(t.source); }}>
          <Glyph name="out" size={14} />
          From {t.source}
        </button>
      )}
    </>
  );
  if (inline) return <div className="details inplace" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>{body}</div>;
  return (
    <div className="details side" role="complementary" aria-label="Details">
      <div className="dhead">
        <Check done={!!t.done || w.lingering.includes(t.id)} hot label={"Complete " + t.text} onClick={() => w.complete(t.id)} />
        {t.done ? "Done" : t.doing ? "Doing" : t.waiting ? "Waiting" : t.someday ? "Someday" : !t.due || t.due <= w.day ? "Today" : dayName(t.due, w.day)}
        <span />
        <IconButton name="up" size={15} label="Previous task" onClick={() => at > 0 && w.setDetails(list[at - 1].id)} />
        <IconButton name="down" size={15} label="Next task" onClick={() => at < list.length - 1 && w.setDetails(list[at + 1].id)} />
        <IconButton name="x" size={14} label="Close" onClick={() => w.setDetails("")} />
      </div>
      <div className="dbody">{body}</div>
    </div>
  );
}
