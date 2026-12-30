import { Glyph, type GlyphName } from "../app/clairday/glyph";
import { clockOf, dayName, tagTint } from "../app/clairday/theme";
import { parse } from "../app/model";

/**
 * Small pieces the app previews share, drawn like the Mac app's rows. A task's facts are short
 * strings: "due Fri", "#work", or an icon with optional words, "bell:4:00 PM", "repeat:Weekdays", "pin:".
 */

const ICON = /^(pin|repeat|bell|calendar|tray|flag):(.*)$/;

export function Facts({ facts, card = false, className = "facts-line" }: { facts: string[]; card?: boolean; className?: string }) {
  if (!facts.length) return null;
  return (
    <span className={className}>
      {facts.map((f) => {
        // Cards on the board write tags as plain text and repeats as the icon alone.
        if (f[0] === "#" && !card)
          return <span key={f} className="tag" style={{ background: `color-mix(in srgb, ${tagTint(f.slice(1), false)} 18%, transparent)` }}>{f}</span>;
        const m = f.match(ICON);
        if (!m) return <span key={f}>{f}</span>;
        return (
          <span key={f}>
            <Glyph name={m[1] as GlyphName} size={m[1] === "pin" ? 12 : 13} />
            {!(card && m[1] === "repeat") && m[2]}
          </span>
        );
      })}
    </span>
  );
}

/** A task's facts in words, for screen readers. */
export const spoken = (facts: string[]) => facts.map((f) => f.replace(/^pin:$/, "pinned").replace(ICON, "$2")).join(", ");

/**
 * The sky at the top of every Clairday window: the hour's light, with one sun on the horizon where the
 * page begins (App/UI/Horizon.swift in the Mac app). `rise` is how much of the sun is up; it climbs
 * as the day's tasks are ticked. Where it stands and how big it is come from --sun-x and --sun-r.
 */
export function AppSky({ rise = 0.4, className = "", children }: { rise?: number; className?: string; children: React.ReactNode }) {
  return (
    <div className={`asky ${className}`} style={{ "--rise": rise } as React.CSSProperties}>
      <i className="asun" aria-hidden="true" />
      {children}
    </div>
  );
}
/** The app's rule for the sun: low when the day starts, all of its half once everything is done. */
export const sunRise = (done: number, left: number) => 0.4 + (0.6 * done) / Math.max(1, done + left);

export function Tick({ done, label, onClick, className = "tick", tabIndex }: { done: boolean; label: string; onClick: () => void; className?: string; tabIndex?: number }) {
  return (
    <button type="button" className={className} role="checkbox" aria-checked={done} aria-label={label} disabled={done} tabIndex={tabIndex} onClick={onClick}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.4 6.8 11 12 5.4" /></svg>
    </button>
  );
}

/** Reads a typed line with the app's parser. `facts` is what the row says; `chips` what the field shows. */
export function read(text: string, day: number, now: number) {
  const p = parse(text, day, 10, now);
  const chips: string[] = [];
  if (p.someday) chips.push("tray:Someday");
  else if (p.due && p.due > day) chips.push("calendar:" + dayName(p.due, day));
  if (p.time) chips.push("bell:" + clockOf(p.time));
  if (p.repeat) chips.push("repeat:" + { weekdays: "Weekdays", daily: "Daily", weekly: "Weekly" }[p.repeat]);
  if (p.pin) chips.push("pin:Pinned");
  // A deadline ("by fri") is its own chip, as in the app: the flag and the day it's due.
  let due = "";
  if (p.deadline) {
    const [y, m, d] = p.deadline.split("-").map(Number);
    due = dayName(new Date(y, m - 1, d).getTime(), day);
    chips.push("flag:Due " + due);
  }
  const tags = p.tags.map((t) => "#" + t);
  const facts = [...chips.map((c) => c.replace(/^(calendar|tray):/, "").replace("pin:Pinned", "pin:").replace(/^flag:Due (.*)$/, "due $1")), ...tags];
  return { text: p.text, due: p.due, someday: p.someday, today: !p.someday && (!p.due || p.due <= day), chips: [...chips, ...tags], facts };
}

export function ChipLine({ chips }: { chips: string[] }) {
  if (!chips.length) return null;
  return (
    <div className="chips" aria-live="polite">
      {chips.map((c) => {
        const m = c.match(ICON);
        return (
          <span key={c} className="chip">
            {m && <Glyph name={m[1] as GlyphName} size={12} />}
            {m ? m[2] : c}
          </span>
        );
      })}
    </div>
  );
}
