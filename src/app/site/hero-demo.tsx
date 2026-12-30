"use client";

import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Headphones, Send, ToggleLeft, WeatherMoon } from "jiggicons-react";
import { startOfDay } from "@/lib/dates";
import { Glyph } from "../app/clairday/glyph";
import { AppSky, ChipLine, Facts, Tick, read, sunRise } from "./bits";
import { NONE, heldKeys, useHeld } from "./hero-keys";
import { FULL, cue, siteSound } from "./sound";

/**
 * The hero: a live Quick Entry panel over the dawn sky.
 * ⌃⇧Space (or a click on the keys) opens it, like the Mac app. Typing uses the real parser,
 * so "tomorrow 4pm", "every friday", "someday" and #tags turn into chips as you type.
 *
 * On load, after the headline is in, the keys press themselves (here and in the headline's
 * "Press ⌃⇧Space") and Quick Entry pops up, so the page shows what the shortcut does.
 * Motion follows the app's rules: opening by keyboard is instant (the hotkey stays a reflex),
 * a click gets a short scale-in; new rows slide in, finished rows linger then fold away, and
 * "Clear day." is the one moment with its own motion and sound: the sky opens and the sun comes up.
 */

type Item = { id: number; text: string; meta: string[]; today: boolean; done: boolean; leaving: boolean };

const START: Item[] = [
  { id: 1, text: "Ship v2", meta: ["due Fri", "pin:", "#work"], today: true, done: false, leaving: false },
  { id: 2, text: "Reply to Mara about the March invoice", meta: ["#acme"], today: true, done: false, leaving: false },
  { id: 3, text: "Stand-up notes", meta: ["repeat:Weekdays"], today: true, done: false, leaving: false },
];
const TRIES = ["Call Anna tomorrow 4pm #home", "Pay rent every friday", "Learn Rust someday"];
const LINGER_MS = 650; // the check stays visible before the row folds away (as in the app)
const FOLD_MS = 220;
/** The intro on load: when each key goes down, when the panel opens, when the keys come up. */
const INTRO = { ctrl: 1100, shift: 1280, space: 1460, open: 1560, up: 1800 };

