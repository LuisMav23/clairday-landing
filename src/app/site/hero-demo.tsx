"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Headphones, Send, ToggleLeft, WeatherMoon, type JiggiconHandle } from "jiggicons-react";
import { dueLabel, startOfDay } from "@/lib/dates";
import { parseInput, type Parsed } from "@/lib/parse";
import { FULL, cue, siteSound } from "./sound";

/**
 * The hero: a desk with an editor open, and the Quick Entry panel one keystroke away.
 * ⌃⇧Space (or a click on the keys) opens it, like the Mac app. Typing uses the real parser,
 * so "tomorrow", "every friday", "someday" and #tags turn into chips as you type.
 *
 * Motion follows the app's rules: opening by keyboard is instant (the hotkey stays a reflex),
 * a click gets a short scale-in; new rows slide in, finished rows linger then fold away, and
 * "Clear day." is the one moment with the moon's motion, the horizon line and its sound.
 */

type Item = { id: number; text: string; meta: string[]; done: boolean; leaving: boolean };

const START: Item[] = [
  { id: 1, text: "Ship v2", meta: ["due Fri", "#work"], done: false, leaving: false },
  { id: 2, text: "Reply to Mara about the March invoice", meta: ["#acme"], done: false, leaving: false },
  { id: 3, text: "Stand-up notes", meta: ["every weekday"], done: false, leaving: false },
];
const TRIES = ["Call Anna tomorrow #home", "Pay rent every friday", "Learn Rust someday"];
const REPEAT = { daily: "every day", weekdays: "every weekday", weekly: "every week" } as const;
const WEEKDAY = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const LINGER_MS = 650; // the check stays visible before the row folds away (as in the app)
const FOLD_MS = 220;

function chips(p: Parsed, today: number): string[] {
  const out: string[] = [];
  if (p.repeat === "weekly" && p.due !== null) out.push(`every ${WEEKDAY.format(p.due)}`);
  else if (p.repeat) out.push(REPEAT[p.repeat]);
  else if (p.someday) out.push("Someday");
  else if (p.due !== null) out.push(dueLabel(p.due, today));
  for (const t of p.tags) out.push(`#${t}`);
  return out;
}

