import { addDays, nextWeekday } from "./dates";

export type Repeat = "daily" | "weekdays" | "weekly";

export type Parsed = {
  text: string;
  due: number | null; // local midnight, or null for "today, no date"
  someday: boolean;
  repeat: Repeat | null;
  tags: string[];
};

// Short forms that are also everyday words ("sun", "sat", "wed") are left out on purpose,
// so "Buy sun cream" never gets scheduled for Sunday.
const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  monday: 1, mon: 1,
  tuesday: 2, tue: 2, tues: 2,
  wednesday: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5,
  saturday: 6,
};
const DAY = `(${Object.keys(WEEKDAYS).sort((a, b) => b.length - a.length).join("|")})`;

type Rule = { re: RegExp; apply: (m: RegExpMatchArray, today: number, out: Parsed) => void };

const REPEAT_RULES: Rule[] = [
  { re: /\b(every\s*day|daily)\b/i, apply: (_m, t, o) => ((o.repeat = "daily"), (o.due = t)) },
  { re: /\b(every\s*weekday|weekdays)\b/i, apply: (_m, t, o) => ((o.repeat = "weekdays"), (o.due = nextWorkday(t, true))) },
  {
    re: new RegExp(`\\bevery\\s+${DAY}\\b`, "i"),
    apply: (m, t, o) => ((o.repeat = "weekly"), (o.due = nextWeekday(t, WEEKDAYS[m[1].toLowerCase()], true))),
  },
  { re: /\bweekly\b/i, apply: (_m, t, o) => ((o.repeat = "weekly"), (o.due = t)) },
];

const DATE_RULES: Rule[] = [
  { re: /\b(today|tonight)\b/i, apply: (_m, t, o) => (o.due = t) },
  { re: /\b(tomorrow|tmrw|tmr)\b/i, apply: (_m, t, o) => (o.due = addDays(t, 1)) },
  { re: /\bnext\s+week\b/i, apply: (_m, t, o) => (o.due = nextWeekday(t, 1, false)) },
  {
    re: /\bin\s+(\d{1,3})\s+(days?|weeks?)\b/i,
    apply: (m, t, o) => (o.due = addDays(t, Number(m[1]) * (m[2].toLowerCase().startsWith("w") ? 7 : 1))),
  },
  {
    re: new RegExp(`\\bnext\\s+${DAY}\\b`, "i"),
    apply: (m, t, o) => (o.due = nextWeekday(t, WEEKDAYS[m[1].toLowerCase()], false)),
  },
  {
    re: new RegExp(`\\b(?:on\\s+)?${DAY}\\b`, "i"),
    apply: (m, t, o) => (o.due = nextWeekday(t, WEEKDAYS[m[1].toLowerCase()], true)),
  },
  { re: /\b(later|someday)\b/i, apply: (_m, _t, o) => (o.someday = true) },
];

function nextWorkday(today: number, includeToday: boolean): number {
  let d = includeToday ? today : addDays(today, 1);
  while ([0, 6].includes(new Date(d).getDay())) d = addDays(d, 1);
  return d;
}

/** When a repeating task is completed, when should the next one be due? */
export function nextDue(repeat: Repeat, due: number | null, today: number): number {
  if (repeat === "daily") return addDays(today, 1);
  if (repeat === "weekdays") return nextWorkday(today, false);
  let next = due ?? today;
  while (next <= today) next = addDays(next, 7);
  return next;
}

/**
 * "Pay rent every fri #home" -> { text: "Pay rent", due: <next Friday>, repeat: "weekly", tags: ["home"] }
 * Only the first date phrase is used; everything recognised is removed from the text.
 */
export function parseInput(raw: string, today: number): Parsed {
  let text = raw.trim().replace(/\s+/g, " ");
  const out: Parsed = { text: "", due: null, someday: false, repeat: null, tags: [] };

  text = text.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, (_all, lead: string, tag: string) => {
    const t = tag.toLowerCase();
    if (!out.tags.includes(t)) out.tags.push(t);
    return lead;
  });

  const applyFirst = (rules: Rule[]) => {
    for (const rule of rules) {
      const m = text.match(rule.re);
      if (m) {
        rule.apply(m, today, out);
        text = text.replace(rule.re, " ");
        return;
      }
    }
  };
  applyFirst(REPEAT_RULES);
  if (!out.repeat) applyFirst(DATE_RULES); // a repeat already sets the first due date

  const cleaned = text
    .replace(/\s+/g, " ")
    .replace(/^[\s:,;\-–—]+|[\s:,;\-–—]+$/g, "") // "Today: finish report" -> "finish report"
    .trim();
  out.text = cleaned || raw.trim();
  if (out.due !== null && out.due <= today && !out.repeat) out.due = null; // "today" is the default
  return out;
}
