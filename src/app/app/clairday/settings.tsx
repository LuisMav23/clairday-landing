"use client";
import { useState } from "react";
import { cue } from "../../site/sound";
import { WeatherMoon } from "jiggicons-react";
import type { Session } from "../model";
import { Glyph, type GlyphName } from "./glyph";
import { skyStyle, surface, useClair } from "./world";

const PANES: [string, GlyphName, string][] = [
  ["General", "gear", "#8E8E93"],
  ["Shortcuts", "keyboard", "#5E5CE6"],
  ["Glances", "eye", "#C644E0"],
  ["Workday", "moon", "#F68B2B"],
  ["Sound", "speaker", "#FF3754"],
  ["AI apps", "sparkles", "#19BACE"],
];
type Switch = { [K in keyof Session]: Session[K] extends boolean ? K : never }[keyof Session];

export function SettingsWindow() {
  const w = useClair();
  const { s } = w;
  const [pane, setPane] = useState("General");
  const row = (name: string, note: string, control: React.ReactNode) => (
    <div className="srow">
      <div>
        {name}
        {note && <small>{note}</small>}
      </div>
      {control}
    </div>
  );
  const flip = (key: Switch, name: string, note = "") =>
    row(name, note, <input type="checkbox" role="switch" aria-label={name} checked={s[key]} onChange={() => w.change({ [key]: !s[key] })} />);
  const side = (name: string, icon: GlyphName, color: string) => (
    <button key={name} aria-pressed={pane === name} onClick={() => setPane(name)}>
      <i style={{ background: color }}>
        <Glyph name={icon} size={13} width={2} />
      </i>
      {name}
    </button>
  );
  const [, icon, color] = PANES.find(([x]) => x === pane) || ["About", "info", "#2994EB"];
  return (
    <div className={surface(w, "settings")} style={skyStyle(w)}>
      <div className="sside">
        <div className="card">{PANES.map((p) => side(...p))}</div>
        <div className="card">{side("About", "info", "#2994EB")}</div>
      </div>
      <div className="card spane" key={pane}>
        <h3>
          <i style={{ background: color }}>
            <Glyph name={icon as GlyphName} size={15} width={2} />
          </i>
          {pane}
        </h3>
        {pane === "General" && (
          <>
            <div className="sgroup">
              {flip("sky", "Sky background", "Clairday takes the colour of the sky, from dawn to evening, and goes dark at 7 PM.")}
              {flip("weather", "Weather in the sky", "Shows the weather beside the date.")}
            </div>
            <h6>MaybeOS</h6>
            <div className="sgroup">
              {flip("dark", "Dark appearance")}
              {row("Wallpaper", "", <button className="soft" onClick={() => w.change({ wall: (s.wall + 1) % 3 })}>Change</button>)}
            </div>
          </>
        )}
        {pane === "Shortcuts" && (
          <div className="sgroup">
            {row("Quick Entry", "Opens from any app. Hold it to peek at today.",
              <select aria-label="Quick Entry shortcut" value={s.shortcut} onChange={(e) => w.change({ shortcut: e.target.value })}>
                <option value="Space">⌃⇧Space</option>
                <option value="KeyQ">⌃⇧Q</option>
              </select>)}
            {row("Every shortcut", "", <button className="soft" onClick={() => w.setSheet("Shortcuts")}>Show</button>)}
          </div>
        )}
        {pane === "Glances" && (
          <div className="sgroup">
            {flip("pill", "Pill", "The task you’re on, tucked into the side of the screen. Move the pointer to the edge and it slides in.")}
            {flip("notch", "Focus notch", "Rest the pointer on the notch for the task you’re on and a Focus button. While you focus, a line of light around it counts down.")}
            {flip("fast", "Quick focus, for this demo", "Runs a focus session in 20 seconds.")}
          </div>
        )}
        {pane === "Workday" && (
          <div className="sgroup">
            {row("End of workday", "Your day counts down to it. Later tasks go under Tonight.",
              <select aria-label="End of workday" value={s.workEnd} onChange={(e) => w.change({ workEnd: +e.target.value })}>
                {[15, 16, 17, 18, 19, 20, 21].map((n) => <option key={n} value={n}>{n - 12}:00 PM</option>)}
              </select>)}
          </div>
        )}
        {pane === "Sound" && (
          <div className="sgroup">
            {flip("sound", "Sound", "Adding and finishing have a soft sound. Never on hover.")}
            {row("Preview", "The “Clear day.” sound.", <button className="soft" onClick={() => cue(WeatherMoon.icon, 0.5, true)}><Glyph name="play" size={10} /> Play</button>)}
          </div>
        )}
        {pane === "AI apps" && (
          <div className="sgroup">
            {flip("ai", "Let AI apps use your list", "Claude Code, Cursor and others can read it and take on tasks you assign. Off until you turn it on. Simulated here.")}
            {s.ai && row("Try it", "Adds a task the way an AI app would.",
              <button className="soft" onClick={() => { w.add("Update the README @claude #api", "", "", true); w.say("Claude added a task", true); }}>Add a task</button>)}
          </div>
        )}
        {pane === "About" && (
          <div className="sgroup">
            {row("Version", "", <span>Demo</span>)}
            {row("Your tasks", "In the Mac app they stay on your Mac, with no account. Here they last as long as this tab.", <button className="soft" onClick={() => w.setSheet("Files")}>Export</button>)}
            {row("Icons and sounds", "Jiggicons, by Adrian Abelarde.", null)}
          </div>
        )}
      </div>
    </div>
  );
}
