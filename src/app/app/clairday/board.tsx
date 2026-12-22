"use client";
import { useState } from "react";
import { addDays } from "../../../lib/dates";
import type { Task } from "../model";
import { Glyph } from "./glyph";
import { Check, Meta, Seg } from "./parts";
import { useClair } from "./world";

function Card({ t }: { t: Task }) {
  const w = useClair();
  const finishing = w.lingering.includes(t.id),
    sel = w.sel === t.id;
  return (
    <div
      className={"taskcard" + (sel ? " sel" : "") + (t.done || finishing ? " isdone" : "") + (w.fresh === t.id ? " fresh" : "")}
      data-task={t.id}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", t.id);
        w.select(t.id);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        w.select(t.id);
        w.setMenu({ x: e.clientX, y: e.clientY, id: t.id });
      }}
    >
      <Check done={!!t.done || finishing} hot={sel} label={"Complete " + t.text} onClick={() => w.complete(t.id)} />
      <div className="words">
        <button className="title" onClick={() => (sel ? w.openDetails(t.id) : w.select(t.id))}>
          <span className={"strike" + (finishing ? " draw" : t.done ? " drawn" : "")}>{t.text}</span>
        </button>
        <Meta t={t} card showDay={!!t.due && t.due >= addDays(w.day, 7)} />
      </div>
      <button className="ib cardopen" aria-label="Open details" onClick={() => w.openDetails(t.id)}>
        <Glyph name="expand" size={13} />
      </button>
    </div>
  );
}

/** The board: today's work by status, or the days ahead. Also the panel's ⇥ view. */
export function Board() {
  const w = useClair();
  const [over, setOver] = useState("");
  const week = Array.from({ length: 5 }, (_, i) => addDays(w.day, i + 2));
  const on = (d: number) => w.later.filter((t) => !t.waiting && !t.someday && t.due === d);
  const far = w.later.filter((t) => t.waiting || t.someday || !t.due || t.due >= addDays(w.day, 7));
  const columns: { name: string; count: string; tasks: Task[]; empty?: string }[] = w.status
    ? [
        { name: "To do", tasks: w.today.filter((t) => !t.doing), count: "", empty: "Nothing waiting." },
        { name: "Doing", tasks: w.today.filter((t) => t.doing), count: "/3", empty: "Drag a card here to start it." },
        { name: "Done", tasks: w.done, count: "", empty: "What you finish today lands here." },
      ]
    : [
        { name: "Today", tasks: w.today, count: "" },
        { name: "Tomorrow", tasks: on(w.tom), count: "" },
        { name: "This week", tasks: week.flatMap(on), count: "" },
        { name: "Later", tasks: far, count: "" },
      ];
  function drop(e: React.DragEvent, column: number, due?: number) {
    e.preventDefault();
    e.stopPropagation();
    setOver("");
    const id = e.dataTransfer.getData("text/plain");
    if (!w.tasks.some((t) => t.id === id)) return;
    if (w.status) w.moveTo(id, column);
    else w.patch(id, { due: column === 3 ? null : (due ?? addDays(w.day, column)), someday: column === 3, waiting: "", doing: false });
  }
  return (
    <>
      <div className="switch">
        <Seg label="Board" items={["Status", "Days"]} value={w.status ? 0 : 1} onPick={(i) => w.setStatus(!i)} />
        <small>{w.status ? "Today’s work. Drag a card, or press S to start it." : "Drag a card to another day."}</small>
      </div>
      <div className="board">
        {columns.map((c, i) => (
          <section
            key={c.name}
            className={over === c.name ? "over" : ""}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(c.name);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver("")}
            onDrop={(e) => drop(e, i)}
          >
            <h4>
              {c.name === "Doing" && <i />}
              {c.name} <span>{c.tasks.length + c.count}</span>
            </h4>
            {c.name === "This week"
              ? week.map((d) => (
                  <div className="dayslot" key={d} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, i, d)}>
                    <small>{new Date(d).toLocaleDateString("en-US", { weekday: "long" })}</small>
                    {on(d).map((t) => (
                      <Card key={t.id} t={t} />
                    ))}
                  </div>
                ))
              : c.tasks.map((t) => <Card key={t.id} t={t} />)}
            {c.empty && !c.tasks.length && <p>{c.empty}</p>}
          </section>
        ))}
      </div>
    </>
  );
}
