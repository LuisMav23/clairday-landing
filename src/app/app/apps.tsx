"use client";
import { useState } from "react";
import { Glyph } from "./clairday/glyph";
import { HOUR, useClair } from "./clairday/world";

const PAGES = ["Peach Studio", "Launch brief", "Moodboard"];
const MAIL: Record<string, string> = {
  "Mara — March invoice": "Hi! Could you send the March invoice with the hours broken down by week? No rush, but Friday would be lovely.",
  "Mia — Artwork approval": "The peach is finally round. Can you approve the final artwork before the presentation?",
  "Jules — Friday launch": "We go live Friday at 3. I’m bringing cake. Please bring the launch deck.",
  "MaybeOS — You have 42 tabs open": "This is a gentle reminder from your computer. We both know you won’t read them.",
};
export const APPS = ["Clairday", "Wander", "Snail Mail", "Findish", "Noted", "Eventually", "Remind Me Maybe", "Terminally", "Settings"];

export function Wander() {
  const w = useClair();
  const { s } = w;
  const page = w.picked.Wander || PAGES[0];
  const saved = s.stars.includes(page);
  return (
    <div className="web">
      <div className="toolbar">
        <button className="tb" aria-label="Back" onClick={() => w.pick("Wander", s.history.at(-2) || PAGES[0])}>
          <Glyph name="left" size={15} width={2} />
        </button>
        <label className="address">
          <Glyph name="lock" size={11} />
          <input
            aria-label="Address"
            placeholder="peach.studio"
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              const q = e.currentTarget.value.toLowerCase();
              w.pick("Wander", PAGES.find((x) => x.toLowerCase().includes(q)) || "Nothing here");
              e.currentTarget.value = "";
            }}
          />
        </label>
        <button className={"tb" + (saved ? " on" : "")} aria-label={saved ? "Remove bookmark" : "Bookmark"} onClick={() => w.change({ stars: saved ? s.stars.filter((x) => x !== page) : [...s.stars, page] })}>
          <Glyph name="star" size={15} />
        </button>
      </div>
      <nav className="webtabs">
        {PAGES.map((x) => (
          <button key={x} aria-pressed={x === page} onClick={() => w.pick("Wander", x)}>
            {x}
            {s.stars.includes(x) && <Glyph name="star" size={10} />}
          </button>
        ))}
      </nav>
      <article className="peach">
        <svg viewBox="0 0 200 200" aria-hidden>
          <path d="M104 52c34-22 78 4 74 52-3 42-40 76-76 82-40-4-80-36-82-80-2-46 46-76 84-54Z" fill="#f08a5d" />
          <path d="M104 52c-22 34-24 90-2 134 36-6 73-40 76-82 4-48-40-74-74-52Z" fill="#f6a878" />
          <path d="M104 54c4-18 16-30 40-34 2 20-14 34-40 34Z" fill="#6f8f4e" />
        </svg>
        <small>Peach Studio, vol. 1</small>
        <h1>{page === PAGES[0] ? "Fresh off the tree." : page}</h1>
        <p>
          {page === PAGES[1]
            ? "Friday, 3 PM. Review the deck with Mia and share the final artwork."
            : page === PAGES[2]
              ? "Apricot, sunbleached linen and poolside blue."
              : page === PAGES[0]
                ? "A small design studio with big feelings."
                : "The page you wanted has wandered off."}
        </p>
        <button onClick={() => w.quick(true)}>Save to Clairday</button>
      </article>
    </div>
  );
}

