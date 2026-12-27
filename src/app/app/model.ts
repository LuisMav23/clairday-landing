import { newId } from "../../lib/tasks";
import { parseInput, nextDue } from "../../lib/parse";
import { addDays, startOfDay, dayKey } from "../../lib/dates";
function formatTime(h: string, m = "00", ampm = "") {
  const hour = ampm
    ? (Number(h) % 12) + (/pm/i.test(ampm) ? 12 : 0)
    : Number(h);
  return String(hour).padStart(2, "0") + ":" + m;
}
export function parse(
  raw: string,
  day: number,
  meeting = 10,
  now = day,
  event = "Standup",
  workEnd = 18,
) {
  let time = "",
    deadline = "",
    deadlineTime = "",
    waiting = "",
    owner = "",
    special = 0;
  const pin = /(?:^|\s)!(?=\s|$)/.test(raw);
  const clean = raw
    .replace(/(^|\s)!(?=\s|$)/g, "$1")
    .replace(/\b([ap])\.m\./gi, "$1m")
    .replace(
      /\b(?:by|before) (today|tomorrow|(?:mon|tue|wed|thu|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?)(?: (1[0-2]|0?[1-9])(?::([0-5]\d))? *(am|pm))?\b/i,
      (_, s, h, m, p) => {
        deadline = dayKey(parseInput(s, day).due ?? day);
        if (h) deadlineTime = formatTime(h, m, p);
        return "";
      },
    )
    .replace(/\bafter (?:the )?(.+?)(?=\s+#|$)/i, (all, name) => {
      if (name.toLowerCase() !== event.trim().toLowerCase()) return all;
      time = formatTime(String(meeting + 1));
      return "";
    })
    .replace(
      /\b(?:at )?(1[0-2]|0?[1-9])(?::([0-5]\d))? *(am|pm)\b/i,
      (_, h, m, p) => {
        time = formatTime(h, m, p);
        return "";
      },
    )
    .replace(/(?:\bat |@ *)?\b([01]?\d|2[0-3]):([0-5]\d)\b/, (_, h, m) => {
      time = formatTime(h, m);
      return "";
    })
    .replace(/\bat ([1-9])(?=$|\s+#)/i, (_, h) => {
      time = formatTime(String(+h < 8 ? +h + 12 : +h));
      return "";
    })
    .replace(
      /\s+(?:at |this |in the )?(noon|tonight|morning|evening|afternoon|eod)(?=$|\s+#)/i,
      (_, x) => {
        const times: Record<string, string> = {
          noon: "12:00",
          tonight: "18:00",
          morning: "09:00",
          evening: "18:00",
          afternoon: "14:00",
          eod: formatTime(String(workEnd)),
        };
        time = times[x.toLowerCase()];
        return "";
      },
    )
    .replace(/\bwaiting on (\w+)/i, (_, s) => {
      waiting = s;
      return "";
    })
    .replace(/(^|\s)@(\w+)(?=\s*($|#))/, (_, lead, s) => {
      owner = s;
      return lead;
    })
    .replace(/\b(?:on )?(\d{4}-\d\d-\d\d)\b/, (all, key) => {
      const d = new Date(key + "T00:00");
      if (!Number.isFinite(+d) || dayKey(+d) !== key) return all;
      special = +d;
      return "";
    })
    .replace(/\b(next month|end of month|in a month)\b/i, (_, phrase) => {
      const d = new Date(day);
      d.setMonth(
        d.getMonth() + 1,
        phrase.toLowerCase() === "end of month"
          ? 0
          : phrase.toLowerCase() === "next month"
            ? 1
            : d.getDate(),
      );
      special = +d;
      return "";
    })
    .replace(/\bin (a|one|two|three|\d+) (days?|weeks?)\b/i, (_, n, unit) => {
      const words: Record<string, number> = { a: 1, one: 1, two: 2, three: 3 };
      special = addDays(
        day,
        (words[n.toLowerCase()] || Number(n)) * (/^week/i.test(unit) ? 7 : 1),
      );
      return "";
    })
    .replace(/\b(?:for|this) (?=(?:mon|tue|wed|thu|fri|sat|sun))/i, "")
    .replace(/#(?=\d+\b)/g, "＃");
  const p = parseInput(clean, day);
  p.text = p.text.replaceAll("＃", "#");
  if (special) p.due = special;
  if (
    time &&
    !p.due &&
    !p.someday &&
    !p.repeat &&
    !/\btoday\b/i.test(raw) &&
    time < new Date(now).toTimeString().slice(0, 5)
  )
    p.due = addDays(day, 1);
  return {
    ...p,
    id: newId(),
    time,
    deadline,
    deadlineTime,
    waiting,
    owner,
    notes: "",
    steps: [] as { text: string; done: boolean }[],
    done: 0,
    doing: false,
    pin,
    aside: 0,
    spawnedFrom: "",
    source: "",
    context: "",
    minutes: 0,
    /** "Where you left off": one line to pick the task up from next time. */
    note: "",
  };
}
export type Task = ReturnType<typeof parse>;
export function finish(t: Task, now: number) {
  const done = t.done ? 0 : now;
  const list = [{ ...t, doing: false, done }];
  if (done && t.repeat)
    list.push({
      ...t,
      spawnedFrom: t.id,
      id: newId(),
      done: 0,
      minutes: 0,
      doing: false,
      due: nextDue(t.repeat, t.due, startOfDay(now)),
      steps: t.steps.map((s) => ({ ...s, done: false })),
    });
  return list;
}
/** Made-up history behind today, so the week dots, months and Overview have something to show.
 *  Counts by day key; the same day always gets the same number. */
export function pastDays(day: number, length = 76): Record<string, number> {
  const out: Record<string, number> = {};
  for (let i = 1; i <= length; i++) {
    const d = addDays(day, -i);
    const weekend = [0, 6].includes(new Date(d).getDay());
    const r = (Math.imul(i + 11, 2654435761) >>> 0) / 2 ** 32;
    out[dayKey(d)] = weekend ? (r > 0.8 ? 1 : 0) : r < 0.1 ? 0 : 1 + Math.floor(r * 7);
  }
  return out;
}
export function seed() {
  const day = startOfDay();
  const now = day + 9 * 3600000 + 41 * 60000;
  const make = (raw: string, extra: Partial<Task> = {}): Task => ({
    ...parse(raw, day, 10, now, "Stand-up", 18),
    ...extra,
  });
  const step = (text: string, done = false) => ({ text, done });
  const friday = dayKey(parseInput("friday", addDays(day, 1)).due ?? day);
  const tasks: Task[] = [
    make("Ship v2 #work !", {
      deadline: friday,
      steps: [step("Write release notes", true), step("Bump the version"), step("Tag the build")],
      notes: "Release notes go in the wiki. Don’t forget the changelog before tagging.",
    }),
    make("Reply to Mara about the March invoice #acme"),
    make("Review the launch deck 3pm #work", { due: null }),
    make("Stand-up notes", { repeat: "weekdays", due: day }),
    make("Call Anna tomorrow 4pm #home"),
    make("Review Jun’s pull request tomorrow #api"),
    make("Book dentist", { due: addDays(day, 3) }),
    make("Renew passport", { due: addDays(day, 5) }),
    make("Plan Q1 next month #work"),
    make("Contract waiting on Legal"),
    make("Learn Rust someday"),
    make("Pay the electricity bill #home", { done: day + 9.2 * 3600000 }),
    make("Fix flaky login test #api", { done: day + 8.7 * 3600000, minutes: 25 }),
    make("Send the agenda #work", { done: addDays(day, -1) + 16 * 3600000 }),
    make("Export screenshots #work", { done: addDays(day, -1) + 11 * 3600000 }),
    make("Water the plants #home", { done: addDays(day, -2) + 18 * 3600000 }),
  ];
  return {
    now,
    tasks,
    past: pastDays(day),
    stars: [] as string[],
    history: ["Peach Studio"],
    notes: "Launch ideas\nWhat if the sky changed with your day?\nAsk Mia about the peach",
    mail: [
      "Mara — March invoice",
      "Mia — Artwork approval",
      "Jules — Friday launch",
      "MaybeOS — You have 42 tabs open",
    ],
    files: ["Launch deck.pdf", "Sky study.png", "Brief.txt"],
    reminders: ["Order more peaches", "Book the studio"],
    drafts: {} as Record<string, string>,
    trash: [] as string[],
    workEnd: 18,
    meeting: 10,
    event: "Stand-up",
    dark: false,
    sky: true,
    weather: true,
    sound: true,
    notch: true,
    pill: true,
    wall: 0,
    /** Focus: seconds left on the real clock, out of `total`, standing for `length` minutes. */
    focus: 0,
    total: 0,
    length: 0,
    target: "",
    over: false,
    fast: true,
    shortcut: "Space",
    ai: false,
    backup: [] as Task[],
  };
}
export type Session = ReturnType<typeof seed>;
