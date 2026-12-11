import { addDays, dayKey } from "@/lib/dates";

const fmt = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric" });

/** Seven quiet dots: the days you cleared everything. No streak counter, no guilt. */
export function WeekStrip({ today, clearDays }: { today: number; clearDays: string[] }) {
  const cleared = new Set(clearDays);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const count = days.filter((d) => cleared.has(dayKey(d))).length;
  if (count === 0) return null; // nothing to show yet; unexplained dots on day one are noise

  return (
    <div
      role="img"
      aria-label={`Cleared ${count} of the last 7 days`}
      title={`Cleared ${count} of the last 7 days`}
      className="flex items-center gap-1.5"
    >
      {days.map((d) => {
        const done = cleared.has(dayKey(d));
        const isToday = d === today;
        return (
          <span
            key={d}
            title={`${fmt.format(d)}${done ? " · cleared" : ""}`}
            className={`size-2 rounded-full transition-colors duration-300 ${
              done ? "bg-accent" : isToday ? "shadow-[inset_0_0_0_1.5px_var(--ink-2)]" : "bg-line"
            }`}
          />
        );
      })}
    </div>
  );
}
