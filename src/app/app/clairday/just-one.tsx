"use client";
import { useState } from "react";
import { Glyph } from "./glyph";
import { Tag } from "./parts";
import { useClair } from "./world";

/** Just One: one task, and a reason to start it. */
export function JustOne() {
  const w = useClair();
  const ready = w.today.filter((t) => t.aside <= w.now);
  const [at, setAt] = useState(Math.max(0, ready.findIndex((t) => t === w.current)));
  const focusing = w.s.focus > 0 && w.target;
  const t = focusing || ready[at % Math.max(1, ready.length)];
  const step = t?.steps.find((x) => !x.done);
  const close = () => w.setSheet("");
  return (
    <div className="inveil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="justone" role="dialog" aria-label="Just One">
        <div className="onehead">
          <i>
            <Glyph name={focusing ? "timer" : "sparkles"} size={16} />
          </i>
          {focusing ? "In focus" : "Just One"}
          <button className="round" aria-label="Close" onClick={close}>
            <Glyph name="x" size={13} />
          </button>
        </div>
        {!t ? (
          <p>Nothing left for today.</p>
        ) : (
          <>
            <h2>{t.text}</h2>
            <p>
              {t.tags.map((x) => (
                <Tag key={x} name={x} />
              ))}
              {focusing ? `${Math.ceil(w.left / 60)} min left` : t.pin ? "You pinned this one." : t.deadline ? "It has a deadline coming." : "A good place to start."}
            </p>
            {(t.note || step) && (
              <div className="leftoff">
                <span>
                  <Glyph name={t.note ? "bookmark" : "steps"} size={14} />
                  {t.note ? "Where you left off" : "First step"}
                </span>
                {t.note || step?.text}
              </div>
            )}
            {focusing ? (
              <button className="cta wide" onClick={close}>
                Return to focus
              </button>
            ) : (
              <>
                <div className="onego">
                  <button
                    className="cta wide"
                    onClick={() => {
                      w.startFocus(t.id);
                      close();
                    }}
                  >
                    <Glyph name="play" size={13} />
                    Start focus · 25 min
                  </button>
                  <button
                    className="soft"
                    onClick={() => {
                      w.startFocus(t.id, 5);
                      close();
                    }}
                  >
                    <Glyph name="timer" size={15} />
                    Just 5 minutes
                  </button>
                </div>
                <div className="onefoot">
                  <button
                    onClick={() => {
                      close();
                      w.setDetails(t.id);
                    }}
                  >
                    <Glyph name="steps" size={15} />
                    Make it smaller
                  </button>
                  <button onClick={() => setAt(at + 1)} disabled={ready.length < 2}>
                    <Glyph name="shuffle" size={15} />
                    Another task
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
