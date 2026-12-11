"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bookmark, Calendar, Clock, ToggleLeft } from "jiggicons-react";
import { cue } from "./sound";

/**
 * The week board, live. Drag a card to another day (a mouse drag, or a long press on touch),
 * tick a circle to finish it, or focus a card and use ← → to move it a column and X to finish it.
 * Cards that move glide to their new place (FLIP); moves by keyboard are instant, as in the app.
 * Sounds are the app's: Today → calendar, Tomorrow → clock, a weekday → calendar, Later →
 * bookmark, done → toggle-left. Reordering within a day is quiet.
 */

type Zone = "today" | "tomorrow" | "fri" | "sat" | "sun" | "mon" | "tue" | "later";
type Card = { id: string; title: string; meta: string[]; zone: Zone; done: boolean; leaving: boolean };

const WEEK: { zone: Zone; label: string }[] = [
  { zone: "fri", label: "Friday" },
  { zone: "sat", label: "Saturday" },
  { zone: "sun", label: "Sunday" },
  { zone: "mon", label: "Monday" },
  { zone: "tue", label: "Tuesday" },
];
const COLUMNS = [
  { key: "today", title: "Today", zones: ["today"] as Zone[] },
  { key: "tomorrow", title: "Tomorrow", zones: ["tomorrow"] as Zone[] },
  { key: "week", title: "This week", zones: WEEK.map((w) => w.zone) },
  { key: "later", title: "Later", zones: ["later"] as Zone[] },
];
const NAME: Record<Zone, string> = {
  today: "Today", tomorrow: "Tomorrow", fri: "Friday", sat: "Saturday", sun: "Sunday", mon: "Monday", tue: "Tuesday", later: "Later",
};

const START: Card[] = [
  { id: "ship", title: "Ship v2", meta: ["due Fri", "#work"], zone: "today", done: false, leaving: false },
  { id: "mara", title: "Reply to Mara about the March invoice", meta: ["#acme"], zone: "today", done: false, leaving: false },
  { id: "standup", title: "Stand-up notes", meta: ["Weekdays"], zone: "today", done: false, leaving: false },
  { id: "anna", title: "Call Anna", meta: ["4:00 PM", "#home"], zone: "tomorrow", done: false, leaving: false },
  { id: "jun", title: "Review Jun’s pull request", meta: ["#api"], zone: "tomorrow", done: false, leaving: false },
  { id: "dentist", title: "Book dentist", meta: [], zone: "fri", done: false, leaving: false },
  { id: "passport", title: "Renew passport", meta: [], zone: "sun", done: false, leaving: false },
  { id: "q1", title: "Plan Q1", meta: ["#work"], zone: "later", done: false, leaving: false },
  { id: "contract", title: "Contract", meta: ["waiting on Legal"], zone: "later", done: false, leaving: false },
  { id: "rust", title: "Learn Rust", meta: [], zone: "later", done: false, leaving: false },
];

const LINGER_MS = 650;
const FOLD_MS = 220;
const LONG_PRESS_MS = 260;

function soundFor(zone: Zone) {
  if (zone === "later") return Bookmark.icon;
  if (zone === "tomorrow") return Clock.icon;
  return Calendar.icon;
}
const columnOf = (z: Zone) => COLUMNS.findIndex((c) => c.zones.includes(z));

type Drag = {
  id: string;
  x: number;
  y: number;
  offX: number;
  offY: number;
  width: number;
  over: Zone | null;
  before: string | null;
};

