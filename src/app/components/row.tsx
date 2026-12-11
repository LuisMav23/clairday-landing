"use client";

import type { DragEvent, ReactNode } from "react";
import { dueLabel } from "@/lib/dates";
import type { Repeat } from "@/lib/parse";
import type { Task } from "@/lib/tasks";
import { Calendar, Clock } from "jiggicons-react";
import { cue } from "@/lib/sound";
import { RepeatIcon, XIcon } from "./icons";

export const REPEAT_LABEL: Record<Repeat, string> = { daily: "Daily", weekdays: "Weekdays", weekly: "Weekly" };

export type RowProps = {
  task: Task;
  today: number;
  context: "today" | "later" | "done";
  fresh: boolean;
  editing: boolean;
  dragging: boolean;
  dropEdge: "above" | "below" | null;
  canDrag: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onSave: (value: string) => void;
  onCancel: () => void;
  onMove: () => void;
  onDelete: () => void;
  onTag: (tag: string) => void;
  onDragStart: () => void;
  onDragOver: (edge: "above" | "below") => void;
  onDrop: () => void;
  onDragEnd: () => void;
};

export function Row(p: RowProps) {
  const { task, today, context } = p;
  const overdue = context === "today" && task.due !== null && task.due < today;
  const showDue = context === "done" ? false : context === "today" ? overdue : false; // Later groups by date already
  const hasMeta = showDue || task.repeat || task.tags.length > 0;
  const inToday = context === "today";

  function edgeOf(e: DragEvent<HTMLLIElement>): "above" | "below" {
    const box = e.currentTarget.getBoundingClientRect();
    return e.clientY < box.top + box.height / 2 ? "above" : "below";
  }

  return (
    <li
      data-row={task.id}
      data-editing={p.editing}
      tabIndex={-1}
      draggable={p.canDrag && !p.editing}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", task.text);
        p.onDragStart();
      }}
      onDragOver={(e) => {
        if (!p.canDrag) return;
        e.preventDefault();
        p.onDragOver(edgeOf(e));
      }}
      onDrop={(e) => {
        e.preventDefault();
        p.onDrop();
      }}
      onDragEnd={p.onDragEnd}
      className={`row relative -mx-2 flex min-h-11 items-center gap-1 rounded-[8px] pr-1 hover:bg-surface focus-visible:bg-surface ${
        p.fresh ? "row-in" : ""
      } ${p.dragging ? "opacity-40" : ""}`}
    >
      {p.dropEdge && (
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-x-2 h-0.5 rounded-full bg-accent ${p.dropEdge === "above" ? "-top-px" : "-bottom-px"}`}
        />
      )}

      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? `Mark “${task.text}” as not done` : `Complete “${task.text}”`}
        onClick={p.onToggle}
        className="pressable grid size-11 shrink-0 place-items-center rounded-full"
      >
        <span
          className={`grid size-[22px] place-items-center rounded-full transition-colors duration-150 ${
            task.done ? "bg-accent text-on-accent" : "text-transparent shadow-[inset_0_0_0_1.5px_var(--ink-2)]"
          }`}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
            <path
              className="check-path"
              d="M2.5 6.2 5 8.6l4.5-5.2"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      <div className="min-w-0 flex-1 py-2.5">
        {p.editing ? (
          <input
            ref={(el) => el?.focus()}
            defaultValue={task.text}
            aria-label="Edit task. Add a date or #tag to change them."
            maxLength={200}
            onBlur={(e) => p.onSave(e.currentTarget.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") p.onCancel();
            }}
            className="h-6 w-full bg-transparent text-[17px] leading-snug text-ink outline-none"
          />
        ) : (
          <button type="button" onClick={p.onEdit} className="block w-full text-left text-[17px] leading-snug" aria-label={`Edit “${task.text}”`}>
            <span className={`strike ${task.done ? "text-ink-2" : ""}`} data-done={task.done}>
              {task.text}
            </span>
          </button>
        )}

        {hasMeta && !p.editing && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[13px] text-ink-2">
            {showDue && task.due !== null && <span className="font-medium text-accent">{dueLabel(task.due, today)}</span>}
            {task.repeat && (
              <span className="inline-flex items-center gap-1">
                <RepeatIcon />
                {REPEAT_LABEL[task.repeat]}
              </span>
            )}
            {task.tags.map((tag) => (
              <button key={tag} type="button" onClick={() => p.onTag(tag)} className="hover:text-ink" aria-label={`Show only #${tag}`}>
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {context !== "done" && (
        <div className="row-actions flex shrink-0 items-center">
          <IconButton
            label={inToday ? "Do tomorrow" : "Do today"}
            onClick={() => {
              cue(inToday ? Clock.icon : Calendar.icon); // the sound confirms the move as the row leaves
              p.onMove();
            }}
          >
            {/* Motion plays on hover (pointer only), where it previews the action without delaying it. */}
            {inToday ? <Clock size={18} /> : <Calendar size={18} />}
          </IconButton>
          <IconButton label="Delete" onClick={p.onDelete}>
            <XIcon />
          </IconButton>
        </div>
      )}
    </li>
  );
}

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.preventDefault()} // keep the edit field focused so the tap isn't lost to its blur
      onClick={onClick}
      className="pressable grid size-9 place-items-center rounded-[8px] text-ink-2 hover:bg-bg hover:text-ink [@media(hover:none)]:size-11"
    >
      {children}
    </button>
  );
}
