import { addDays, startOfDay } from "./dates";
import type { Repeat } from "./parse";

export type Task = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
  doneAt?: number;
  due: number | null; // local midnight; null = today, undated
  someday: boolean;
  repeat: Repeat | null;
  tags: string[];
  order: number;
};

export type State = { tasks: Task[]; clearDays: string[] };

const KEY = "clairday.v2";
const EARLIER_KEYS = ["clearday.v2", "clearday.v1"];
const KEEP_DONE_DAYS = 14;
const KEEP_CLEAR_DAYS = 60;
const EMPTY: State = { tasks: [], clearDays: [] };

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// ---- What belongs where ----

export const isOpenToday = (t: Task, today: number) => !t.done && !t.someday && (t.due === null || t.due <= today);
export const isLater = (t: Task, today: number) => !t.done && (t.someday || (t.due !== null && t.due > today));

// ---- Validation (used for storage and for imports) ----

const REPEATS = new Set(["daily", "weekdays", "weekly"]);

function toTask(raw: unknown, index: number): Task | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.text !== "string" || !r.text.trim()) return null;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  return {
    id: typeof r.id === "string" ? r.id : newId(),
    text: r.text.trim().slice(0, 200),
    done: r.done === true,
    createdAt: num(r.createdAt) ?? 0,
    doneAt: num(r.doneAt),
    due: num(r.due) ?? null,
    someday: r.someday === true || r.bucket === "later", // v1 "later" bucket
    repeat: typeof r.repeat === "string" && REPEATS.has(r.repeat) ? (r.repeat as Repeat) : null,
    tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === "string").slice(0, 10) : [],
    order: num(r.order) ?? index,
  };
}

/** Accepts a full state, or a bare task array (v1 storage). Returns null if nothing usable. */
export function parseState(data: unknown): State | null {
  const rawTasks = Array.isArray(data) ? data : (data as { tasks?: unknown })?.tasks;
  if (!Array.isArray(rawTasks)) return null;
  const tasks = rawTasks.map(toTask).filter((t): t is Task => t !== null);
  const rawDays = Array.isArray(data) ? [] : (data as { clearDays?: unknown }).clearDays;
  const clearDays = Array.isArray(rawDays) ? rawDays.filter((d): d is string => /^\d{4}-\d{2}-\d{2}$/.test(String(d))) : [];
  return { tasks, clearDays };
}

function prune(s: State): State {
  const cutoff = addDays(startOfDay(), -KEEP_DONE_DAYS);
  return {
    tasks: s.tasks.filter((t) => !t.done || (t.doneAt ?? 0) >= cutoff),
    clearDays: s.clearDays.slice(-KEEP_CLEAR_DAYS),
  };
}

// ---- A tiny external store backed by localStorage (offline, no account) ----

let state: State | null = null;
let saveFailed = false;
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = window.localStorage.getItem(KEY) ?? window.localStorage.getItem(EARLIER_KEYS[0]) ?? window.localStorage.getItem(EARLIER_KEYS[1]);
    return raw ? prune(parseState(JSON.parse(raw)) ?? EMPTY) : EMPTY;
  } catch {
    return EMPTY;
  }
}

const emit = () => listeners.forEach((l) => l());

export const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        state = load();
        emit();
      }
    };
    window.addEventListener("storage", onStorage); // keep other tabs in sync
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot(): State | null {
    if (state === null) state = load();
    return state;
  },
  getServerSnapshot(): State | null {
    return null; // the server has no storage: render the skeleton
  },
  get(): State {
    return store.getSnapshot() ?? EMPTY;
  },
  set(next: State) {
    state = next;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      saveFailed = false;
    } catch {
      saveFailed = true;
    }
    emit();
  },
  update(fn: (prev: State) => State) {
    store.set(fn(store.get()));
  },
  get saveFailed() {
    return saveFailed;
  },
};

// ---- "Today" as a client-only store, so the server never reads the clock ----

let today: number | null = null;

export const dayStore = {
  subscribe(listener: () => void) {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      const next = startOfDay();
      if (next !== today) {
        today = next;
        listener();
      }
    };
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60_000); // catches midnight while the tab is open
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.clearInterval(timer);
    };
  },
  getSnapshot(): number {
    if (today === null) today = startOfDay();
    return today;
  },
  getServerSnapshot(): number {
    return 0;
  },
};
