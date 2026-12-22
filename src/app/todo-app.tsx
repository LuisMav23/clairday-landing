"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { addDays, dayKey, dueLabel } from "@/lib/dates";
import { nextDue, parseInput } from "@/lib/parse";
import { type State, type Task, dayStore, isOpenToday, newId, parseState, store } from "@/lib/tasks";
import { Download, Headphones, Upload, WeatherMoon, type JiggiconHandle } from "jiggicons-react";
import { cue, soundStore } from "@/lib/sound";
import { ChevronIcon, PlusIcon, RepeatIcon } from "./components/icons";
import { REPEAT_LABEL, Row, type RowProps } from "./components/row";
import { WeekStrip } from "./components/week-strip";

type Toast = { id: number; message: string; undoable: boolean };
type Drag = { id: string; overId: string | null; edge: "above" | "below" };

const EXAMPLES = ["Reply to Sam about Friday", "Buy coffee beans tomorrow", "Water the plants every day #home"];
const LINGER_MS = 650;
const byOrder = (a: Task, b: Task) => a.order - b.order;
const maxOrder = () => store.get().tasks.reduce((m, t) => Math.max(m, t.order), 0);
/** "- [ ] Buy milk" / "1. Buy milk" / "• Buy milk" -> "Buy milk" */
const splitLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•‣◦]|\d+[.)]|\[[ xX]?\])\s+/, "").replace(/^\[[ xX]?\]\s+/, "").trim())
    .filter(Boolean)
    .slice(0, 50);
const truncate = (s: string, max = 32) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
/** Where a task lives, ignoring whether it's done (so a just-completed row stays put while it lingers). */
const placeOf = (t: Task, today: number) => (t.someday || (t.due !== null && t.due > today) ? "later" : "today");

