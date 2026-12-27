import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { configurePlan, resetPlanWindowForTests } from "../src/lib/date";
import { planDays } from "../src/lib/plan-days";
import { defaultState, type AppState } from "../src/lib/store";

const TODAY = "2026-12-10";

function plan(days: AppState["days"]): AppState {
  configurePlan("2026-12-01", "2026-12-20");
  const base = defaultState();
  return {
    ...base,
    days,
    settings: {
      ...base.settings,
      streak: { minPercent: 100, since: "2026-12-01", legacyDays: [] },
    },
  };
}
afterEach(resetPlanWindowForTests);

test("the picture of the plan shows every day once, with only what was recorded", () => {
  const state = plan({
    "2026-12-02": { streak: { done: 4, total: 4, qualified: true } },
    "2026-12-03": { streak: { done: 1, total: 4, qualified: false } },
    "2026-12-04": { minutes: { dsa: 30 } },
  });
  const days = planDays(state, TODAY);
  assert.equal(days.length, 20);
  const at = (day: string) => days.find((d) => d.day === day)!;
  assert.deepEqual(at("2026-12-01"), { day: "2026-12-01", state: "missed", count: 0 });
  assert.deepEqual(at("2026-12-02"), { day: "2026-12-02", state: "done", count: 4 });
  assert.deepEqual(at("2026-12-03"), { day: "2026-12-03", state: "partial", count: 1 });
  assert.deepEqual(at("2026-12-04"), { day: "2026-12-04", state: "partial", count: 0 });
  assert.deepEqual(at(TODAY), { day: TODAY, state: "today", count: 0 });
  assert.ok(days.slice(10).every((d) => d.state === "ahead" && d.count === 0));
});

test("a finished task of today counts at once", () => {
  const state = plan({});
  state.tasks = [
    {
      id: "a",
      title: "Own task",
      subject: "Other",
      date: TODAY,
      done: true,
    } as AppState["tasks"][number],
  ];
  assert.equal(planDays(state, TODAY).find((d) => d.day === TODAY)?.count, 1);
});
