"use client";

import { useRef, useState } from "react";
import { AppSky, ChipLine, read } from "./bits";
import { Glyph } from "../app/clairday/glyph";

/**
 * The two Apple Intelligence features the page shows, each on its own: the screen box (drag over
 * an email and the task is drafted) and the brain dump (paste a paragraph, get the tasks). The
 * page can't run the model, so the drafts are the lines the app wrote for these same words
 * (macOS 26.7, 2026-12-27; run it again if the samples change), and the parser reads them as in
 * the app. A description typed into "Not right?" becomes the task, which is what the app does without Apple Intelligence.
 * Lines are parsed in event handlers only: the parser makes ids, which can't run in a prerender.
 */

const DAY = new Date(2026, 11, 2).getTime(); // the page's Wednesday
const NOW = DAY + (10 * 60 + 42) * 60000;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Draft = { text: string; chips: string[]; context: string; keep: boolean };
const draftOf = (line: string, context = ""): Draft => {
  const r = read(line, DAY, NOW);
  return { text: r.text, chips: r.chips, context, keep: true };
};

type Rect = { x: number; y: number; w: number; h: number };
type Phase = "idle" | "boxing" | "reading" | "ready" | "added";

export function ScreenBox() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [rect, setRect] = useState<Rect | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [words, setWords] = useState("");
  const [said, setSaid] = useState("");
  const screen = useRef<HTMLDivElement>(null);
  const mail = useRef<HTMLElement>(null);
  const from = useRef<{ x: number; y: number } | null>(null);

  const within = (e: React.PointerEvent) => {
    const b = screen.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(b.width, e.clientX - b.left)), y: Math.max(0, Math.min(b.height, e.clientY - b.top)) };
  };

  const take = (r: Rect) => {
    setRect(r);
    setPhase("reading");
    setSaid("Reading the screenshot.");
    setTimeout(() => {
      const d = draftOf("Send contract to Ana by Friday", "Ana Lima");
      setDraft(d);
      setPhase("ready");
      setSaid(`Drafted: ${d.text}, due Friday.`);
    }, still() ? 300 : 1100);
  };

  const boxTheEmail = () => {
    const s = screen.current!.getBoundingClientRect();
    const m = mail.current!.getBoundingClientRect();
    take({ x: m.left - s.left - 6, y: m.top - s.top - 6, w: m.width + 12, h: m.height + 12 });
  };

  const reset = () => {
    setPhase("idle");
    setRect(null);
    setDraft(null);
    setWords("");
    setSaid("");
  };

  const describe = (e: React.FormEvent) => {
    e.preventDefault();
    const line = words.trim();
    if (!line) return;
    setWords("");
    setPhase("reading");
    setSaid("Reading it again.");
    setTimeout(() => {
      const d = draftOf(line);
      setDraft(d);
      setPhase("ready");
      setSaid(`Drafted: ${d.text}.`);
    }, still() ? 200 : 700);
  };

  const add = () => {
    setPhase("added");
    setSaid(`Added: ${draft?.text}.`);
  };

  return (
    <div className="sb" role="group" aria-label="The screen box in Clairday">
      <div
        ref={screen}
        className={`sb-screen is-${phase}`}
        onPointerDown={(e) => {
          if (phase !== "idle" || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = within(e);
          setRect({ ...from.current, w: 0, h: 0 });
          setPhase("boxing");
        }}
        onPointerMove={(e) => {
          if (phase !== "boxing" || !from.current) return;
          const p = within(e), a = from.current;
          setRect({ x: Math.min(a.x, p.x), y: Math.min(a.y, p.y), w: Math.abs(p.x - a.x), h: Math.abs(p.y - a.y) });
        }}
        onPointerUp={() => {
          if (phase !== "boxing") return;
          from.current = null;
          // A click (or a tap) takes the email, as a click takes the window under the pointer.
          if (rect && rect.w > 40 && rect.h > 24) take(rect);
          else boxTheEmail();
        }}
        onPointerCancel={() => { if (phase === "boxing") reset(); }}
      >
        <article ref={mail} className="sb-mail" aria-label="A sample email">
          <header>
            <b>Ana Lima</b>
            <span>Board pack</span>
          </header>
          <p>Hi! Thanks for going through the numbers with me.</p>
          <p>Could you send me the signed contract by Friday? Legal wants it before the board meets.</p>
          <p className="sb-sign">Ana</p>
        </article>
        {rect && <div className="sb-box" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} aria-hidden="true" />}
        {phase === "idle" && <p className="sb-hint" aria-hidden="true">Drag a box over the email</p>}
      </div>

      {phase === "idle" || phase === "boxing" ? (
        <button type="button" className="sb-go" onClick={boxTheEmail}>
          Box the email <kbd>⌃</kbd><kbd>⇧</kbd><kbd>C</kbd>
        </button>
      ) : (
        <div className="sb-panel panel-pop">
          <PanelTop />
          {phase === "reading" && (
            <p className="sb-reading"><span className="sb-spin" aria-hidden="true" />Reading the screenshot…</p>
          )}
          {phase === "ready" && draft && (
            <>
              <div className="sb-shot">
                <span className="sb-thumb" aria-hidden="true"><i /><i /><i /></span>
                The screenshot goes in the description
              </div>
              <div className="sb-draft">
                <span className="sb-title">{draft.text}</span>
                <ChipLine chips={draft.chips} />
                {draft.context && <p className="sb-context">{draft.context}</p>}
              </div>
              <form className="sb-describe" onSubmit={describe}>
                <Glyph name="note" size={14} />
                <input
                  value={words}
                  onChange={(e) => setWords(e.target.value)}
                  placeholder="Not right? Describe the task and press Return"
                  aria-label="Describe the task"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="done"
                />
              </form>
              <div className="sb-foot">
                <span className="sb-ai">Read on this Mac with Apple Intelligence</span>
                <button type="button" className="sb-cancel" onClick={reset}>Cancel</button>
                <button type="button" className="sb-add" onClick={add}>Add task</button>
              </div>
            </>
          )}
          {phase === "added" && draft && (
            <div className="sb-done">
              <span className="sb-check" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 8.4 6.8 11 12 5.4" /></svg></span>
              <span>Added <b>{draft.text}</b></span>
              <button type="button" className="sb-cancel" onClick={reset}>Box it again</button>
            </div>
          )}
        </div>
      )}
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  );
}

