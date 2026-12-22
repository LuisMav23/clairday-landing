"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { APPS, Eventually, Noted, Shelf, Terminally, Wander } from "./apps";
import { Notch, Pill } from "./clairday/glances";
import { Glyph, Mark } from "./clairday/glyph";
import { Morning, Panel, Peek } from "./clairday/panel";
import { SettingsWindow } from "./clairday/settings";
import { Sheets } from "./clairday/sheets";
import { clock } from "./clairday/theme";
import { ClairdayWindow } from "./clairday/window";
import { CLAIRDAY, useClair, useWorld, WorldContext, type Saved } from "./clairday/world";
import { AppIcon } from "./icons";
import { seed } from "./model";
import "./desktop.css";
import "./clairday/clairday.css";

/** Bump when the shape of a session changes: older tabs then start fresh. */
const KEY = "maybeOS.3";
const fresh = (): Saved => ({ s: seed(), undo: [], redo: [] });

export default function Desktop() {
  const [saved, set] = useState<Saved | null>(null);
  useEffect(() => {
    queueMicrotask(() => {
      const base = fresh();
      try {
        const data = JSON.parse(sessionStorage.getItem(KEY) || "null");
        if (data && Array.isArray(data.tasks) && data.now) base.s = { ...base.s, ...data };
      } catch {
        // Unreadable or blocked storage: start with a new day.
      }
      set(base);
    });
  }, []);
  const s = saved?.s;
  useEffect(() => {
    if (!s) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      // Private windows can refuse; the demo still works until the tab closes.
    }
  }, [s]);
  const update = useCallback((fn: (old: Saved) => Saved) => set((old) => old && fn(old)), []);
  if (!saved) return <div className="maybe" />;
  return <Mac saved={saved} update={update} reset={() => set(fresh())} />;
}

