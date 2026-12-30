"use client";
import { useEffect, useRef, useState } from "react";
import { Sky } from "./horizon";
import { Glyph, Mark } from "./glyph";
import { Check } from "./parts";
import { clock, clockOf, dueText } from "./theme";
import { skyStyle, surface, useClair } from "./world";
import type { Task } from "../model";

const mmss = (n: number) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
function facts(t: Task, day: number) {
  return [t.deadline && dueText(t.deadline, day).text, t.time && clockOf(t.time), t.steps.length > 0 && `${t.steps.filter((x) => x.done).length} of ${t.steps.length} steps`].filter(Boolean);
}

/** The MacBook notch. At rest it's just a notch; rest the pointer on it and it opens to the task
 *  you're on. While you focus, a line of light runs round its edge and counts down. */
export function Notch() {
  const w = useClair();
  const { s } = w;
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const on = s.focus > 0,
    t = ((on || s.over) && w.target) || w.current,
    step = t?.steps.find((x) => !x.done);
  const mode = !s.notch ? "rest" : s.over && w.target ? "over" : open ? "open" : w.flash ? "flash" : "rest";
  const size = { rest: [184, 32, 9], flash: [290, 62, 18], open: [372, t && step ? 108 : 88, 22], over: [372, 104, 22] }[mode];
  const [width, h, r] = size;
  const hover = (next: boolean) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), next ? 120 : 260);
  };
  const path = `M1 0V${h - r}Q1 ${h - 1} ${r} ${h - 1}H${width - r}Q${width - 1} ${h - 1} ${width - 1} ${h - r}V0`;
  return (
    <div
      className={"notch " + mode + (on || s.over ? " lit" : "")}
      style={{ width, height: h, borderRadius: `0 0 ${r}px ${r}px`, "--glow": w.sky.glow } as React.CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && hover(false)}
    >
      {mode === "rest" && (
        <button className="notchhit" aria-label="Show the task you’re on" onClick={() => s.notch && setOpen(true)} />
      )}
      {s.notch && (on || s.over) && (
        <svg className="light" width={width} height={h} aria-hidden key={mode}>
          <path d={path} pathLength="1" strokeDasharray={`${s.over ? 1 : s.focus / s.total} 2`} />
        </svg>
      )}
      {mode === "flash" && w.flash && (
        <div className="notchnote" role="status">
          {w.flash.kind === "done" ? (
            <>
              <Check done label="Done" onClick={() => {}} />
              <s>{w.flash.text}</s>
            </>
          ) : (
            <>
              {w.flash.kind === "added" ? <em><Glyph name="plus" size={10} width={3.4} /></em> : <Mark size={15} />}
              <b>{w.flash.text}</b>
              {w.flash.detail}
            </>
          )}
        </div>
      )}
      {(mode === "open" || mode === "over") && (
        <div className="notchopen">
          <div className="notchtop">
            <Mark size={16} />
            <span>{on ? <><b>{mmss(w.left)}</b> of {s.length} min</> : `${w.today.length} left`}</span>
          </div>
          {mode === "over" && w.target ? (
            <>
              <p className="notchsays">
                <b>{s.length} min</b> on {w.target.text}
              </p>
              <div className="notchacts">
                <button className="go" onClick={() => w.complete(s.target)}>Done</button>
                <button onClick={() => w.moreFocus(5)}>5 more</button>
              </div>
            </>
          ) : t ? (
            <>
              <div className="notchtask">
                <Check done={w.lingering.includes(t.id)} hot label={"Complete " + t.text} onClick={() => w.complete(t.id)} />
                <b>{t.text}</b>
                {on ? (
                  <>
                    <button onClick={() => w.moreFocus(5)}>+5</button>
                    <button onClick={w.stopFocus}>Stop</button>
                  </>
                ) : (
                  <>
                    <button className="go" onClick={() => w.startFocus(t.id)}>Focus</button>
                    <button className="bare" title="Not now" aria-label="Not now" onClick={() => w.notNow(t.id)}><Glyph name="skip" size={14} /></button>
                    <button className="bare" title="Back in an hour" aria-label="Back in an hour" onClick={() => w.patch(t.id, { aside: w.now + 3600000 })}><Glyph name="clock" size={14} /></button>
                  </>
                )}
              </div>
              <small>
                <b>{on ? "Until " + clock(w.now + w.left * 1000) : t.doing ? "Now" : "Up next"}</b>
                {facts(t, w.day).map((x) => " · " + x)}
              </small>
              {step && (
                <button className="notchstep" onClick={() => w.nextStep(t.id)}>
                  <i />
                  {step.text}
                </button>
              )}
            </>
          ) : (
            <p className="notchsays"><b>Clear day.</b></p>
          )}
        </div>
      )}
    </div>
  );
}