/** Mail, files and reminders share one shape: a list on the left, the item on the right. */
export function Shelf({ app }: { app: "Snail Mail" | "Findish" | "Remind Me Maybe" }) {
  const w = useClair();
  const { s } = w;
  const mail = app === "Snail Mail",
    files = app === "Findish";
  const items = mail ? s.mail : files ? s.files : s.reminders;
  const value = w.picked[app] || "";
  const draft = s.drafts[app] || "";
  const setDraft = (x: string) => w.change({ drafts: { ...s.drafts, [app]: x } });
  const update = (list: string[], more = {}) => w.change({ ...(mail ? { mail: list } : files ? { files: list } : { reminders: list }), drafts: { ...s.drafts, [app]: "" }, ...more });
  const [who, what] = value.split(" — ");
  function remove() {
    update(items.filter((x) => x !== value), files ? { trash: [...s.trash, value] } : {});
    w.pick(app, "");
  }
  function create() {
    if (!draft.trim()) return;
    update([mail ? `You — ${draft}` : draft, ...items]);
  }
  return (
    <div className="shelf">
      <div className="appside">
        <small>{mail ? "Inbox" : files ? "Desktop" : "Maybe"}</small>
        {items.map((x, i) => {
          const [a, b] = x.split(" — ");
          return (
            <button key={x + i} aria-pressed={x === value} onClick={() => w.pick(app, x)}>
              {!mail && <Glyph name={files ? "lines" : "status"} size={14} />}
              <span>
                {mail ? <b>{a}</b> : a}
                {b && <em>{b}</em>}
              </span>
            </button>
          );
        })}
        {!items.length && <p>Nothing here.</p>}
        {files && s.trash.length > 0 && (
          <button onClick={() => update([...items, ...s.trash], { trash: [] })}>
            <Glyph name="trash" size={14} />
            <span>Put back {s.trash.length}</span>
          </button>
        )}
      </div>
      <div className="pane">
        {value ? (
          <>
            <h2>{what || who}</h2>
            <p>
              {mail ? MAIL[value] || "Sent. It should arrive at a snail’s pace." : files ? "Peach Studio, summer collection. Last opened a while ago." : "You’ll get to it. Maybe. Clairday would remember it for you."}
            </p>
            <div className="acts">
              <button className="main" onClick={() => w.quick(true)}>Share to Clairday</button>
              <button onClick={remove}>{files ? "Move to Trash" : mail ? "Archive" : "Forget it"}</button>
            </div>
          </>
        ) : (
          <p className="pickone">{mail ? "Pick an email" : files ? "Pick a file" : "Pick a reminder"}</p>
        )}
        <div className="compose">
          <input
            aria-label={mail ? "Write a message" : "Name"}
            placeholder={mail ? (value ? `Reply to ${who}` : "Write a message") : files ? "New file name" : "Remind me to…"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
          />
          <button disabled={!draft.trim()} onClick={create}>{mail ? "Send" : "Add"}</button>
          {files && value && (
            <button
              disabled={!draft.trim()}
              onClick={() => {
                update(items.map((x) => (x === value ? draft : x)));
                w.pick(app, draft);
              }}
            >
              Rename
            </button>
          )}
          {app === "Remind Me Maybe" && items.length > 0 && <button onClick={() => w.add(items.join("\n"), app, "Reminders")}>Move all to Clairday</button>}
        </div>
      </div>
    </div>
  );
}

export function Noted() {
  const w = useClair();
  return (
    <div className="noted">
      <textarea aria-label="Note" value={w.s.notes} onChange={(e) => w.change({ notes: e.target.value })} />
      <div className="acts">
        <button className="main" onClick={() => w.add(w.s.notes, "Noted", "Notes")}>Add each line as a task</button>
      </div>
    </div>
  );
}

export function Eventually() {
  const w = useClair();
  const { s, day } = w;
  const h = new Date(w.now).getHours() + new Date(w.now).getMinutes() / 60;
  return (
    <div className="cal">
      <div className="appside">
        <big>{new Date(day).getDate()}</big>
        <b>{new Date(day).toLocaleDateString("en-US", { weekday: "long" })}</b>
        <label>
          Event
          <input value={s.event} onChange={(e) => w.change({ event: e.target.value })} />
        </label>
        <label>
          Starts
          <select value={s.meeting} onChange={(e) => w.change({ meeting: +e.target.value })}>
            {Array.from({ length: 11 }, (_, i) => i + 8).map((x) => (
              <option key={x} value={x}>
                {((x + 11) % 12) + 1}:00 {x < 12 ? "AM" : "PM"}
              </option>
            ))}
          </select>
        </label>
        <button className="main" onClick={() => w.jump(day + s.meeting * HOUR)}>Skip to it</button>
        <p>It shows in Clairday, beside today’s list.</p>
      </div>
      <div className="hoursgrid">
        {Array.from({ length: 12 }, (_, i) => i + 8).map((x) => (
          <div key={x}>
            <em>
              {((x + 11) % 12) + 1} {x < 12 ? "AM" : "PM"}
            </em>
          </div>
        ))}
        {s.event && (
          <b className="event" style={{ top: (s.meeting - 8) * 44 + 1 }}>
            {s.event}
          </b>
        )}
        {w.today.filter((t) => t.time && +t.time.slice(0, 2) >= 8 && +t.time.slice(0, 2) < 20).map((t) => (
          <b key={t.id} className="event task" style={{ top: (+t.time.slice(0, 2) - 8 + +t.time.slice(3) / 60) * 44 + 1 }}>
            {t.text}
          </b>
        ))}
        {h >= 8 && h < 20 && <i style={{ top: (h - 8) * 44 }} />}
      </div>
    </div>
  );
}

export function Terminally() {
  const w = useClair();
  const [log, setLog] = useState(["MaybeShell 0.9. Type help if you must."]);
  function run(cmd: string) {
    const out = cmd.startsWith("clairday add ")
      ? (w.add(cmd.slice(13), "Terminally", cmd), "Added.")
      : cmd === "clairday today" || cmd === "today"
        ? w.today.map((t) => "○ " + t.text).join("\n") || "Clear day."
        : cmd === "ls"
          ? w.s.files.join("\n")
          : cmd === "date"
            ? new Date(w.now).toString()
            : cmd === "clear"
              ? ""
              : cmd === "help"
                ? "clairday add <task>   add a task\nclairday today        what’s left\nls, date, clear"
                : `maybesh: ${cmd.split(" ")[0]}: maybe not`;
    setLog(cmd === "clear" ? [] : [...log, "❯ " + cmd, out]);
  }
  return (
    <div className="term" onClick={(e) => e.currentTarget.querySelector("input")?.focus()}>
      <pre>{log.join("\n")}</pre>
      <label>
        ❯
        <input
          aria-label="Command"
          autoComplete="off"
          spellCheck={false}
          placeholder="clairday add Buy peaches tomorrow"
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !e.currentTarget.value.trim()) return;
            run(e.currentTarget.value.trim());
            e.currentTarget.value = "";
          }}
        />
      </label>
    </div>
  );
}
