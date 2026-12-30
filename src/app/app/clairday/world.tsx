"use client";
import { createContext, useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { Send, ToggleLeft, WeatherMoon } from "jiggicons-react";
import { cue } from "../../site/sound";
import { newId } from "../../../lib/tasks";
import { addDays, dayKey, startOfDay } from "../../../lib/dates";
import { finish, parse, type Session, type Task } from "../model";
import { skyAt } from "./theme";

export const HOUR = 3600000;
export type View = "Today" | "Board" | "Overview" | "Done" | "Search";
export type Sheet =
  | ""
  | "Panel"
  | "Morning"
  | "Peek"
  | "Just One"
  | "Close the day"
  | "Commands"
  | "Shortcuts"
  | "Files"
  | "Weekly clear-out"
  | "Voice shortcut"
  | "Demo clock"
  | "Explore"
  | "About"
  | "Reset";
export type Saved = { s: Session; undo: Task[][]; redo: Task[][] };
export type Flash = { kind: "added" | "done" | "clear" | "focus"; text: string; detail?: string };
export const CLAIRDAY = "Clairday";
export const BROWSER = "Wander";

/** Everything the pretend Mac and Clairday share: the session, what's open, and every action. */
export function useWorld({ s, undo, redo }: Saved, set: (fn: (old: Saved) => Saved) => void) {
  const [windows, setWindows] = useState([BROWSER, CLAIRDAY]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [picked, setPicked] = useState<Record<string, string>>({ [BROWSER]: "Peach Studio" });
  const [sheet, setSheet] = useState<Sheet>("");
  const [view, setView] = useState<View>("Today");
  const [status, setStatus] = useState(true);
  const [panelMode, setPanelMode] = useState<"list" | "board" | "focus">("list");
  const [input, setInput] = useState("");
  const [from, setFrom] = useState({ source: "", context: "" });
  const [sel, select] = useState("");
  const [marked, mark] = useState<string[]>([]);
  const [details, setDetails] = useState("");
  const [tag, setTag] = useState("");
  const [showLater, setShowLater] = useState(true);
  const [lingering, setLingering] = useState<string[]>([]);
  const [fresh, setFresh] = useState("");
  const [flash, setFlash] = useState<Flash | null>(null);
  const [toast, setToast] = useState<{ text: string; undo: boolean } | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const [hint, setHint] = useState(true);
  const [clearedNow, setClearedNow] = useState(false);
  const linger = useRef(new Map<string, number>());
  const timers = useRef({ toast: 0, flash: 0, hold: 0, fresh: 0, seconds: 0 });
  const peeking = useRef(false);

  const { tasks, now } = s;
  const day = startOfDay(now);
  const tom = addDays(day, 1);
  const sky = skyAt(now);
  const front = windows.filter((w) => !hidden.includes(w)).at(-1) || "";
  const active = tasks.filter((t) => !t.done);
  const isToday = (t: Task) => !t.someday && !t.waiting && (!t.due || t.due <= day);
  const today = active
    .filter(isToday)
    .sort((a, b) => Number(b.doing) - Number(a.doing) || Number(b.pin) - Number(a.pin));
  const order = (t: Task) => (t.waiting ? 8e15 : t.someday || !t.due ? 9e15 : t.due);
  const later = active.filter((t) => !isToday(t)).sort((a, b) => order(a) - order(b));
  const done = tasks.filter((t) => t.done >= day && t.done < tom).sort((a, b) => b.done - a.done);
  const current = today.find((t) => t.aside <= now) || today[0];
  const target = tasks.find((t) => t.id === s.target && (!t.done || s.over));
  const isTonight = (t: Task) => !t.doing && !!t.time && Number(t.time.slice(0, 2)) >= s.workEnd;
  const left = s.total ? Math.round((s.focus / s.total) * s.length * 60) : 0;

  const change = (p: Partial<Session>) => set((old) => ({ ...old, s: { ...old.s, ...p } }));
  const mutate = (fn: (list: Task[], s: Session) => Task[]) =>
    set((old) => ({
      s: { ...old.s, tasks: fn(old.s.tasks, old.s) },
      undo: [...old.undo.slice(-60), old.s.tasks],
      redo: [],
    }));
  const patch = (id: string, p: Partial<Task>) => mutate((list) => list.map((t) => (t.id === id ? { ...t, ...p } : t)));

  function say(text: string, canUndo = false) {
    setToast({ text, undo: canUndo });
    clearTimeout(timers.current.toast);
    timers.current.toast = window.setTimeout(() => setToast(null), 4000);
  }
  function blink(f: Flash) {
    setFlash(f);
    clearTimeout(timers.current.flash);
    timers.current.flash = window.setTimeout(() => setFlash(null), 1900);
  }
  function undoLast(back = true) {
    const stack = back ? undo : redo;
    if (!stack.length) return say(back ? "Nothing to undo" : "Nothing to redo");
    set((old) => {
      const list = (back ? old.undo : old.redo).at(-1);
      if (!list) return old;
      return {
        s: { ...old.s, tasks: list },
        undo: back ? old.undo.slice(0, -1) : [...old.undo, old.s.tasks],
        redo: back ? [...old.redo, old.s.tasks] : old.redo.slice(0, -1),
      };
    });
    say(back ? "Undone" : "Redone");
  }

  function open(name: string) {
    setWindows((old) => [...old.filter((x) => x !== name), name]);
    setHidden((old) => old.filter((x) => x !== name));
    setSheet("");
  }
  function show(next: View) {
    open(CLAIRDAY);
    setView(next);
    setDetails("");
    mark([]);
    setTag("");
  }
  function pick(app: string, item: string) {
    setPicked((old) => ({ ...old, [app]: item }));
    if (app === BROWSER) change({ history: [...s.history.slice(-24), item] });
  }

  /** Quick Entry. `auto` fills it with what's in front, like ⌃⇧A. */
  function quick(auto = false) {
    const context = auto && front !== CLAIRDAY ? picked[front] || (front === "Noted" ? s.notes.split("\n")[0] : front) : "";
    setInput(context);
    setFrom({ source: context ? front : "", context });
    setDetails("");
    select("");
    setPanelMode("list");
    setSheet("Panel");
    setHint(false);
  }

  function add(raw: string, source = "", context = "", quiet = false) {
    const items = raw
      .split("\n")
      .map((x) => x.replace(/^\s*[-*•]\s+(?:\[[ xX]\]\s*)?/, "").trim())
      .filter(Boolean)
      .map((x) => ({ ...parse(x, day, s.meeting, now, s.event, s.workEnd), source, context }));
    if (!items.length) return;
    mutate((list) => [...items, ...list]);
    setFresh(items[0].id);
    clearTimeout(timers.current.fresh);
    timers.current.fresh = window.setTimeout(() => setFresh(""), 1500);
    if (s.sound) cue(Send.icon, 0.2, true);
    const t = items[0];
    const when = t.someday ? "Someday" : t.due && t.due > day ? new Date(t.due).toLocaleDateString("en-US", { weekday: "long" }) : "Today";
    if (items.length > 1) say(`Added ${items.length} tasks`, true);
    else if (s.notch) blink({ kind: "added", text: "Added", detail: when });
    else if (!quiet) say("Added to " + when, true);
  }

  /** Finishing: the check and strike show first, then the row leaves. Clicking again takes it back. */
  function complete(id: string, wait = 650) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    const pending = linger.current.get(id);
    if (pending) {
      clearTimeout(pending);
      linger.current.delete(id);
      setLingering((old) => old.filter((x) => x !== id));
      return;
    }
    const commit = () =>
      mutate((list, old) =>
        list.flatMap((x) => (x.id === id ? finish(x, old.now) : t.done && x.spawnedFrom === id && !x.done ? [] : [x])),
      );
    if (t.done) return commit();
    const last = today.includes(t) && today.every((x) => x.id === id || linger.current.has(x.id));
    if (s.sound) cue(last ? WeatherMoon.icon : ToggleLeft.icon, last ? 0.5 : 0.3, true);
    blink(last ? { kind: "clear", text: "Clear day." } : { kind: "done", text: t.text });
    setLingering((old) => [...old, id]);
    linger.current.set(
      id,
      window.setTimeout(() => {
        linger.current.delete(id);
        setLingering((old) => old.filter((x) => x !== id));
        commit();
        setClearedNow(last);
        setDetails((old) => (old === id ? "" : old));
        if (s.target === id) change({ focus: 0, target: "", over: false });
      }, wait),
    );
  }
  function setDoing(id: string, doing: boolean) {
    if (doing && today.filter((x) => x.doing && x.id !== id).length >= 3) return say("Three tasks are already in Doing");
    patch(id, { doing, ...(doing ? { someday: false, due: day, waiting: "", aside: 0 } : {}) });
  }
  function moveTo(id: string, column: number) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    if (column === 2) {
      if (!t.done) complete(id, 0);
    } else if (t.done) complete(id);
    else setDoing(id, column === 1);
  }
  const tomorrow = (id: string) => {
    const t = tasks.find((x) => x.id === id);
    if (t) patch(id, { due: isToday(t) ? tom : day, doing: false, someday: false, waiting: "" });
  };
  const someday = (id: string) => patch(id, { someday: true, due: null, doing: false });
  function remove(ids: string[]) {
    mutate((list) => list.filter((x) => !ids.includes(x.id)));
    if (ids.includes(details)) setDetails("");
    mark([]);
    say(ids.length > 1 ? `Deleted ${ids.length} tasks` : "Deleted", true);
  }
  const duplicate = (ids: string[]) =>
    mutate((list) => list.flatMap((t) => (ids.includes(t.id) ? [t, { ...t, id: newId() }] : [t])));
  const notNow = (id: string) => patch(id, { aside: tom });
  function nextStep(id = current?.id) {
    const t = tasks.find((x) => x.id === id),
      step = t?.steps.find((x) => !x.done);
    if (!t || !step) return say("No open steps");
    patch(t.id, { steps: t.steps.map((x) => (x === step ? { ...x, done: true } : x)) });
  }
  function reorder(id: string, before: string) {
    mutate((list) => {
      const moving = list.find((x) => x.id === id);
      if (!moving || id === before) return list;
      const rest = list.filter((x) => x.id !== id);
      rest.splice(
        rest.findIndex((x) => x.id === before),
        0,
        moving,
      );
      return rest;
    });
  }

  // Focus. The demo's clock can run a whole session in 20 seconds; the dial still reads in minutes.
  function startFocus(id: string, length = 25) {
    const total = s.fast ? 20 : length * 60;
    change({ target: id, length, total, focus: total, over: false });
    blink({ kind: "focus", text: "Focus", detail: "until " + new Date(now + length * 60000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) });
  }
  const stopFocus = () => change({ focus: 0, target: "", over: false });
  function moreFocus(min: number) {
    if (s.over) {
      const total = s.fast ? 5 : 300;
      return change({ over: false, length: 5, total, focus: total });
    }
    const length = s.length + min,
      each = s.total / s.length;
    if (length >= 5 && s.focus + min * each > 0) change({ length, total: s.total + min * each, focus: s.focus + min * each });
  }

  function openDetails(id: string) {
    setDetails(details === id ? "" : id);
    select(id);
    if (sheet !== "Panel") open(CLAIRDAY);
  }

  /** Moves the demo's clock. A new morning carries everything over and greets you. */
  function jump(n: number) {
    if (n >= tom)
      mutate((list) => list.map((t) => (t.done ? t : { ...t, doing: false, due: t.due || (t.someday ? null : day), aside: 0 })));
    const due = active.find((t) => {
      if (!t.time || t.someday) return false;
      const [h, m] = t.time.split(":").map(Number);
      const at = (t.due || day) + (h + m / 60) * HOUR;
      return at > now && at <= n;
    });
    change({ now: n, focus: 0, target: "", over: false });
    if (due) say("Reminder: " + due.text);
    setClearedNow(false);
    setSheet(n >= tom || n === day + 8 * HOUR ? "Morning" : "");
  }
  function closeDay(choice: Record<string, number>) {
    mutate((list) =>
      list.flatMap((t) => {
        if (t.done || !isToday(t)) return [t];
        if (choice[t.id] === 2) return [];
        return [{ ...t, doing: false, due: choice[t.id] === 1 ? null : tom, someday: choice[t.id] === 1 }];
      }),
    );
    show("Today");
    setClearedNow(true);
    if (s.sound) cue(WeatherMoon.icon, 0.5, true);
    say("Day closed", true);
  }

  const tick = useEffectEvent(() => {
    if (++timers.current.seconds % 60 === 0) change({ now: now + 60000 });
    if (!s.focus) return;
    if (s.focus > 1) return change({ focus: s.focus - 1 });
    set((old) => ({
      ...old,
      s: {
        ...old.s,
        focus: 0,
        over: true,
        tasks: old.s.tasks.map((t) => (t.id === s.target ? { ...t, minutes: t.minutes + s.length } : t)),
      },
    }));
    if (!s.notch && !s.pill) say(`${s.length} min on ${target?.text ?? "your task"}`);
  });
  useEffect(() => {
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const match = (t: Task) => !tag || t.tags.includes(tag);
  const find = (q: string) =>
    tasks.filter((t) =>
      [t.text, t.notes, ...t.tags.map((x) => "#" + x), ...t.steps.map((x) => x.text)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    );

  const down = useEffectEvent((e: KeyboardEvent) => {
    const k = e.code,
      mod = e.metaKey || e.ctrlKey,
      el = e.target as HTMLElement;
    const typing = !!el.closest?.("input:not([type=checkbox]),textarea,select");
    if (e.key === "Escape") {
      if (menu) setMenu(null);
      else if (sheet === "Panel" && details) setDetails("");
      else if (sheet === "Panel" && sel) select("");
      else if (sheet) setSheet("");
      else if (details) setDetails("");
      else if (marked.length) mark([]);
      else if (typing) el.blur();
      else if (front === CLAIRDAY && view !== "Today") setView("Today");
      return;
    }
    if (e.ctrlKey && e.shiftKey) {
      if (k === s.shortcut) {
        e.preventDefault();
        if (e.repeat || timers.current.hold) return;
        peeking.current = false;
        timers.current.hold = window.setTimeout(() => {
          peeking.current = true;
          setSheet("Peek");
        }, 300);
        return;
      }
      const action = (
        {
          KeyA: () => quick(true),
          KeyX: () => current && complete(target?.id || current.id, 280),
          KeyS: () => nextStep(),
          KeyB: () => show("Board"),
        } as Record<string, () => void>
      )[k];
      if (action) {
        e.preventDefault();
        action();
      }
      return;
    }
    if (mod && k === "KeyK") {
      e.preventDefault();
      setSheet("Commands");
      return;
    }
    if (mod && (k === "Comma" || (k === "KeyD" && e.shiftKey))) {
      e.preventDefault();
      if (k === "KeyD") return setSheet("Close the day");
      setSheet("");
      return open("Settings");
    }
    if (typing) return;
    if (mod && k === "KeyZ") {
      e.preventDefault();
      return undoLast(!e.shiftKey);
    }
    if (e.key === "?") return setSheet("Shortcuts");
    const inPanel = sheet === "Panel";
    if (sheet === "Morning" && e.key === "Enter") {
      e.preventDefault();
      return show("Today");
    }
    if (sheet === "Morning" && k === "KeyN") {
      e.preventDefault();
      return quick();
    }
    if (!inPanel && (sheet || front !== CLAIRDAY)) return;
    const views: Record<string, View> = { Digit1: "Today", Digit2: "Done", Digit3: "Board", Digit4: "Overview", KeyF: "Search" };
    if (mod && views[k]) {
      e.preventDefault();
      return show(views[k]);
    }
    if (mod || e.altKey) return;
    const order = inPanel ? today : view === "Today" ? [...today, ...done.slice(0, 3), ...(showLater ? later : [])].filter(match) : active;
    const at = order.findIndex((t) => t.id === sel);
    if (["ArrowDown", "ArrowUp", "KeyJ", "KeyK"].includes(k)) {
      e.preventDefault();
      const next = order[Math.max(0, Math.min(order.length - 1, at + (k === "ArrowDown" || k === "KeyJ" ? 1 : -1)))];
      if (next) {
        select(next.id);
        requestAnimationFrame(() => document.querySelector(`[data-task="${next.id}"]`)?.scrollIntoView({ block: "nearest" }));
      }
      return;
    }
    const t = order[at];
    if (k === "KeyF") {
      const id = t?.id || current?.id;
      if (inPanel) setPanelMode("focus");
      else if (s.focus) stopFocus();
      else if (id) startFocus(id);
      return;
    }
    if (inPanel && k === "Tab") {
      e.preventDefault();
      return setPanelMode(panelMode === "list" ? "board" : "list");
    }
    if (k === "KeyB") return setStatus(!status);
    if (!t) return;
    const act: Record<string, () => void> = {
      KeyX: () => complete(t.id, 280),
      KeyS: () => setDoing(t.id, !t.doing),
      KeyT: () => tomorrow(t.id),
      KeyL: () => someday(t.id),
      KeyN: () => notNow(t.id),
      KeyO: () => openDetails(t.id),
      KeyC: () => openDetails(t.id),
      Backspace: () => remove([t.id]),
      Digit1: () => e.shiftKey && patch(t.id, { pin: !t.pin }),
    };
    if (act[k]) {
      e.preventDefault();
      act[k]();
    }
  });
  const up = useEffectEvent((e: KeyboardEvent | null) => {
    if (e && e.code !== s.shortcut) return;
    if (!timers.current.hold) return;
    clearTimeout(timers.current.hold);
    timers.current.hold = 0;
    if (peeking.current || !e || sheet === "Panel") setSheet("");
    else quick();
  });
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => down(e);
    const onUp = (e: KeyboardEvent) => up(e);
    const onBlur = () => up(null);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  /** Finished on a day: what's in the log plus the made-up history before today. */
  const doneOn = (d: number) =>
    (s.past[dayKey(d)] || 0) + tasks.filter((t) => t.done && startOfDay(t.done) === d).length;

  return {
    s, change, tasks, now, day, tom, sky, dark: s.sky ? sky.dark : s.dark, front,
    active, today, later, done, current, target, isToday, isTonight, left,
    windows, setWindows, hidden, setHidden, picked, pick, open,
    sheet, setSheet, view, show, status, setStatus, panelMode, setPanelMode,
    input, setInput, from, sel, select, marked, mark, details, setDetails, openDetails,
    tag, setTag, match, find, showLater, setShowLater, lingering, fresh, flash, toast, setToast, say,
    menu, setMenu, hint, setHint, clearedNow, setClearedNow,
    mutate, patch, undoLast, quick, add, complete, setDoing, moveTo, tomorrow, someday, remove, duplicate, notNow,
    nextStep, reorder, startFocus, stopFocus, moreFocus, jump, closeDay, doneOn,
  };
}
export type World = ReturnType<typeof useWorld>;
export const WorldContext = createContext<World | null>(null);
export function useClair() {
  const w = useContext(WorldContext);
  if (!w) throw new Error("useClair needs the desktop around it");
  return w;
}
/** The colours of the sky behind a Clairday surface. */
export function skyStyle(w: World): React.CSSProperties {
  const { sky } = w;
  const glow = { "--glow": sky.glow } as React.CSSProperties;
  if (!w.s.sky) return glow;
  return { ...glow, "--page": sky.page, "--tile": sky.tile, "--sun": sky.sun, "--tint": sky.tint, "--fill": sky.fill, "--hero": sky.hero } as React.CSSProperties;
}
/** Class names every Clairday surface carries. */
export const surface = (w: World, more = "") => `cl${w.dark ? " dk" : ""}${w.s.sky ? " lit" : ""}${w.dark && w.s.sky ? " plum" : ""} ${more}`;