export function HeroDemo() {
  const [open, setOpen] = useState<false | "key" | "click">(false);
  const [draft, setDraft] = useState("");
  const [items, setItems] = useState<Item[]>(START);
  const [freshId, setFreshId] = useState<number | null>(null);
  const [cleared, setCleared] = useState(false); // the day was just cleared here, not on load
  const [held, setHeld] = useState({ ctrl: false, shift: false, space: false });
  const [flash, setFlash] = useState(false);
  const soundOn = useSyncExternalStore(siteSound.subscribe, siteSound.getSnapshot, siteSound.getServerSnapshot);
  const input = useRef<HTMLInputElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const moon = useRef<JiggiconHandle>(null);
  const deskVisible = useRef(false);
  const nextId = useRef(10);

  // The day is read only once someone types, never while the page is prerendered.
  const parsed = useMemo(() => (draft.trim() ? { p: parseInput(draft, startOfDay()), today: startOfDay() } : null), [draft]);
  const preview = parsed ? chips(parsed.p, parsed.today) : [];
  const allDone = items.length === 0;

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

  // ⌃⇧Space, as on the Mac. The keys light up while held.
  useEffect(() => {
    const set = (e: KeyboardEvent, down: boolean) => {
      if (e.key === "Control") setHeld((h) => ({ ...h, ctrl: down }));
      else if (e.key === "Shift") setHeld((h) => ({ ...h, shift: down }));
      else if (e.code === "Space") setHeld((h) => ({ ...h, space: down && e.ctrlKey && e.shiftKey }));
    };
    const onDown = (e: KeyboardEvent) => {
      set(e, true);
      if (e.code === "Space" && e.ctrlKey && e.shiftKey && !e.repeat && deskVisible.current) {
        e.preventDefault();
        toggle("key");
      }
    };
    const onUp = (e: KeyboardEvent) => set(e, false);
    const onBlur = () => setHeld({ ctrl: false, shift: false, space: false });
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
    moon.current?.play();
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
    const meta = chips(parsed.p, parsed.today);
    setItems((list) => [{ id, text: parsed.p.text, meta, done: false, leaving: false }, ...list]);
    setFreshId(id);
    setCleared(false);
    setDraft("");
    cue(Send.icon);
  };

  const complete = (id: number) => {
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
        <div className="editor" aria-hidden="true">
          <div className="editor-bar">
            <i /><i /><i />
            <span>invoice.ts</span>
          </div>
          <div className="editor-code">
            {[
              ["p", 34], ["g", 52, 1], ["o", 28, 1], ["g", 40, 2], ["b", 22, 2], ["g", 46, 1],
              ["", 0], ["p", 30], ["g", 58, 1], ["n", 24, 2], ["o", 36, 1], ["g", 20], ["", 0], ["p", 44], ["g", 50, 1],
            ].map(([c, w, indent], i) => (
              <div key={i} className="line">
                <span className="ln">{i + 1}</span>
                {c ? <span className={`bar bar-${c}`} style={{ width: `${w}%`, marginLeft: `${((indent as number) ?? 0) * 6}%` }} /> : null}
              </div>
            ))}
          </div>
        </div>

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

        {open && (
          <div className={`panel${open === "click" ? " panel-pop" : ""}`} role="dialog" aria-label="Quick Entry">
            <form
              className="panel-field"
              onSubmit={(e) => {
                e.preventDefault();
                add();
              }}
            >
              <span className="plus" aria-hidden="true">+</span>
              <input
                ref={input}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpen(false);
                }}
                placeholder="What’s on your mind?"
                aria-label="New task"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
              />
              {preview.length > 0 && (
                <span className="chips" aria-live="polite">
                  {preview.map((c) => (
                    <span key={c} className="chip">{c}</span>
                  ))}
                </span>
              )}
            </form>

            <ul className="panel-list">
              {allDone ? (
                <li className={`panel-clear${cleared ? " clear-play" : ""}`} role="status">
                  <span className="clear-line">
                    <WeatherMoon ref={moon} size={30} animate="none" className="clear-moon" />
                    Clear day.
                  </span>
                  <span className="horizon" aria-hidden="true" />
                </li>
              ) : (
                items.slice(0, 4).map((t) => (
                  <li
                    key={t.id}
                    className={[t.done && "is-done", t.leaving && "is-leaving", t.id === freshId && "row-in"].filter(Boolean).join(" ")}
                  >
                    <div className="row-inner">
                      <button
                        type="button"
                        className="tick"
                        role="checkbox"
                        aria-checked={t.done}
                        aria-label={`Complete ${t.text}`}
                        disabled={t.done}
                        onClick={() => complete(t.id)}
                      >
                        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4 6.8 11 12 5.4" /></svg>
                      </button>
                      <span className="row">
                        <span className="title">{t.text}</span>
                        {t.meta.length > 0 && <span className="meta">{t.meta.join("   ")}</span>}
                      </span>
                    </div>
                  </li>
                ))
              )}
            </ul>

            <div className="panel-foot" aria-hidden="true">
              <span><kbd>↵</kbd> add</span>
              <span><kbd>esc</kbd> close</span>
              <span className="foot-note">{allDone ? "Type another, or come back tomorrow" : "Tick a circle to finish it"}</span>
            </div>
          </div>
        )}

        <button
          type="button"
          className="keys"
          onClick={clickKeys}
          aria-label={open ? "Close Quick Entry (Control Shift Space)" : "Open Quick Entry (Control Shift Space)"}
          aria-expanded={!!open}
        >
          <span className={`key${pressed(held.ctrl)}`}>⌃</span>
          <span className={`key${pressed(held.shift)}`}>⇧</span>
          <span className={`key key-space${pressed(held.space)}`}>Space</span>
        </button>
      </div>

      <p className="demo-hint">
        {open ? (
          <>
            Try typing{" "}
            {TRIES.map((t, i) => (
              <span key={t}>
                <button
                  type="button"
                  className="try"
                  onClick={() => {
                    setDraft(t);
                    input.current?.focus({ preventScroll: true });
                  }}
                >
                  {t}
                </button>
                {i < TRIES.length - 1 ? (i === TRIES.length - 2 ? " or " : ", ") : "."}
              </span>
            ))}
          </>
        ) : (
          <>
            <span className="hint-pointer">
              Press <kbd>⌃</kbd><kbd>⇧</kbd><kbd>Space</kbd>, or click the keys. That’s how it opens from any app.
            </span>
            <span className="hint-touch">Tap the keys. On a Mac, that shortcut opens it from any app.</span>
          </>
        )}
      </p>
    </div>
  );
}