export function Board() {
  const [cards, setCards] = useState<Card[]>(START);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null); // the latest drag, for handlers outside React's render
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const [said, setSaid] = useState("");
  const els = useRef(new Map<string, HTMLElement>());
  const zones = useRef(new Map<Zone, HTMLElement>());
  const flipFrom = useRef<Map<string, DOMRect> | null>(null);
  const pending = useRef<{ id: string; x: number; y: number; pointer: string; timer?: ReturnType<typeof setTimeout> } | null>(null);
  const changed = cards !== START;

  // FLIP: after a drop, every card that moved glides from where it was.
  useLayoutEffect(() => {
    const from = flipFrom.current;
    flipFrom.current = null;
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [id, el] of els.current) {
      const a = from.get(id);
      if (!a) continue;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: 280,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      });
    }
  }, [cards]);

  const snapshot = () => {
    const m = new Map<string, DOMRect>();
    for (const [id, el] of els.current) m.set(id, el.getBoundingClientRect());
    return m;
  };

  /** Moves a card into a zone, before another card (or at the end of that zone). */
  const move = useCallback((id: string, zone: Zone, before: string | null) => {
    setCards((list) => {
      const card = list.find((c) => c.id === id);
      if (!card) return list;
      const rest = list.filter((c) => c.id !== id);
      const moved = { ...card, zone };
      let at = before ? rest.findIndex((c) => c.id === before) : -1;
      if (at < 0) {
        const lastInZone = rest.map((c) => c.zone).lastIndexOf(zone);
        at = lastInZone < 0 ? rest.length : lastInZone + 1;
      }
      return [...rest.slice(0, at), moved, ...rest.slice(at)];
    });
  }, []);

  const complete = (id: string) => {
    const card = cards.find((c) => c.id === id);
    if (!card || card.done) return;
    setCards((list) => list.map((c) => (c.id === id ? { ...c, done: true } : c)));
    cue(ToggleLeft.icon);
    setSaid(`Done: ${card.title}.`);
    setTimeout(() => setCards((list) => list.map((c) => (c.id === id ? { ...c, leaving: true } : c))), LINGER_MS);
    setTimeout(() => setCards((list) => list.filter((c) => c.id !== id)), LINGER_MS + FOLD_MS);
  };

  /** Where would a drop at (x, y) land? The zone under the pointer, before the first card below it. */
  const target = useCallback(
    (x: number, y: number, id: string): { over: Zone | null; before: string | null } => {
      const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-zone], [data-column]");
      if (!hit) return { over: null, before: null };
      let zone = hit.dataset.zone as Zone | undefined;
      if (!zone) {
        // Over a column's header or padding: the nearest zone in that column by height.
        const col = COLUMNS[Number(hit.dataset.column)];
        let best: Zone = col.zones[0], dist = Infinity;
        for (const z of col.zones) {
          const r = zones.current.get(z)?.getBoundingClientRect();
          if (!r) continue;
          const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
          if (d < dist) {
            dist = d;
            best = z;
          }
        }
        zone = best;
      }
      let before: string | null = null;
      for (const c of cards) {
        if (c.zone !== zone || c.id === id) continue;
        const r = els.current.get(c.id)?.getBoundingClientRect();
        if (r && y < r.top + r.height / 2) {
          before = c.id;
          break;
        }
      }
      return { over: zone, before };
    },
    [cards],
  );

  const begin = (id: string, x: number, y: number) => {
    const el = els.current.get(id);
    if (!el) return;
    const r = el.getBoundingClientRect();
    setDrag({ id, x, y, offX: x - r.left, offY: y - r.top, width: r.width, ...target(x, y, id) });
  };

  // While dragging, follow the pointer anywhere on the page; drop on release.
  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (d) setDrag({ ...d, x: e.clientX, y: e.clientY, ...target(e.clientX, e.clientY, d.id) });
    };
    const onUp = () => {
      const d = dragRef.current;
      setDrag(null);
      if (!d) return;
      const card = cards.find((c) => c.id === d.id);
      if (!card || !d.over) return;
      const from = snapshot();
      // The dropped card starts its glide from where the ghost was let go.
      from.set(d.id, new DOMRect(d.x - d.offX, d.y - d.offY, d.width, 0));
      flipFrom.current = from;
      move(d.id, d.over, d.before);
      if (d.over !== card.zone) {
        cue(soundFor(d.over));
        setSaid(`Moved ${card.title} to ${NAME[d.over]}.`);
      }
    };
    const noScroll = (e: TouchEvent) => e.preventDefault();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrag(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);
    document.addEventListener("touchmove", noScroll, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("touchmove", noScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-bind only when a drag starts or ends
  }, [!!drag, cards, move, target]);

  const onPointerDown = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0 || (e.target as Element).closest(".bcard-tick")) return;
    const p = { id, x: e.clientX, y: e.clientY, pointer: e.pointerType };
    pending.current = p;
    // Touch: a long press picks the card up, so a swipe still scrolls the page.
    if (e.pointerType !== "mouse") {
      pending.current.timer = setTimeout(() => {
        if (pending.current === p) {
          pending.current = null;
          navigator.vibrate?.(8);
          begin(id, p.x, p.y);
        }
      }, LONG_PRESS_MS);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = pending.current;
    if (!p) return;
    const far = Math.hypot(e.clientX - p.x, e.clientY - p.y) > (p.pointer === "mouse" ? 4 : 10);
    if (!far) return;
    if (p.timer) clearTimeout(p.timer);
    pending.current = null;
    if (p.pointer === "mouse") begin(p.id, e.clientX, e.clientY); // a mouse drag starts on movement
  };
  const onPointerEnd = () => {
    if (pending.current?.timer) clearTimeout(pending.current.timer);
    pending.current = null;
  };

  const onKeyDown = (e: React.KeyboardEvent, card: Card) => {
    if (e.key === "x" || e.key === "X") {
      e.preventDefault();
      complete(card.id);
      return;
    }
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const col = columnOf(card.zone) + (e.key === "ArrowRight" ? 1 : -1);
    if (col < 0 || col >= COLUMNS.length) return;
    const zone = COLUMNS[col].zones[0];
    move(card.id, zone, null);
    setSaid(`Moved ${card.title} to ${NAME[zone]}.`);
    requestAnimationFrame(() => els.current.get(card.id)?.focus());
  };

  const dragged = drag ? cards.find((c) => c.id === drag.id) : null;

  const renderCard = (c: Card) => (
    <div
      key={c.id}
      ref={(el) => {
        if (el) els.current.set(c.id, el);
        else els.current.delete(c.id);
      }}
      className={["bcard", c.done && "is-done", c.leaving && "is-leaving", drag?.id === c.id && "is-placeholder"].filter(Boolean).join(" ")}
      tabIndex={0}
      aria-roledescription="draggable task"
      aria-label={`${c.title}${c.meta.length ? `, ${c.meta.join(", ")}` : ""}. ${NAME[c.zone]}. Arrow keys move it; X finishes it.`}
      onPointerDown={(e) => onPointerDown(e, c.id)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={(e) => onKeyDown(e, c)}
      onContextMenu={(e) => (e.nativeEvent as PointerEvent).pointerType === "touch" && e.preventDefault()}
    >
      <div className="bcard-inner">
        <button
          type="button"
          className="tick bcard-tick"
          role="checkbox"
          aria-checked={c.done}
          aria-label={`Complete ${c.title}`}
          disabled={c.done}
          tabIndex={-1}
          onClick={() => complete(c.id)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4 6.8 11 12 5.4" /></svg>
        </button>
        <span className="bcard-text">
          <span className="bcard-title">{c.title}</span>
          {c.meta.length > 0 && <span className="bcard-meta">{c.meta.join("   ")}</span>}
        </span>
      </div>
    </div>
  );

  const zoneList = (zone: Zone, label?: string) => {
    const list = cards.filter((c) => c.zone === zone);
    const isOver = drag?.over === zone;
    return (
      <div
        key={zone}
        ref={(el) => {
          if (el) zones.current.set(zone, el);
          else zones.current.delete(zone);
        }}
        data-zone={zone}
        className={`bzone${isOver ? " is-over" : ""}${list.length === 0 ? " is-empty" : ""}`}
      >
        {label && <div className="bzone-label">{label}</div>}
        {list.map((c) => (
          <div key={c.id} className="bslot">
            {isOver && drag?.before === c.id && <div className="bdrop" aria-hidden="true" />}
            {renderCard(c)}
          </div>
        ))}
        {isOver && drag?.before === null && <div className="bdrop" aria-hidden="true" />}
      </div>
    );
  };

  return (
    <div className={`board${drag ? " is-dragging" : ""}`}>
      <div className="board-bar">
        <span>Drag a card to another day. Tick a circle to finish it.</span>
        {changed && (
          <button type="button" className="board-reset" onClick={() => setCards(START)}>
            Put everything back
          </button>
        )}
      </div>
      <div className="board-cols">
        {COLUMNS.map((col, i) => {
          const count = cards.filter((c) => col.zones.includes(c.zone) && !c.leaving).length;
          return (
            <section key={col.key} className="bcol" data-column={i} style={{ "--c": i } as React.CSSProperties} aria-label={`${col.title}, ${count} tasks`}>
              <h3 className="bcol-head">
                {col.title} <span className="num">{count}</span>
              </h3>
              {col.key === "week" ? WEEK.map((w) => zoneList(w.zone, w.label)) : zoneList(col.zones[0])}
            </section>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">{said}</p>

      {/* The ghost renders at the page root: the board sits in a section with a scroll-reveal
          transform, which would make "position: fixed" measure from that section, not the window. */}
      {drag &&
        dragged &&
        createPortal(
        <div
          className="bcard bcard-ghost"
          aria-hidden="true"
          style={{ width: drag.width, transform: `translate(${drag.x - drag.offX}px, ${drag.y - drag.offY}px)` }}
        >
          <div className="bcard-inner">
            <span className="tick" />
            <span className="bcard-text">
              <span className="bcard-title">{dragged.title}</span>
              {dragged.meta.length > 0 && <span className="bcard-meta">{dragged.meta.join("   ")}</span>}
            </span>
          </div>
        </div>,
          document.querySelector(".site") ?? document.body,
        )}
    </div>
  );
}
