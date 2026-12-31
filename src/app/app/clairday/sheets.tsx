"use client";
import Link from "next/link";
import { useState } from "react";
import { APP_STORE_URL, LAUNCHED } from "@/lib/launch";
import { Glyph } from "./glyph";
import { Sky } from "./horizon";
import { Key, Seg } from "./parts";
import { HOUR, skyStyle, surface, useClair, type World } from "./world";

export function download(value: string, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([value]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Frame({ title, note, wide, children }: { title?: string; note?: string; wide?: boolean; children: React.ReactNode }) {
  const w = useClair();
  return (
    <div className={surface(w, "modal" + (wide ? " wide" : ""))} style={skyStyle(w)} role="dialog" aria-label={title || "Commands"}>
      {title && (
        <Sky className="msky">
          <h3>{title}</h3>
          {note && <p className="note">{note}</p>}
        </Sky>
      )}
      {children}
    </div>
  );
}

function CloseDay() {
  const w = useClair();
  const [choice, choose] = useState<Record<string, number>>({});
  return (
    <Frame title="Close the day" note="What’s left moves to tomorrow unless you choose otherwise.">
      <div className="closelist">
        {w.today.map((t) => (
          <div key={t.id}>
            <span>{t.text}</span>
            <Seg label={t.text} items={["Tomorrow", "Later", "Let go"]} value={choice[t.id] || 0} onPick={(i) => choose({ ...choice, [t.id]: i })} />
          </div>
        ))}
        {!w.today.length && <p className="none">Everything’s done. Nothing to move.</p>}
      </div>
      <div className="buttons">
        <button className="soft" onClick={() => w.setSheet("")}>Cancel</button>
        <button className="cta" onClick={() => w.closeDay(choice)}>Close the day</button>
      </div>
    </Frame>
  );
}

type Command = [name: string, group: string, key: string, run: () => void];
function commands(w: World): Command[] {
  const id = w.sel || w.current?.id || "";
  const task: Command[] = id
    ? [
        ["Complete", "Task", "X", () => w.complete(id)],
        ["Today ↔ Tomorrow", "Task", "T", () => w.tomorrow(id)],
        ["Start, or back to To do", "Task", "S", () => w.setDoing(id, !w.tasks.find((t) => t.id === id)?.doing)],
        ["Not now", "Task", "N", () => w.notNow(id)],
        ["Next step", "Task", "⌃⇧S", () => w.nextStep(id)],
        ["Duplicate", "Task", "", () => w.duplicate([id])],
      ]
    : [];
  return [
    ...task,
    ["Focus", "Task", "F", () => (w.s.focus ? w.stopFocus() : id && w.startFocus(id))],
    ["Quick Entry", "Add", "⌃⇧Space", () => w.quick()],
    ["Autofill from the front app", "Add", "⌃⇧A", () => w.quick(true)],
    ["Add by voice", "Add", "", () => w.setSheet("Voice shortcut")],
    ["Today", "View", "⌘1", () => w.show("Today")],
    ["Done", "View", "⌘2", () => w.show("Done")],
    ["Board", "View", "⌘3", () => w.show("Board")],
    ["Overview", "View", "⌘4", () => w.show("Overview")],
    ["Search", "View", "⌘F", () => w.show("Search")],
    ["Just One", "View", "", () => { w.show("Today"); w.setSheet("Just One"); }],
    ["Undo", "Edit", "⌘Z", () => w.undoLast()],
    ["Redo", "Edit", "⌘⇧Z", () => w.undoLast(false)],
    ["Close the day", "Day", "⌘⇧D", () => w.setSheet("Close the day")],
    ["Good morning", "Day", "", () => w.setSheet("Morning")],
    ["Clear out old tasks", "Day", "", () => w.setSheet("Weekly clear-out")],
    ["Import and export", "File", "", () => w.setSheet("Files")],
    ["Settings", "App", "⌘,", () => w.open("Settings")],
    ["Keyboard shortcuts", "Help", "?", () => w.setSheet("Shortcuts")],
    ["Change the time of day", "Demo", "", () => w.setSheet("Demo clock")],
    ["Things to try", "Demo", "", () => w.setSheet("Explore")],
  ];
}
function Palette({ apps }: { apps: string[] }) {
  const w = useClair();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const list: Command[] = [...commands(w), ...apps.map((a): Command => [a, "Open", "", () => w.open(a)])].filter(([name, group]) =>
    (name + " " + group).toLowerCase().includes(q.toLowerCase()),
  );
  const tasks = q ? w.find(q).slice(0, 4).map((t): Command => [t.text, "Task", "", () => { w.open("Clairday"); w.setDetails(t.id); }]) : [];
  const all = [...list, ...tasks];
  const run = (c?: Command) => {
    if (!c) return;
    w.setSheet("");
    c[3]();
  };
  return (
    <Frame>
      <Sky className="palsky">
      <div className="palinput">
        <span>⌘</span>
        <input
          autoFocus
          aria-label="Type a command"
          placeholder="Type a command: tomorrow, board, export…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") run(all[at]);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const next = Math.max(0, Math.min(all.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)));
              setAt(next);
              document.getElementById("cmd" + next)?.scrollIntoView({ block: "nearest" });
            }
          }}
        />
      </div>
      </Sky>
      <div className="pallist">
        {all.map((c, i) => (
          <button key={c[0] + c[1] + i} id={"cmd" + i} className={i === at ? "at" : ""} onPointerMove={() => i !== at && setAt(i)} onClick={() => run(c)}>
            {c[0]} <small>{c[1]}</small>
            {c[2] && <Key>{c[2]}</Key>}
          </button>
        ))}
        {!all.length && <p className="none">No command matches that.</p>}
      </div>
      <div className="palfoot">
        <Key>↑↓</Key> choose <Key>↵</Key> run <Key>esc</Key> close
      </div>
    </Frame>
  );
}

