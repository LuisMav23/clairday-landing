"use client";

import { useEffect, useRef, useState } from "react";

type Key = { keys: string[]; what: string; match: (e: KeyboardEvent) => boolean };

const ctrlShift = (code: string) => (e: KeyboardEvent) => e.ctrlKey && e.shiftKey && !e.metaKey && e.code === code;

const KEYS: Key[] = [
  { keys: ["⌃", "⇧", "Space"], what: "Open Quick Entry from any app. Hold it to peek at today without leaving your work.", match: ctrlShift("Space") },
  { keys: ["⌃", "⇧", "A"], what: "Quick Entry, filled in from the browser tab, Mail message or file in front of you.", match: ctrlShift("KeyA") },
  { keys: ["⌃", "⇧", "X"], what: "Done with the task you’re on. The menu bar shows the next one.", match: ctrlShift("KeyX") },
  { keys: ["⌃", "⇧", "S"], what: "Tick the next step of that task.", match: ctrlShift("KeyS") },
  { keys: ["⌃", "⇧", "B"], what: "Open the week board.", match: ctrlShift("KeyB") },
  { keys: ["⌘", "K"], what: "Every command, searchable, with its shortcut beside it.", match: (e) => e.metaKey && !e.ctrlKey && e.code === "KeyK" },
];

/**
 * The shortcut list answers the keyboard: press one of these on a real keyboard and its row
 * lights up, its keys pressed in. Silent on purpose: in the app, moving around by key is quiet.
 */
export function KeyList() {
  const [lit, setLit] = useState<number | null>(null);
  const list = useRef<HTMLDListElement>(null);
  const visible = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    const onDown = (e: KeyboardEvent) => {
      if (!visible.current || e.repeat) return;
      const i = KEYS.findIndex((k) => k.match(e));
      if (i < 0) return;
      e.preventDefault();
      setLit(i);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setLit(null), 900);
    };
    window.addEventListener("keydown", onDown);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", onDown);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <dl ref={list} className="keylist">
      {KEYS.map((k, i) => (
        <div key={k.keys.join("")} className={lit === i ? "is-lit" : undefined} style={{ "--r": i } as React.CSSProperties}>
          <dt>
            {k.keys.map((c, j) => (
              <kbd key={c} style={{ "--k": j } as React.CSSProperties}>
                {c}
              </kbd>
            ))}
          </dt>
          <dd>{k.what}</dd>
        </div>
      ))}
    </dl>
  );
}
