// Day math in local time. Days are represented by the timestamp of their local midnight.

export function startOfDay(t: number | Date = new Date()): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** DST-safe: moves by calendar days, not by 24h. */
export function addDays(day: number, n: number): number {
  const d = new Date(day);
  d.setDate(d.getDate() + n);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function daysBetween(from: number, to: number): number {
  return Math.round((to - from) / 86_400_000);
}

export function weekdayOf(day: number): number {
  return new Date(day).getDay(); // 0 = Sunday
}

/** Next date that falls on `weekday`, counting today when `includeToday` is set. */
export function nextWeekday(today: number, weekday: number, includeToday: boolean): number {
  let diff = (weekday - weekdayOf(today) + 7) % 7;
  if (diff === 0 && !includeToday) diff = 7;
  return addDays(today, diff);
}

export function dayKey(day: number): string {
  const d = new Date(day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const fmtWeekday = new Intl.DateTimeFormat(undefined, { weekday: "long" });
const fmtShortWeekday = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const fmtDate = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });

/** "Today", "Tomorrow", "Friday", "Yesterday", "Mon", "Thu, Dec 10" */
export function dueLabel(due: number, today: number): string {
  const diff = daysBetween(today, due);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return fmtWeekday.format(due);
  if (diff < -1 && diff > -7) return fmtShortWeekday.format(due);
  return fmtDate.format(due);
}
