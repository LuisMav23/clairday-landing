import { daysBetween } from "../../../lib/dates";

/** The Mac app's sky (ClearRules/SkyPalette.swift and App/Shared/BrandLight.swift): five stages. Each has
 *  the three colours over the horizon, the sun's two, the colour its charts take, the hue of the page's
 *  quiet fills, and the light it gives on black. Minutes are minutes after midnight. */
export type Stage = "dawn" | "morning" | "afternoon" | "sunset" | "evening";
type Light = { name: Stage; start: number; tile: [number, number, number]; sun: [number, number]; tint: string; shade: string; glow: string };
const STAGES: Light[] = [
  { name: "dawn", start: 300, tile: [0xcdbde6, 0xf3c3c2, 0xffc08f], sun: [0xf98b50, 0xd24e10], tint: "#8b74c4", shade: "152 124 102", glow: "#F7B2BD" },
  { name: "morning", start: 480, tile: [0xa9d3ee, 0xe3edea, 0xffe3ae], sun: [0xf98b50, 0xd24e10], tint: "#4a8dbb", shade: "130 143 149", glow: "#FFD48F" },
  { name: "afternoon", start: 720, tile: [0x6fb2e2, 0xa6d2ee, 0xddeff5], sun: [0xf98b50, 0xd24e10], tint: "#2f7fb8", shade: "112 133 148", glow: "#93CDF2" },
  { name: "sunset", start: 1020, tile: [0xf08a62, 0xfbb278, 0xffdc9c], sun: [0xee6a2e, 0xbc3d06], tint: "#c98a3c", shade: "151 115 76", glow: "#FF9E63" },
  { name: "evening", start: 1140, tile: [0x2b2346, 0x533c6c, 0xc97262], sun: [0xffe3b5, 0xffb877], tint: "#bba8f7", shade: "255 255 255", glow: "#BBA8F7" },
];
const PAGE = { light: 0xfffefc, dark: 0x302940 };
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
  const dark = stage.name === "evening";
  const tile = stage.tile.map((c, i) => (t ? mix(c, next.tile[i], t) : c));
  const page = dark ? PAGE.dark : PAGE.light;
  return {
    stage: stage.name,
    glow: stage.glow,
    dark,
    page: hex(page),
    tile: `linear-gradient(${tile.map(hex).join(", ")})`,
    sun: `linear-gradient(${stage.sun.map(hex).join(", ")})`,
    tint: stage.tint,
    fill: `rgb(${stage.shade} / ${dark ? 0.06 : 0.1})`,
    // Up next, Doing and the Now pill: the page with a little of the sky in it.
    hero: `linear-gradient(90deg, ${hex(mix(page, tile[2], dark ? 0.12 : 0.4))}, ${dark ? "#3d3451" : hex(mix(page, tile[1], 0.4))})`,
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