/** The panel's own top, as in the app: the input lies on the sky, with the sun beside the time. */
function PanelTop({ children }: { children?: React.ReactNode }) {
  return (
    <AppSky className={`panel-sky${children ? " is-typing" : ""}`}>
      <div className="panel-field" aria-hidden={children ? undefined : true}>
        <span className="plus" aria-hidden="true"><Glyph name="plus" size={18} width={1.6} /></span>
        {children ?? <><span className="panel-idle">Add a task, or / to search</span><span className="panel-clock">10:42 AM</span></>}
      </div>
    </AppSky>
  );
}

const PASTED =
  "Thanks for the call today. Could you send the signed contract by Friday? The venue also needs a final head count before Monday so they can order food. And let’s book the caterer next week.";

export function BrainDump() {
  const [phase, setPhase] = useState<"idle" | "reading" | "ready" | "added">("idle");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [said, setSaid] = useState("");
  const kept = drafts.filter((d) => d.keep);

  const paste = () => {
    setPhase("reading");
    setSaid("Reading what you pasted.");
    setTimeout(() => {
      setDrafts([
        draftOf("Send contract by Friday"),
        draftOf("Final head count before Monday"),
        draftOf("Book caterer next week"),
      ]);
      setPhase("ready");
      setSaid("Three tasks drafted.");
    }, still() ? 300 : 1200);
  };

  const add = () => {
    setPhase("added");
    setSaid(`Added ${kept.length} ${kept.length === 1 ? "task" : "tasks"}.`);
  };

  return (
    <div className="bd" role="group" aria-label="Pasting a paragraph into Clairday">
      <PanelTop>{phase === "idle" || phase === "added" ? undefined : <span className="bd-pasted">{PASTED}</span>}</PanelTop>

      {phase === "idle" && (
        <div className="bd-start">
          <button type="button" className="sb-go" onClick={paste}>
            Paste an email <kbd>⌘</kbd><kbd>V</kbd>
          </button>
        </div>
      )}
      {phase === "reading" && <p className="sb-reading"><span className="sb-spin" aria-hidden="true" />Reading…</p>}
      {phase === "ready" && (
        <>
          <ul className="bd-list">
            {drafts.map((d, i) => (
              <li key={d.text} className={d.keep ? undefined : "is-out"} style={{ "--i": i } as React.CSSProperties}>
                <input
                  type="checkbox"
                  checked={d.keep}
                  onChange={() => setDrafts((all) => all.map((x, j) => (j === i ? { ...x, keep: !x.keep } : x)))}
                  aria-label={d.keep ? `Leave out ${d.text}` : `Keep ${d.text}`}
                />
                <span className="bd-row">
                  <span className="sb-title">{d.text}</span>
                  <ChipLine chips={d.chips} />
                  {d.context && <span className="sb-context">{d.context}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="sb-foot">
            <span className="sb-ai">Read on this Mac with Apple Intelligence</span>
            <button type="button" className="sb-cancel" onClick={() => { setPhase("idle"); setSaid(""); }}>Cancel</button>
            <button type="button" className="sb-add" onClick={add} disabled={kept.length === 0}>
              {kept.length <= 1 ? "Add task" : `Add ${kept.length} tasks`}
            </button>
          </div>
        </>
      )}
      {phase === "added" && (
        <div className="sb-done">
          <span className="sb-check" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 8.4 6.8 11 12 5.4" /></svg></span>
          <span>Added {kept.length} {kept.length === 1 ? "task" : "tasks"}. One ⌘Z takes them all back.</span>
          <button type="button" className="sb-cancel" onClick={() => { setPhase("idle"); setSaid(""); }}>Paste it again</button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  );
}