export default function TodoApp() {
  const data = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const today = useSyncExternalStore(dayStore.subscribe, dayStore.getSnapshot, dayStore.getServerSnapshot);
  const soundOn = useSyncExternalStore(soundStore.subscribe, soundStore.getSnapshot, soundStore.getServerSnapshot);

  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [lingering, setLingering] = useState<ReadonlySet<string>>(new Set());
  const [freshId, setFreshId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [bulk, setBulk] = useState<string[] | null>(null); // a pasted list waiting for confirmation

  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const toastSeq = useRef(0);
  const history = useRef<State[]>([]); // every change can be undone with ⌘Z
  const spawned = useRef(new Map<string, string>()); // completed repeating task -> its next instance

  const loaded = data !== null;

  // ---------------------------------------------------------------- toasts & undo

  const showToast = useCallback((message: string, undoable = false, ms = 5000) => {
    window.clearTimeout(toastTimer.current);
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, message, undoable });
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  /** Every change goes through here, so ⌘Z can step back through all of them. */
  const commit = useCallback((fn: (s: State) => State) => {
    const before = store.get();
    history.current = [...history.current.slice(-49), before];
    window.clearTimeout(toastTimer.current);
    setToast(null); // an older "Undo" button would now undo the wrong thing
    store.set(fn(before));
  }, []);

  const runUndo = useCallback(
    (announce: boolean) => {
      const previous = history.current.pop();
      if (!previous) return;
      store.set(previous);
      setLingering(new Set());
      setCelebrate(false);
      if (announce) showToast("Undone", false, 1500);
      else {
        window.clearTimeout(toastTimer.current);
        setToast(null);
      }
    },
    [showToast],
  );

  // ---------------------------------------------------------------- actions (local & optimistic, so instant)

  function add(raw: string) {
    const p = parseInput(raw, today);
    if (!p.text) return;
    const task: Task = {
      id: newId(),
      text: p.text,
      done: false,
      createdAt: Date.now(),
      due: p.due,
      someday: p.someday,
      repeat: p.repeat,
      tags: p.tags,
      order: maxOrder() + 1,
    };
    commit((s) => ({ ...s, tasks: [...s.tasks, task] }));
    setFreshId(task.id);
    setCelebrate(false);
  }

  /** Pasted lists: one task per line, each parsed for dates and tags, one undo step. */
  function addMany(lines: string[]) {
    let order = maxOrder();
    const now = Date.now();
    const added: Task[] = lines
      .map((line) => parseInput(line, today))
      .filter((p) => p.text)
      .map((p) => ({ id: newId(), text: p.text, done: false, createdAt: now, due: p.due, someday: p.someday, repeat: p.repeat, tags: p.tags, order: ++order }));
    commit((s) => ({ ...s, tasks: [...s.tasks, ...added] }));
    setBulk(null);
    setCelebrate(false);
    showToast(`Added ${added.length} tasks`, true);
  }

  /** Dated tasks whose day has passed: keep them for today, or park them. One calm decision instead of red labels. */
  function resolveRolled(ids: string[], to: "today" | "later") {
    const set = new Set(ids);
    commit((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (set.has(t.id) ? { ...t, due: null, someday: to === "later" } : t)),
    }));
  }

  const toggle = useCallback(
    (task: Task) => {
      const unlinger = () =>
        setLingering((s) => {
          const next = new Set(s);
          next.delete(task.id);
          return next;
        });

      if (task.done) {
        const child = spawned.current.get(task.id);
        spawned.current.delete(task.id);
        commit((s) => ({
          ...s,
          tasks: s.tasks
            .filter((t) => !(t.id === child && !t.done)) // un-completing takes back the next repeat
            .map((t) => (t.id === task.id ? { ...t, done: false, doneAt: undefined } : t)),
        }));
        unlinger();
        return;
      }

      const now = Date.now();
      commit((s) => {
        const tasks = s.tasks.map((t) => (t.id === task.id ? { ...t, done: true, doneAt: now } : t));
        if (task.repeat) {
          const next: Task = {
            ...task,
            id: newId(),
            done: false,
            doneAt: undefined,
            createdAt: now,
            someday: false,
            due: nextDue(task.repeat, task.due, today),
            order: s.tasks.reduce((m, t) => Math.max(m, t.order), 0) + 1,
          };
          spawned.current.set(task.id, next.id);
          tasks.push(next);
        }
        return { ...s, tasks };
      });

      // Keep the row in place briefly so the check is confirmed where it happened.
      setLingering((s) => new Set(s).add(task.id));
      window.setTimeout(() => {
        unlinger();
        const s = store.get();
        const finished = s.tasks.find((t) => t.id === task.id)?.done;
        const anyOpen = s.tasks.some((t) => isOpenToday(t, today));
        if (placeOf(task, today) === "today" && finished && !anyOpen) {
          setCelebrate(true);
          const key = dayKey(today);
          if (!s.clearDays.includes(key)) store.set({ ...s, clearDays: [...s.clearDays, key] });
        }
      }, LINGER_MS);
    },
    [today, commit],
  );

  const remove = useCallback(
    (task: Task) => {
      commit((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== task.id) }));
      showToast(`Deleted “${truncate(task.text)}”`, true);
    },
    [commit, showToast],
  );

  const move = useCallback(
    (task: Task) => {
      const toToday = placeOf(task, today) === "later";
      commit((s) => ({
        ...s,
        tasks: s.tasks.map((t) =>
          t.id === task.id
            ? { ...t, someday: false, due: toToday ? null : addDays(today, 1), order: toToday ? maxOrder() + 1 : t.order }
            : t,
        ),
      }));
    },
    [today, commit],
  );

  function saveEdit(task: Task, value: string) {
    setEditingId(null);
    if (!value.trim()) return remove(task);
    const p = parseInput(value, today);
    const scheduled = p.due !== null || p.someday || p.repeat !== null;
    if (p.text === task.text && !scheduled && p.tags.every((t) => task.tags.includes(t))) return; // nothing changed
    commit((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              text: p.text,
              tags: [...new Set([...t.tags, ...p.tags])],
              ...(scheduled ? { due: p.due, someday: p.someday, repeat: p.repeat ?? t.repeat } : {}),
            }
          : t,
      ),
    }));
  }

  /** Reorder within Today. */
  const reorder = useCallback(
    (id: string, targetId: string, edge: "above" | "below") => {
      if (id === targetId) return;
      commit((s) => {
        const list = s.tasks.filter((t) => isOpenToday(t, today)).sort(byOrder);
        const moving = list.find((t) => t.id === id);
        const rest = list.filter((t) => t.id !== id);
        let index = rest.findIndex((t) => t.id === targetId);
        if (!moving || index < 0) return s;
        if (edge === "below") index += 1;
        rest.splice(index, 0, moving);
        const orders = new Map(rest.map((t, i) => [t.id, i]));
        return { ...s, tasks: s.tasks.map((t) => (orders.has(t.id) ? { ...t, order: orders.get(t.id)! } : t)) };
      });
    },
    [today, commit],
  );

  function exportData() {
    const blob = new Blob([JSON.stringify(store.get(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: `clairday-${dayKey(today)}.json` });
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importData(file: File) {
    setImportError(null);
    try {
      const next = parseState(JSON.parse(await file.text()));
      if (!next) throw new Error("shape");
      commit(() => next);
      showToast(`Imported ${next.tasks.length} ${next.tasks.length === 1 ? "task" : "tasks"}`, true);
    } catch {
      setImportError("That file isn’t a Clairday export. Nothing was changed.");
    }
  }

  // ---------------------------------------------------------------- keyboard

  useEffect(() => {
    function rows(): HTMLElement[] {
      return Array.from(document.querySelectorAll<HTMLElement>("[data-row]"));
    }
    function findTask(id: string | undefined) {
      return id ? store.get().tasks.find((t) => t.id === id) : undefined;
    }

    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      const typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
      if (typing) return;
      const mod = e.metaKey || e.ctrlKey;
      const rowEl = el.closest<HTMLElement>("[data-row]");
      const onRowItself = rowEl === el;
      const task = findTask(rowEl?.dataset.row);
      const list = rows();
      const index = rowEl ? list.indexOf(rowEl) : -1;
      const focusRow = (i: number) => list[Math.max(0, Math.min(list.length - 1, i))]?.focus();

      if (mod && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        runUndo(true);
      } else if (mod || (e.altKey && !e.key.startsWith("Arrow"))) {
        return;
      } else if (e.key === "n" || e.key === "/") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "?") {
        setShowKeys((v) => !v);
      } else if (e.key === "j" || (e.key === "ArrowDown" && !e.altKey)) {
        e.preventDefault();
        focusRow(index + 1);
      } else if (e.key === "k" || (e.key === "ArrowUp" && !e.altKey)) {
        e.preventDefault();
        focusRow(index < 0 ? list.length - 1 : index - 1);
      } else if (task && e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const neighbor = list[index + (e.key === "ArrowUp" ? -1 : 1)];
        if (neighbor && isOpenToday(task, today)) {
          reorder(task.id, neighbor.dataset.row!, e.key === "ArrowUp" ? "above" : "below");
          requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-row="${task.id}"]`)?.focus());
        }
      } else if (task && (e.key === "x" || (e.key === " " && onRowItself))) {
        e.preventDefault();
        toggle(task);
      } else if (task && (e.key === "e" || (e.key === "Enter" && onRowItself))) {
        e.preventDefault();
        setEditingId(task.id);
      } else if (task && e.key === "t") {
        move(task);
      } else if (task && (e.key === "Backspace" || e.key === "Delete")) {
        e.preventDefault();
        const nextId = (list[index + 1] ?? list[index - 1])?.dataset.row;
        remove(task);
        requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-row="${nextId}"]`)?.focus());
      } else if (e.key === "Escape") {
        (document.activeElement as HTMLElement | null)?.blur();
        setFilter(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [runUndo, today, toggle, move, remove, reorder]);

  // Focus the composer on devices with a keyboard; never on touch (the keyboard would cover the list).
  useEffect(() => {
    if (loaded && window.matchMedia("(hover: hover) and (pointer: fine)").matches) inputRef.current?.focus();
  }, [loaded]);

  if (!loaded) return <Skeleton />;

  // ---------------------------------------------------------------- derived

  const { tasks, clearDays } = data as State;
  const matches = (t: Task) => !filter || t.tags.includes(filter);
  const visible = (t: Task) => (!t.done || lingering.has(t.id)) && matches(t);

  const todayList = tasks.filter((t) => visible(t) && placeOf(t, today) === "today").sort(byOrder);
  const laterList = tasks.filter((t) => visible(t) && placeOf(t, today) === "later");
  const doneToday = tasks
    .filter((t) => t.done && !lingering.has(t.id) && (t.doneAt ?? 0) >= today && matches(t))
    .sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
  const openToday = tasks.filter((t) => isOpenToday(t, today)).length;
  const rolled = tasks.filter((t) => !t.done && !t.someday && !t.repeat && t.due !== null && t.due < today);
  const allTags = [...new Set(tasks.filter((t) => !t.done).flatMap((t) => t.tags))].sort();

  // Later, grouped by day ("Tomorrow", "Friday", "Thu, Dec 10"), then Someday.
  const groups = new Map<number, Task[]>();
  for (const t of laterList.sort((a, b) => (a.someday ? Infinity : a.due!) - (b.someday ? Infinity : b.due!) || a.order - b.order)) {
    const key = t.someday ? Infinity : t.due!;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }

  const parsed = draft.trim() ? parseInput(draft, today) : null;
  const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(today);

  const rowProps = (task: Task, context: RowProps["context"]): RowProps => ({
    task,
    today,
    context,
    fresh: task.id === freshId,
    editing: task.id === editingId,
    dragging: drag?.id === task.id,
    dropEdge: drag && drag.overId === task.id && drag.id !== task.id ? drag.edge : null,
    canDrag: context === "today" && !task.done,
    onToggle: () => toggle(task),
    onEdit: () => setEditingId(task.id),
    onSave: (v) => saveEdit(task, v),
    onCancel: () => setEditingId(null),
    onMove: () => move(task),
    onDelete: () => remove(task),
    onTag: (tag) => setFilter((f) => (f === tag ? null : tag)),
    onDragStart: () => setDrag({ id: task.id, overId: null, edge: "above" }),
    onDragOver: (edge) => setDrag((d) => (d && (d.overId !== task.id || d.edge !== edge) ? { ...d, overId: task.id, edge } : d)),
    onDrop: () => {
      if (drag?.overId) reorder(drag.id, drag.overId, drag.edge);
      setDrag(null);
    },
    onDragEnd: () => setDrag(null),
  });

  // ---------------------------------------------------------------- render

  return (
    <main className="mx-auto w-full max-w-[560px] px-5 pb-32 pt-12 sm:px-6 sm:pt-20">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-ink-2">{dateLabel}</p>
          <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-[-0.02em]">Today</h1>
        </div>
        <div className="flex flex-col items-end gap-2 pb-1">
          <WeekStrip today={today} clearDays={clearDays} />
          <p className="num h-4 text-[13px] font-medium text-ink-2" aria-live="polite">
            {openToday > 0 ? `${openToday} left` : ""}
          </p>
        </div>
      </header>

      {/* ---- composer ---- */}
      <form
        className="composer rounded-[12px] bg-surface p-1 shadow-raised"
        onSubmit={(e) => {
          e.preventDefault();
          if (bulk) return addMany(bulk);
          add(draft);
          setDraft("");
        }}
      >
        <label htmlFor="composer" className="sr-only">
          New task. Add a day like “fri”, “every day”, or a #tag.
        </label>
        <div className="flex items-center gap-3 rounded-[8px] pl-3 pr-2">
          <PlusIcon className="shrink-0 text-ink-2" />
          <input
            id="composer"
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPaste={(e) => {
              const lines = splitLines(e.clipboardData.getData("text"));
              if (lines.length >= 2) {
                e.preventDefault();
                setBulk(lines);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (bulk) setBulk(null);
                else if (draft) setDraft("");
                else inputRef.current?.blur();
              }
            }}
            placeholder="What’s on your mind?"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={200}
            className="h-12 min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-ink-2"
          />
          {parsed && (
            <span className="flex shrink-0 items-center gap-2 text-[13px] font-medium" aria-live="polite">
              {parsed.due !== null && <span className="text-accent">→ {dueLabel(parsed.due, today)}</span>}
              {parsed.someday && <span className="text-accent">→ Someday</span>}
              {parsed.repeat && (
                <span className="inline-flex items-center gap-1 text-ink-2">
                  <RepeatIcon />
                  {REPEAT_LABEL[parsed.repeat]}
                </span>
              )}
              {parsed.tags.map((t) => (
                <span key={t} className="hidden text-ink-2 sm:inline">
                  #{t}
                </span>
              ))}
              <kbd className="rounded-[6px] px-1.5 font-sans text-ink-2 shadow-raised">↵</kbd>
            </span>
          )}
        </div>
      </form>

      {bulk && (
        <div role="group" aria-label="Add pasted tasks" className="row-in mt-2 rounded-[12px] bg-surface p-4 shadow-raised">
          <p className="text-[15px] font-medium">
            Add <span className="num">{bulk.length}</span> tasks from what you pasted?
          </p>
          <ul className="mt-2 max-h-56 overflow-y-auto">
            {bulk.map((line, i) => {
              const p = parseInput(line, today);
              const when = p.someday ? "Someday" : p.due !== null ? dueLabel(p.due, today) : null;
              return (
                <li key={i} className="flex items-baseline justify-between gap-4 py-1 text-[15px]">
                  <span className="min-w-0 truncate">{p.text}</span>
                  <span className="shrink-0 text-[13px] text-ink-2">
                    {[when, p.repeat && REPEAT_LABEL[p.repeat], ...p.tags.map((t) => `#${t}`)].filter(Boolean).join(" · ")}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button type="button" onClick={() => setBulk(null)} className="hit pressable h-9 rounded-[8px] px-3 text-[15px] text-ink-2 hover:text-ink">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => addMany(bulk)}
              className="hit pressable h-9 rounded-[8px] bg-accent px-3.5 text-[15px] font-medium text-on-accent"
            >
              Add <span className="num">{bulk.length}</span> tasks <span className="ml-1 opacity-70">↵</span>
            </button>
          </div>
        </div>
      )}

      {store.saveFailed && (
        <p role="alert" className="mt-3 text-[13px] text-ink-2">
          Couldn’t save on this device. Your tasks stay until you close this tab.
        </p>
      )}

      {/* ---- tag filter ---- */}
      {allTags.length > 0 && (
        <nav aria-label="Filter by tag" className="mt-4 flex flex-wrap gap-1.5">
          {[null, ...allTags].map((tag) => {
            const active = filter === tag;
            return (
              <button
                key={tag ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tag)}
                className={`hit pressable h-8 rounded-full px-3 text-[13px] font-medium ${
                  active ? "bg-ink text-bg" : "text-ink-2 hover:bg-surface hover:text-ink"
                }`}
              >
                {tag ? `#${tag}` : "All"}
              </button>
            );
          })}
        </nav>
      )}

      {/* ---- rolled over ---- */}
      {rolled.length > 0 && !filter && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[12px] bg-surface py-2.5 pl-4 pr-2 shadow-raised">
          <p className="text-[15px]">
            <span className="num">{rolled.length}</span> {rolled.length === 1 ? "task" : "tasks"} rolled over from earlier.
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => resolveRolled(rolled.map((t) => t.id), "later")}
              className="hit pressable h-9 rounded-[8px] px-3 text-[15px] text-ink-2 hover:bg-bg hover:text-ink"
            >
              Move to Later
            </button>
            <button
              type="button"
              onClick={() => resolveRolled(rolled.map((t) => t.id), "today")}
              className="hit pressable h-9 rounded-[8px] px-3 text-[15px] font-medium hover:bg-bg"
            >
              Keep for today
            </button>
          </div>
        </div>
      )}

      {/* ---- today ---- */}
      {todayList.length > 0 ? (
        <ul className="mt-4" aria-label="Today" onDragLeave={(e) => e.currentTarget === e.target && setDrag((d) => d && { ...d, overId: null })}>
          {todayList.map((t) => (
            <Row key={t.id} {...rowProps(t, "today")} />
          ))}
        </ul>
      ) : filter ? (
        <div className="mt-8">
          <p className="text-[17px] font-medium">Nothing tagged #{filter} for today.</p>
          <button type="button" onClick={() => setFilter(null)} className="mt-1 text-[15px] text-ink-2 underline-offset-4 hover:text-ink hover:underline">
            Show everything
          </button>
        </div>
      ) : doneToday.length > 0 ? (
        <ClearDay play={celebrate} count={doneToday.length} finishedAt={doneToday[0].doneAt ?? today} />
      ) : tasks.length === 0 ? (
        <FirstRun onPick={add} />
      ) : (
        <div className="mt-8">
          <p className="text-[17px] font-medium">Nothing for today.</p>
          <p className="mt-1 text-[15px] text-ink-2">
            {laterList.length > 0 ? "Bring something up from Later, or add something new." : "Add something new above."}
          </p>
        </div>
      )}

      {/* ---- later ---- */}
      {groups.size > 0 && (
        <section className="mt-10" aria-labelledby="later-heading">
          <h2 id="later-heading" className="text-[15px] font-semibold">
            Later <span className="num font-medium text-ink-2">{laterList.length}</span>
          </h2>
          {[...groups].map(([key, list]) => (
            <div key={key} className="mt-3">
              <h3 className="text-[13px] text-ink-2">{key === Infinity ? "Someday" : dueLabel(key, today)}</h3>
              <ul className="mt-0.5">
                {list.map((t) => (
                  <Row key={t.id} {...rowProps(t, "later")} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* ---- done today ---- */}
      {doneToday.length > 0 && (
        <section className="mt-10">
          <button
            type="button"
            aria-expanded={showDone}
            onClick={() => setShowDone((v) => !v)}
            className="pressable -ml-2 flex h-11 items-center gap-1.5 rounded-[8px] px-2 text-[13px] font-medium text-ink-2 hover:text-ink"
          >
            <ChevronIcon open={showDone} />
            <span className="num">{doneToday.length}</span> done today
          </button>
          {showDone && (
            <ul className="mt-1">
              {doneToday.map((t) => (
                <Row key={t.id} {...rowProps(t, "done")} />
              ))}
            </ul>
          )}
        </section>
      )}

      {/* ---- footer ---- */}
      <footer className="mt-16 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ink-2">
        <button type="button" onClick={() => setShowKeys((v) => !v)} aria-expanded={showKeys} className="hidden hover:text-ink [@media(hover:hover)]:inline">
          Shortcuts <Kbd>?</Kbd>
        </button>
        <button
          type="button"
          onClick={() => {
            cue(Download.icon);
            exportData();
          }}
          className="inline-flex items-center gap-1.5 hover:text-ink"
        >
          <Download size={16} />
          Export
        </button>
        <button
          type="button"
          onClick={() => {
            cue(Upload.icon);
            fileRef.current?.click();
          }}
          className="inline-flex items-center gap-1.5 hover:text-ink"
        >
          <Upload size={16} />
          Import
        </button>
        <button
          type="button"
          aria-pressed={soundOn}
          onClick={() => {
            soundStore.set(!soundOn);
            if (!soundOn) cue(Headphones.icon); // let people hear what they just turned on
          }}
          className="inline-flex items-center gap-1.5 hover:text-ink"
        >
          <Headphones size={16} animate="click" />
          {soundOn ? "Sound on" : "Sound off"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) importData(file);
            e.target.value = "";
          }}
        />
        {importError && (
          <p role="alert" className="w-full">
            {importError}
          </p>
        )}
        {showKeys && <Shortcuts />}
      </footer>

      {toast && (
        <div
          key={toast.id}
          role="status"
          className="toast-in toast-pos fixed left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink py-1.5 pl-4 pr-1.5 text-[15px] text-bg shadow-float"
        >
          <span className="max-w-[56vw] truncate">{toast.message}</span>
          {toast.undoable && (
            <button type="button" onClick={() => runUndo(false)} className="pressable h-9 rounded-full px-3 font-medium hover:bg-bg/10 [@media(hover:none)]:h-11">
              Undo
            </button>
          )}
        </div>
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------

/** The signature moment: the last task of the day is done. */
function ClearDay({ play, count, finishedAt }: { play: boolean; count: number; finishedAt: number }) {
  const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(finishedAt);
  const moon = useRef<JiggiconHandle>(null);
  // The one moment with motion and sound together: only when the day was just cleared,
  // never when the page opens on an already clear day.
  useEffect(() => {
    if (!play) return;
    moon.current?.play();
    cue(WeatherMoon.icon);
  }, [play]);
  return (
    <div className={`mt-10 ${play ? "clear-play" : ""}`} role="status">
      <div className="horizon h-0.5 rounded-full bg-accent" aria-hidden />
      <h2 className="rise mt-6 flex items-center gap-3 text-[40px] font-semibold leading-none tracking-[-0.03em]">
        <WeatherMoon ref={moon} size={36} animate="none" className="shrink-0 text-accent" />
        Clear day.
      </h2>
      <p className="rise-2 mt-3 text-[15px] text-ink-2">
        <span className="num">{count}</span> {count === 1 ? "task" : "tasks"} done · finished at <span className="num">{time}</span>
      </p>
    </div>
  );
}

function FirstRun({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="mt-8">
      <p className="text-[17px] font-medium">Nothing here yet.</p>
      <p className="mt-1 text-[15px] text-ink-2">
        Type a task and press Enter. Add a day (“fri”, “next week”), “every day”, or a #tag and Clairday files it for you.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => onPick(example)}
            className="pressable h-9 rounded-full bg-surface px-3.5 text-[15px] text-ink-2 shadow-raised hover:text-ink [@media(hover:none)]:h-11"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}

const SHORTCUTS: [string, string][] = [
  ["N", "New task"],
  ["J / K", "Move between tasks"],
  ["X", "Complete"],
  ["E", "Edit"],
  ["T", "Do today / tomorrow"],
  ["⌥ ↑ ↓", "Reorder"],
  ["⌫", "Delete"],
  ["⌘ Z", "Undo anything"],
  ["Esc", "Clear filter"],
];

function Shortcuts() {
  return (
    <dl className="mt-2 grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
      {SHORTCUTS.map(([keys, label]) => (
        <div key={keys} className="contents">
          <dt>
            <Kbd>{keys}</Kbd>
          </dt>
          <dd>{label}</dd>
        </div>
      ))}
    </dl>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="num rounded-[4px] px-1 font-sans text-ink shadow-raised">{children}</kbd>;
}

function Skeleton() {
  return (
    <main className="mx-auto w-full max-w-[560px] px-5 pb-32 pt-12 sm:px-6 sm:pt-20" aria-busy="true">
      <div className="skeleton h-4 w-36" />
      <div className="skeleton mt-2 h-8 w-24" />
      <div className="skeleton mt-6 h-[56px] w-full !rounded-[12px]" />
      {[72, 56, 64].map((w) => (
        <div key={w} className="skeleton mt-5 h-5" style={{ width: `${w}%` }} />
      ))}
    </main>
  );
}