export function HeroDemo() {
  // Closed at first: the intro opens it (at once with Reduce Motion).
  const [open, setOpen] = useState<false | "key" | "click">(false);
  // The parser generates task IDs. Keep it in event handlers so the sample can be prerendered.
  const [draft, setText] = useState(TRIES[0]);
  const [parsed, setParsed] = useState<Omit<ReturnType<typeof read>, "due" | "someday"> | null>({
    text: "Call Anna", chips: ["calendar:Tomorrow", "bell:4:00 PM", "#home"],
    facts: ["Tomorrow", "bell:4:00 PM", "#home"], today: false,
  });
  const setDraft = (text: string) => {
    setText(text);
    const now = Date.now();
    setParsed(text.trim() && !text.startsWith("/") ? read(text, startOfDay(now), now) : null);
  };
  const [example, setExample] = useState(0);
  const [items, setItems] = useState<Item[]>(START);
  const [freshId, setFreshId] = useState<number | null>(null);
  const [cleared, setCleared] = useState(false); // the day was just cleared here, not on load
  const held = useHeld();
  const [flash, setFlash] = useState(false);
  const soundOn = useSyncExternalStore(siteSound.subscribe, siteSound.getSnapshot, siteSound.getServerSnapshot);
  const input = useRef<HTMLInputElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const [doneCount, setDoneCount] = useState(0);
  const deskVisible = useRef(false);
  const nextId = useRef(10);

  const searching = draft.startsWith("/");
  const found = searching ? items.filter((t) => t.text.toLowerCase().includes(draft.slice(1).trim().toLowerCase())) : items;
  // Today first; of what was put off to another day, only the latest, so the panel keeps its size.
  const listed = searching ? found.slice(0, 4) : [...items.filter((t) => t.today).slice(0, 4), ...items.filter((t) => !t.today).slice(0, 1)];
  const allDone = items.length === 0;
  const clear = allDone && !searching;
  const left = items.filter((t) => t.today && !t.done).length;

  const toggle = useCallback((how: "key" | "click") => {
    setOpen((o) => {
      if (!o) requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
      return o ? false : how;
    });
  }, []);

  // The shortcut only drives the demo while it's on screen, so it never types into a hidden field.
  useEffect(() => {
    const el = desk.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (deskVisible.current = e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The intro: ⌃, ⇧, Space go down one after another, Quick Entry pops up, the keys come up.
  // It only plays with motion welcome (html.anim); if someone opens the panel first, it leaves it be.
  useEffect(() => {
    if (!document.documentElement.classList.contains("anim")) {
      const t = setTimeout(() => setOpen((o) => o || "key"));
      return () => clearTimeout(t);
    }
    const at = (ms: number, fn: () => void) => setTimeout(fn, ms);
    const timers = [
      at(INTRO.ctrl, () => heldKeys.set({ ctrl: true, shift: false, space: false })),
      at(INTRO.shift, () => heldKeys.set({ ctrl: true, shift: true, space: false })),
      at(INTRO.space, () => heldKeys.set({ ctrl: true, shift: true, space: true })),
      at(INTRO.open, () => setOpen((o) => o || "click")),
      at(INTRO.up, () => heldKeys.set(NONE)),
    ];
    return () => {
      timers.forEach(clearTimeout);
      heldKeys.set(NONE);
    };
  }, []);

  // ⌃⇧Space, as on the Mac. The keys light up while held.
  useEffect(() => {
    const set = (e: KeyboardEvent, down: boolean) => {
      if (e.key === "Control") heldKeys.set((h) => ({ ...h, ctrl: down }));
      else if (e.key === "Shift") heldKeys.set((h) => ({ ...h, shift: down }));
      else if (e.code === "Space") heldKeys.set((h) => ({ ...h, space: down && e.ctrlKey && e.shiftKey }));
    };
    const onDown = (e: KeyboardEvent) => {
      set(e, true);
      if (e.code === "Space" && e.ctrlKey && e.shiftKey && !e.repeat && deskVisible.current) {
        e.preventDefault();
        toggle("key");
      }
    };
    const onUp = (e: KeyboardEvent) => set(e, false);
    const onBlur = () => heldKeys.set(NONE);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [toggle]);

  // The signature moment: motion and sound together, only when the last task was just ticked.
  useEffect(() => {
    if (!cleared) return;
    cue(WeatherMoon.icon, FULL);
  }, [cleared]);

  const clickKeys = () => {
    setFlash(true);
    setTimeout(() => setFlash(false), 140);
    toggle("click");
  };

  const add = () => {
    if (!parsed) return;
    const id = nextId.current++;
    setItems((list) => [{ id, text: parsed.text, meta: parsed.facts, today: parsed.today, done: false, leaving: false }, ...list]);
    setFreshId(id);
    setCleared(false);
    setDraft("");
    cue(Send.icon);
  };

  const complete = (id: number) => {
    setDoneCount((n) => n + 1);
    setItems((list) => list.map((t) => (t.id === id ? { ...t, done: true } : t)));
    cue(ToggleLeft.icon);
    setTimeout(() => setItems((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t))), LINGER_MS);
    setTimeout(() => {
      setItems((list) => {
        const rest = list.filter((t) => t.id !== id);
        if (rest.length === 0 && list.length > 0) setCleared(true);
        return rest;
      });
    }, LINGER_MS + FOLD_MS);
  };

  const pressed = (k: boolean) => (k || flash ? " is-down" : "");

  return (
    <div className="demo">
      <div ref={desk} className={`desk${open ? " is-open" : ""}`}>
        {open && (
          <div className={`panel${clear ? " is-clear" : ""}${open === "click" ? " panel-pop" : ""}`} role="dialog" aria-label="Quick Entry">
            <AppSky
              className={`panel-sky${draft && !clear ? " is-typing" : ""}${cleared && clear ? " clear-play" : ""}`}
              rise={clear ? 1 : sunRise(doneCount, left)}
            >
            <form
              className="panel-field"
              onSubmit={(e) => {
                e.preventDefault();
                add();
              }}
            >
              <span className="plus" aria-hidden="true"><Glyph name={searching ? "search" : "plus"} size={18} width={1.6} /></span>
              <input
                ref={input}
                value={draft}
                onFocus={(e) => { if (TRIES.includes(draft)) e.target.select(); }}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                }}
                placeholder="Add a task, or / to search"
                aria-label="New task"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
              />
              <span className="panel-clock" aria-hidden="true">
                {draft ? <>Add <kbd>↵</kbd></> : "8:58 AM"}
              </span>
            </form>
            {clear && (
              <div className="panel-clear" role="status">
                <b className="clear-line">Clear day.</b>
                <span>{doneCount} {doneCount === 1 ? "task" : "tasks"} done · finished at 8:58 AM</span>
              </div>
            )}
            </AppSky>
            {parsed && <ChipLine chips={parsed.chips} />}

            {!allDone && !searching && (
              <div className="panel-head"><b>Today</b> {left} left</div>
            )}
            {!clear && <ul className="panel-list">
              {
                listed.map((t, i) => (
                  <Fragment key={t.id}>
                  {!searching && !t.today && listed[i - 1]?.today !== false && <li className="panel-sub">Coming up</li>}
                  <li
                    className={[t.done && "is-done", t.leaving && "is-leaving", t.id === freshId && "row-in"].filter(Boolean).join(" ")}
                  >
                    <div className="row-inner">
                      <Tick done={t.done} label={`Complete ${t.text}`} onClick={() => complete(t.id)} />
                      <span className="row">
                        <span className="title">{t.text}</span>
                        <Facts facts={t.meta} />
                      </span>
                    </div>
                  </li>
                  </Fragment>
                ))
              }
            </ul>}
          </div>
        )}
        <div className="demo-tools">
          <button
            type="button"
            className="keys"
            onClick={clickKeys}
            aria-label={open ? "Close Quick Entry (Control Shift Space)" : "Open Quick Entry (Control Shift Space)"}
            aria-expanded={!!open}
          >
            {!open && <span>Open Quick Entry</span>}
            <span className={`key${pressed(held.ctrl)}`}>⌃</span>
            <span className={`key${pressed(held.shift)}`}>⇧</span>
            <span className={`key key-space${pressed(held.space)}`}>Space</span>
          </button>
          {open && (
            <button className="try" type="button" onClick={() => {
              const next = (example + 1) % TRIES.length;
              setExample(next);
              setDraft(TRIES[next]);
              input.current?.focus({ preventScroll: true });
            }}>Try another example</button>
          )}
          <button
            type="button"
            className="sound-toggle"
            aria-pressed={soundOn}
            aria-label={soundOn ? "Sound on" : "Sound off"}
            title={soundOn ? "Sound on" : "Sound off"}
            onClick={() => {
              siteSound.set(!soundOn);
              if (!soundOn) cue(Headphones.icon, FULL, true); // let people hear what they just turned on
            }}
          >
            <Headphones size={16} animate="click" />
            <span>{soundOn ? "Sound on" : "Sound off"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