/** The Now pill: a thin tab at the screen's edge that slides out when the pointer reaches it. */
export function Pill() {
  const w = useClair();
  const { s } = w;
  const [out, setOut] = useState(false);
  const [card, setCard] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const on = s.focus > 0,
    t = (on && w.target) || w.current;
  if (!s.pill || !t) return null;
  const hover = (next: boolean) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setOut(next);
      if (!next) setCard(false);
    }, next ? 60 : 600);
  };
  const left = t.steps.filter((x) => !x.done).length;
  return (
    <div
      className={surface(w, "pill" + (out ? " out" : ""))}
      style={skyStyle(w)}
      onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && hover(false)}
    >
      {card && out && (
        <div className="pillcard">
          <Sky className="cardsky">
            <small>{t.doing ? "Doing" : "Up next"}</small>
            <h4>{t.text}</h4>
          </Sky>
          {t.deadline && <p><Glyph name="flag" size={14} />{dueText(t.deadline, w.day).text.replace("due", "Due")}</p>}
          {t.time && <p><Glyph name="bell" size={14} />{clockOf(t.time)}</p>}
          {t.tags.length > 0 && <p><Glyph name="hash" size={14} />{t.tags.map((x) => "#" + x).join(" ")}</p>}
          {t.notes && <p className="pnotes">{t.notes}</p>}
          {t.steps.length > 0 && <h5>Steps <span>{t.steps.length - left} of {t.steps.length}</span></h5>}
          {t.steps.map((x, i) => (
            <button key={i} className={"pstep" + (x.done ? " on" : "")} onClick={() => w.patch(t.id, { steps: t.steps.map((y) => (y === x ? { ...y, done: !y.done } : y)) })}>
              <i>{x.done && <Glyph name="check" size={9} width={3.4} />}</i>
              {x.text}
            </button>
          ))}
          <button className="plink" onClick={() => { w.open("Clairday"); w.setDetails(t.id); setCard(false); }}>
            Open details <Glyph name="out" size={12} />
          </button>
        </div>
      )}
      <div className="pillbar" onClick={() => (out ? setCard(!card) : setOut(true))}>
        <Check done={w.lingering.includes(t.id)} hot label={"Complete " + t.text} onClick={() => (out ? w.complete(t.id) : setOut(true))} />
        <b>{on ? mmss(w.left) : t.doing ? "Now" : "Next"}</b>
        <span>{t.text}</span>
        <div onClick={(e) => e.stopPropagation()}>
          {on ? (
            <button className="soft" onClick={w.stopFocus}>Stop</button>
          ) : (
            <>
              <button className="ib" title="Focus" aria-label="Focus" onClick={() => w.startFocus(t.id)}><Glyph name="play" size={12} /></button>
              <button className="ib" title="Not now" aria-label="Not now" onClick={() => w.notNow(t.id)}><Glyph name="skip" size={14} /></button>
              <button className="ib" title="Back in an hour" aria-label="Back in an hour" onClick={() => w.patch(t.id, { aside: w.now + 3600000 })}><Glyph name="clock" size={14} /></button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
