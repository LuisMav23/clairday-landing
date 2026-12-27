import { test } from "node:test";
import assert from "node:assert/strict";
import { finish, parse, pastDays, seed } from "./model";
import { addDays } from "../../lib/dates";
const day = new Date(2026, 11, 1).getTime();
test("Capture schedule, deadline, time, tags and assignee separately", () => {
  const t = parse("Send artwork tomorrow 4pm by friday #studio @Mia", day);
  assert.equal(t.due, addDays(day, 1));
  assert.equal(t.deadline, "2026-12-04");
  assert.equal(t.time, "16:00");
  assert.deepEqual(t.tags, ["studio"]);
  assert.equal(t.owner, "Mia");
  assert.equal(t.text, "Send artwork");
});
test("\"before Monday\" is a deadline, as in the Mac app", () => {
  const t = parse("Final head count before Monday", day);
  assert.equal(t.deadline, "2026-12-07");
  assert.equal(t.text, "Final head count");
  assert.equal(parse("Tidy up before the guests arrive", day).text, "Tidy up before the guests arrive");
});
test("Calendar context and 24-hour time", () => {
  assert.equal(parse("Call after standup", day, 11).time, "12:00");
  assert.equal(parse("Call 17:32", day).time, "17:32");
});
test("Recurrence resets progress and preserves the completed record", () => {
  const t = parse("Practice daily", day);
  t.steps.push({ text: "Warm up", done: true });
  const [done, next] = finish(t, day);
  assert.equal(done.done, day);
  assert.equal(next.due, addDays(day, 1));
  assert.notEqual(next.id, t.id);
  assert.equal(next.steps[0].done, false);
  assert.equal(t.steps[0].done, true);
});
test("New sessions have independent data", () => {
  const s = seed();
  s.tasks[0].text = "Changed";
  assert.notEqual(seed().tasks[0].text, "Changed");
});
test("Native deadline and pin expressions keep reminder time separate", () => {
  const t = parse("Ship v2 by friday 5pm #work !", day);
  assert.equal(t.time, "");
  assert.equal(t.deadlineTime, "17:00");
  assert.equal(t.deadline, "2026-12-04");
  assert.equal(t.pin, true);
  assert.equal(t.text, "Ship v2");
});
test("Morning rolls forward, numeric issue references stay literal", () => {
  assert.equal(
    parse("Gym 6am", day, 10, day + 10 * 3600000).due,
    addDays(day, 1),
  );
  assert.equal(
    parse("Review PR #482: Fix the race #work", day).text,
    "Review PR #482: Fix the race",
  );
  assert.equal(parse("Renew passport in two weeks", day).due, addDays(day, 14));
  assert.equal(
    parse("Plan Q1 next month #work", day).due,
    new Date(2027, 0, 1).getTime(),
  );
  assert.equal(
    parse(
      "Ping Ana after the design review #work",
      day,
      14,
      day,
      "Design review",
    ).time,
    "15:00",
  );
});
test("The made-up history is fixed for a day and leaves today alone", () => {
  assert.deepEqual(pastDays(day), pastDays(day));
  assert.equal(pastDays(day)["2026-12-01"], undefined);
  assert.equal(Object.keys(pastDays(day, 10)).length, 10);
});