const KEYS: [string, [string, string][]][] = [
  ["From any app", [["⌃⇧Space", "Quick Entry. Hold it to peek at today."], ["⌃⇧A", "Quick Entry, filled in from the app in front"], ["⌃⇧X", "Done with the task you’re on"], ["⌃⇧S", "Tick its next step"], ["⌃⇧B", "Open the board"]]],
  ["On a task", [["↑ ↓", "Move between tasks"], ["X", "Complete"], ["S", "Start, or put it back"], ["T", "Today or tomorrow"], ["L", "Later"], ["F", "Focus"], ["O", "Details"], ["⌫", "Delete"]]],
  ["In Clairday", [["⌘K", "Every command"], ["⇥", "List or board, in the panel"], ["/", "Search, in the panel"], ["⌘Z", "Undo"], ["esc", "Close"]]],
];

function Files({ legacy }: { legacy: string[] }) {
  const w = useClair();
  const [text, setText] = useState("");
  return (
    <Frame title="Import and export" note="Paste a list, from Microsoft To Do or anywhere. Each line becomes a task, dates included.">
      <textarea className="paste" autoFocus aria-label="Paste a list" placeholder={"Call the bank tomorrow 9am\nBook flights friday #travel"} rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="buttons">
        <button className="soft" onClick={() => download(JSON.stringify(w.tasks, null, 2), "clairday-demo.json")}>Export JSON</button>
        <button className="soft" onClick={() => download(w.tasks.map((t) => `- [${t.done ? "x" : " "}] ${t.text}`).join("\n"), "clairday-demo.md")}>Export Markdown</button>
        <button className="cta" disabled={!text.trim()} onClick={() => { w.add(text, "", "", true); w.show("Today"); }}>
          Add {text.split("\n").filter((x) => x.trim()).length || ""} tasks
        </button>
      </div>
      <div className="buttons">
        <button className="soft" onClick={() => { w.change({ backup: w.tasks }); w.say("Backed up"); }}>Back up now</button>
        <button className="soft" disabled={!w.s.backup.length} onClick={() => { w.mutate((_, s) => s.backup); w.say("Backup restored", true); }}>Restore backup</button>
        {legacy.map((k) => (
          <button className="soft" key={k} onClick={() => download(localStorage.getItem(k) || "", `clairday-${k.slice(-2)}.json`)}>
            Export earlier web tasks ({k.slice(-2)})
          </button>
        ))}
      </div>
    </Frame>
  );
}