function Mac({ saved, update, reset }: { saved: Saved; update: (fn: (old: Saved) => Saved) => void; reset: () => void }) {
  const w = useWorld(saved, update);
  const { s } = w;
  const [bar, setBar] = useState("");
  const [legacy, setLegacy] = useState<string[]>([]);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        setLegacy(["clairday.v2", "clearday.v2", "clearday.v1"].filter((k) => localStorage.getItem(k) !== null));
      } catch {
        // Storage is blocked, so there's nothing to export.
      }
    });
  }, []);
  const night = s.dark || w.sky.dark;
  const floating = w.sheet && w.sheet !== "Just One";
  const clear = ["Panel", "Morning", "Peek"].includes(w.sheet);
  const stage = s.wall === 2 ? "evening" : w.sky.stage;
  return (
    <WorldContext.Provider value={w}>
      <div
        className={`maybe ${stage}${night ? " night" : ""}`}
        onClick={() => {
          if (w.menu) w.setMenu(null);
          if (bar) setBar("");
        }}
      >
        <Wallpaper hills={s.wall !== 1} />
        <MenuBar bar={bar} setBar={setBar} />
        <Notch />
        {w.windows.map((name, i) => (
          <Frame key={name} name={name} index={i} />
        ))}
        <Pill />
        {w.hint && !w.sheet && !w.toast && (
          <div className="tip">
            <button onClick={() => w.quick()}>
              <span className="withkeys">
                Press <kbd>⌃</kbd>
                <kbd>⇧</kbd>
                <kbd>{s.shortcut === "KeyQ" ? "Q" : "Space"}</kbd> to add a task from anywhere
              </span>
              <span className="withtouch">Tap here to add a task</span>
            </button>
            <button aria-label="Hide this hint" onClick={() => w.setHint(false)}>
              <Glyph name="x" size={11} width={2.2} />
            </button>
          </div>
        )}
        <div className="dock" role="toolbar" aria-label="Dock">
          {APPS.map((name) => (
            <button key={name} aria-label={name} className={w.windows.includes(name) ? "running" : ""} onClick={() => w.open(name)}>
              <AppIcon name={name} />
              <span>{name}</span>
            </button>
          ))}
        </div>
        {floating && (
          <div className={"veil" + (clear ? " clear" : "")} onMouseDown={(e) => e.target === e.currentTarget && w.setSheet("")}>
            {w.sheet === "Panel" ? (
              <Panel />
            ) : w.sheet === "Morning" ? (
              <Morning />
            ) : w.sheet === "Peek" ? (
              <Peek />
            ) : (
              <Sheets
                apps={APPS}
                legacy={legacy}
                reset={() => {
                  reset();
                  w.show("Today");
                }}
              />
            )}
          </div>
        )}
        {w.menu && <TaskMenu />}
        {w.toast && (
          <div className="toast" role="status">
            {w.toast.text}
            {w.toast.undo && (
              <button
                onClick={() => {
                  w.undoLast();
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </WorldContext.Provider>
  );
}

function Wallpaper({ hills }: { hills: boolean }) {
  return (
    <div className="wallpaper" aria-hidden>
      <i />
      {hills && (
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
          <path className="h1" d="M0 612c180-64 330-70 520-22s330 44 520-26 300-60 400-30v366H0Z" />
          <path className="h2" d="M0 716c210-76 420-60 640-4s480 34 800-62v250H0Z" />
          <path className="h3" d="M0 812c260-38 500-20 760 8s460 12 680-36v116H0Z" />
        </svg>
      )}
    </div>
  );
}

type Item = [label: string, key: string, run: () => void] | null;
function Menu({ items }: { items: Item[] }) {
  return (
    <div className="menu" role="menu">
      {items.map((x, i) =>
        x ? (
          <button key={x[0]} role="menuitem" onClick={x[2]}>
            {x[0]}
            <span>{x[1]}</span>
          </button>
        ) : (
          <hr key={i} />
        ),
      )}
    </div>
  );
}

function MenuBar({ bar, setBar }: { bar: string; setBar: (x: string) => void }) {
  const w = useClair();
  const { s } = w;
  const menus: [string, ReactNode, Item[]][] = [
    [
      "MaybeOS",
      <Glyph key="m" name="sparkle" size={15} />,
      [
        ["About this demo", "", () => w.setSheet("About")],
        ["Settings…", "⌘,", () => w.open("Settings")],
        null,
        ["Things to try", "", () => w.setSheet("Explore")],
        ["Change the time of day", "", () => w.setSheet("Demo clock")],
        ["Start the demo over…", "", () => w.setSheet("Reset")],
      ],
    ],
    ["app", <b key="a">{w.front || "Findish"}</b>, [
      ["Hide " + (w.front || "Findish"), "⌘H", () => w.front && w.setHidden([...w.hidden, w.front])],
      ["Quit " + (w.front || "Findish"), "⌘Q", () => w.setWindows(w.windows.filter((x) => x !== w.front))],
    ]],
    ["File", "File", [
      ["New Task", "⌃⇧Space", () => w.quick()],
      ["New Task from This App", "⌃⇧A", () => w.quick(true)],
      null,
      ["Import and Export…", "", () => w.setSheet("Files")],
      ["Close the Day…", "⌘⇧D", () => w.setSheet("Close the day")],
    ]],
    ["Edit", "Edit", [
      ["Undo", "⌘Z", () => w.undoLast()],
      ["Redo", "⌘⇧Z", () => w.undoLast(false)],
      null,
      ["All Commands…", "⌘K", () => w.setSheet("Commands")],
    ]],
    ["View", "View", [
      ["Today", "⌘1", () => w.show("Today")],
      ["Done", "⌘2", () => w.show("Done")],
      ["Board", "⌘3", () => w.show("Board")],
      ["Overview", "⌘4", () => w.show("Overview")],
      ["Search", "⌘F", () => w.show("Search")],
    ]],
    ["Help", "Help", [
      ["Things to Try", "", () => w.setSheet("Explore")],
      ["Keyboard Shortcuts", "?", () => w.setSheet("Shortcuts")],
    ]],
  ];
  const menu = (id: string, label: ReactNode, items: Item[], title?: string) => (
    <div className={"mb-" + id.toLowerCase()} key={id} onPointerEnter={(e) => e.pointerType === "mouse" && bar && setBar(id)}>
      <button
        aria-haspopup="menu"
        aria-expanded={bar === id}
        aria-label={title}
        onClick={(e) => {
          e.stopPropagation();
          setBar(bar === id ? "" : id);
        }}
      >
        {label}
      </button>
      {bar === id && <Menu items={items} />}
    </div>
  );
  return (
    <header>
      {menus.map(([id, label, items]) => menu(id, label, items, id === "MaybeOS" ? "MaybeOS menu" : undefined))}
      <Link href="/" className="back">
        Back to the site
      </Link>
      <span className="gap" />
      <button className="mb-clairday" title="Clairday: add a task" aria-label={`Clairday, ${w.today.length} left`} onClick={() => w.quick()}>
        <Mark size={16} />
        {w.today.length || ""}
      </button>
      {menu("Controls", <Glyph name="controls" size={16} />, [
        [s.dark ? "Use light appearance" : "Use dark appearance", "", () => w.change({ dark: !s.dark })],
        [s.sound ? "Turn sound off" : "Turn sound on", "", () => w.change({ sound: !s.sound })],
        ["Change wallpaper", "", () => w.change({ wall: (s.wall + 1) % 3 })],
      ], "Control Center")}
      <span className="mb-wifi"><Glyph name="wifi" size={16} width={2} /></span>
      <button className="mb-clock" title="Change the time of day" onClick={() => w.setSheet("Demo clock")}>
        <span>{new Date(w.now).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
        {clock(w.now)}
      </button>
    </header>
  );
}

function TaskMenu() {
  const w = useClair();
  const { menu } = w;
  const t = w.tasks.find((x) => x.id === menu?.id);
  if (!menu || !t) return null;
  const items: Item[] = [
    [t.done ? "Mark Not Done" : "Complete", "X", () => w.complete(t.id)],
    ...(t.done
      ? []
      : ([
          [t.doing ? "Back to To Do" : "Start", "S", () => w.setDoing(t.id, !t.doing)],
          ["Focus", "F", () => w.startFocus(t.id)],
        ] as Item[])),
    ["Open Details", "O", () => w.details !== t.id && w.openDetails(t.id)],
    null,
    [w.isToday(t) ? "Do Tomorrow" : "Do Today", "T", () => w.tomorrow(t.id)],
    ["Not Now", "N", () => w.notNow(t.id)],
    ["Move to Later", "L", () => w.someday(t.id)],
    [t.pin ? "Unpin" : "Pin", "!", () => w.patch(t.id, { pin: !t.pin })],
    ["Duplicate", "⌘D", () => w.duplicate([t.id])],
    null,
    ["Delete", "⌫", () => w.remove([t.id])],
  ];
  return (
    <div className="context" style={{ left: Math.min(menu.x, window.innerWidth - 220), top: Math.min(menu.y, window.innerHeight - 320) }}>
      <Menu items={items} />
    </div>
  );
}

function Frame({ name, index }: { name: string; index: number }) {
  const w = useClair();
  const clair = name === CLAIRDAY,
    web = name === "Wander",
    active = w.front === name && !w.hidden.includes(name);
  const [pos, setPos] = useState(() => {
    const { innerWidth: W, innerHeight: H } = window;
    if (clair) return { x: Math.max(8, (W - Math.min(1060, W * 0.97)) / 2), y: 44 };
    if (web) return { x: Math.max(8, W - 700), y: Math.max(60, Math.min(150, H - 600)) };
    return { x: Math.max(8, (W - 700) / 2 + index * 22 - 30), y: Math.min(86 + index * 18, Math.max(44, H - 580)) };
  });
  const [big, setBig] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const focus = () => {
    if (w.front !== name) w.open(name);
  };
  return (
    <div
      hidden={w.hidden.includes(name)}
      className={`frame${clair ? " clair" : ""}${big ? " big" : ""}${active ? " active" : ""}${name === "Terminally" ? " dark" : ""}${name === "Settings" ? " prefs" : ""}`}
      style={{ left: pos.x, top: pos.y, zIndex: index + 2 }}
      onPointerDownCapture={(e) => {
        if (!(e.target as HTMLElement).closest(".lights")) focus();
      }}
      role="group"
      aria-label={name}
    >
      <div
        className="titlebar"
        onDoubleClick={() => setBig(!big)}
        onPointerDown={(e) => {
          if (e.target !== e.currentTarget || big) return;
          start.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          setPos({
            x: Math.max(-400, Math.min(window.innerWidth - 120, e.clientX - start.current.x)),
            y: Math.max(33, Math.min(window.innerHeight - 120, e.clientY - start.current.y)),
          });
        }}
      >
        <div className="lights">
          <button aria-label={"Close " + name} onClick={() => w.setWindows(w.windows.filter((x) => x !== name))}>
            <Glyph name="x" size={8} width={3.6} />
          </button>
          <button aria-label={"Minimize " + name} onClick={() => w.setHidden([...w.hidden, name])}>
            <svg width="8" height="8" viewBox="0 0 24 24" aria-hidden><path d="M3 12h18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
          </button>
          <button aria-label={"Zoom " + name} onClick={() => setBig(!big)}>
            <Glyph name="plus" size={8} width={3.6} />
          </button>
        </div>
        {!clair && <span>{name}</span>}
      </div>
      <main>
        {clair ? (
          <ClairdayWindow />
        ) : web ? (
          <Wander />
        ) : name === "Noted" ? (
          <Noted />
        ) : name === "Eventually" ? (
          <Eventually />
        ) : name === "Terminally" ? (
          <Terminally />
        ) : name === "Settings" ? (
          <SettingsWindow />
        ) : (
          <Shelf app={name as "Findish"} />
        )}
      </main>
    </div>
  );
}
