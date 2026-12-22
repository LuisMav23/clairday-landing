import { daysBetween } from "../../../lib/dates";

/** The Mac app's sky (ClearRules/SkyPalette.swift): five stages, two colours each, plus the
 *  stage's light for black backgrounds. Minutes are minutes after midnight. */
export type Stage = "dawn" | "morning" | "afternoon" | "sunset" | "evening";
const STAGES: { name: Stage; start: number; top: number; bottom: number; glow: string }[] = [
  { name: "dawn", start: 300, top: 0xf3ebf3, bottom: 0xfdf0e5, glow: "#F7B2BD" },
  { name: "morning", start: 480, top: 0xfcf8f3, bottom: 0xeff5f8, glow: "#FFD48F" },
  { name: "afternoon", start: 720, top: 0xeff5f8, bottom: 0xe5eff6, glow: "#93CDF2" },
  { name: "sunset", start: 1020, top: 0xfdf2e5, bottom: 0xfbead7, glow: "#FF9E63" },
  { name: "evening", start: 1140, top: 0x302940, bottom: 0x282433, glow: "#BBA8F7" },
];
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");
function mix(a: number, b: number, t: number) {
  return [16, 8, 0].reduce((out, shift) => {
    const x = (a >> shift) & 255,
      y = (b >> shift) & 255;
    return out | (Math.round(x + (y - x) * t) << shift);
  }, 0);
}
export function skyAt(now: number) {
  const d = new Date(now),
    minute = d.getHours() * 60 + d.getMinutes();
  const at = STAGES.findLastIndex((s) => s.start <= minute);
  const stage = STAGES[at < 0 ? 4 : at];
  const next = STAGES[at + 1];
  const left = at >= 0 && next ? next.start - minute : 99;
  // Daytime stages blend over their last 30 minutes; into the evening it switches at once.
  const t = left < 30 && next.name !== "evening" ? (30 - left) / 30 : 0;
  return {
    stage: stage.name,
    glow: stage.glow,
    dark: stage.name === "evening",
    top: hex(t ? mix(stage.top, next.top, t) : stage.top),
    bottom: hex(t ? mix(stage.bottom, next.bottom, t) : stage.bottom),
  };
}

/** Theme.tagTint: a stable hash (FNV-1a) picks one of six quiet hues, [light, dark]. */
const HUES = [
  ["#5B8DB8", "#8DB6DB"],
  ["#5E9E80", "#8CC7A8"],
  ["#9277B8", "#B8A3DB"],
  ["#B8708F", "#DB9DB8"],
  ["#A8913F", "#D4BE73"],
  ["#4E9AA3", "#83C4CC"],
];
export function tagTint(name: string, dark: boolean) {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(name.toLowerCase())) h = Math.imul(h ^ b, 16777619) >>> 0;
  return HUES[h % 6][dark ? 1 : 0];
}

export const clock = (n: number) =>
  new Date(n).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export function clockOf(time: string) {
  const [h, m] = time.split(":");
  return (+h % 12 || 12) + ":" + m + (+h >= 12 ? " PM" : " AM");
}
export const longDate = (d: number) =>
  new Date(d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
export const span = (min: number) =>
  min < 60 ? min + " min" : Math.floor(min / 60) + " hr" + (min % 60 >= 5 ? " " + (min % 60) + " min" : "");

/** A day as the app names it: Today, Tomorrow, Friday, then Dec 24 or Jan 1, 2027. */
export function dayName(d: number, today: number) {
  const n = daysBetween(today, d);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n > 1 && n < 7) return new Date(d).toLocaleDateString("en-US", { weekday: "long" });
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(new Date(d).getFullYear() === new Date(today).getFullYear() ? {} : { year: "numeric" }),
  });
}
/** "due Fri", "due today" (urgent), "due Dec 24". */
export function dueText(key: string, today: number) {
  const d = new Date(key + "T00:00").getTime(),
    n = daysBetween(today, d);
  const label =
    n <= 0
      ? "today"
      : n === 1
        ? "tomorrow"
        : n < 7
          ? new Date(d).toLocaleDateString("en-US", { weekday: "short" })
          : dayName(d, today);
  return { text: "due " + label, urgent: n <= 0 };
}