function ClearOut() {
  const w = useClair();
  const old = w.later.filter((t) => t.someday || t.waiting);
  return (
    <Frame title="Clear out" note="Keep what still matters. Let the rest go; Undo brings it back.">
      <div className="closelist">
        {old.map((t) => (
          <div key={t.id}>
            <span>{t.text}</span>
            <button className="soft" onClick={() => w.patch(t.id, { due: w.day, someday: false, waiting: "" })}>Do today</button>
            <button className="soft" onClick={() => w.remove([t.id])}>Let go</button>
          </div>
        ))}
        {!old.length && <p className="none">Nothing old to clear out.</p>}
      </div>
      <div className="buttons">
        <button className="cta" onClick={() => w.setSheet("")}>Done</button>
      </div>
    </Frame>
  );
}

export function Sheets({ apps, legacy, reset }: { apps: string[]; legacy: string[]; reset: () => void }) {
  const w = useClair();
  const [said, setSaid] = useState("");
  const tries: [string, string, () => void][] = [
    ["Add a task from another app", "Open an email in Snail Mail, then press ⌃⇧A.", () => w.open("Snail Mail")],
    ["Focus in the notch", "The line of light counts down. Here, 25 minutes takes 20 seconds.", () => { w.setSheet(""); if (w.current) w.startFocus(w.current.id); }],
    ["Plan the week with a drag", "Move a card to another day.", () => { w.show("Board"); w.setStatus(false); }],
    ["Skip to the evening", "The sky goes dark, and the day can close.", () => w.jump(w.day + 19.5 * HOUR)],
    ["Finish everything", "Tick off the last task and see what happens.", () => w.show("Today")],
  ];
  switch (w.sheet) {
    case "Close the day":
      return <CloseDay />;
    case "Commands":
      return <Palette apps={apps} />;
    case "Files":
      return <Files legacy={legacy} />;
    case "Weekly clear-out":
      return <ClearOut />;
    case "Shortcuts":
      return (
        <Frame title="Keyboard shortcuts" wide>
          <div className="keys">
            {KEYS.map(([name, list]) => (
              <section key={name}>
                <h6>{name}</h6>
                {list.map(([k, what]) => (
                  <div key={k}>
                    <Key>{k === "⌃⇧Space" && w.s.shortcut === "KeyQ" ? "⌃⇧Q" : k}</Key>
                    {what}
                  </div>
                ))}
              </section>
            ))}
          </div>
        </Frame>
      );
    case "Voice shortcut":
      return (
        <Frame title="Add to Clairday" note="On a Mac you’d say this to Siri. Here, type what you’d say.">
          <input className="paste" autoFocus aria-label="What you’d say" placeholder="Call Anna tomorrow at 4pm" value={said} onChange={(e) => setSaid(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && said.trim()) { w.add(said, "", ""); setSaid(""); w.setSheet(""); } }} />
        </Frame>
      );
    case "Demo clock":
      return (
        <Frame title="Time of day" note="Clairday’s sky follows the clock. Move it and watch.">
          <div className="times">
            {([["Dawn", 6.5], ["Morning", 9.7], ["Afternoon", 14], ["Sunset", 17.5], ["Evening", 20]] as const).map(([name, h]) => (
              <button key={name} className="soft" onClick={() => { w.jump(w.day + h * HOUR); }}>
                {name}
              </button>
            ))}
            <button className="soft" onClick={() => w.jump(w.tom + 8.5 * HOUR)}>Tomorrow morning</button>
          </div>
        </Frame>
      );
    case "Explore":
      return (
        <Frame title="Things to try" note="MaybeOS is pretend, Clairday works. Your changes last as long as this tab.">
          <div className="tries">
            {tries.map(([name, why, go]) => (
              <button key={name} onClick={go}>
                <b>{name}</b>
                {why}
                <Glyph name="right" size={13} width={2.2} />
              </button>
            ))}
          </div>
        </Frame>
      );
    case "About":
      return (
        <Frame title="Clairday" note="The to-do list that’s one keystroke away.">
          <p className="note">This is a demo of the Mac app, running in a pretend desktop called MaybeOS.</p>
          <div className="buttons">
            {LAUNCHED ? <a className="cta" href={APP_STORE_URL}>Get it on the Mac App Store</a> : <Link className="cta" href="/#waitlist">Get notified at launch</Link>}
          </div>
        </Frame>
      );
    case "Reset":
      return (
        <Frame title="Start the demo over?" note="Your changes in this tab are cleared.">
          <div className="buttons">
            <button className="soft" onClick={() => w.setSheet("")}>Cancel</button>
            <button className="cta" onClick={reset}>Start over</button>
          </div>
        </Frame>
      );
    default:
      return null;
  }
}
