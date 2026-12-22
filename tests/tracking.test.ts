import assert from "node:assert/strict";
import test from "node:test";

import { DSA_MESSAGES, GENERAL_MESSAGES } from "../src/data/motivation-messages";
import { istDateKey, setServerTime, trustedNow } from "../src/lib/clock";
import {
  dailyTasks,
  dayProgress,
  dsaStatus,
  suggestTasks,
  matchAccepted,
} from "../src/lib/daily-status";
import { addDays, configurePlan } from "../src/lib/date";
import { parseLeetCode } from "../src/lib/leetcode";
import { legacyPlanConfig } from "../src/lib/migrations";
import { getTodayPlanForDate } from "../src/lib/plan";
import { buildReminderSnapshot } from "../src/lib/reminder-snapshot";
import { defaultState, normalize, type AppState } from "../src/lib/store";
import {
  longestRun,
  pendingStreakUpdate,
  streakDays,
  streakHistory,
  streakSummary,
} from "../src/lib/streak";
import { getTrack } from "../src/lib/tracks";

const DAY = "2026-10-20";

function start(): AppState {
  const state = { ...defaultState(), plan: legacyPlanConfig("2026-09-28T00:00:00.000Z") };
  configurePlan(state.plan.startDate, state.plan.endDate);
  return state;
}

function solve(state: AppState, trackKey: string, itemId: string, day: string): AppState {
  const track = state.items[trackKey] ?? {};
  return {
    ...state,
    items: {
      ...state.items,
      [trackKey]: { ...track, [itemId]: { status: "Solved", completed: day } },
    },
  };
}

function finishDay(state: AppState, day: string): AppState {
  for (const t of getTodayPlanForDate(day, state)) {
    state = solve(state, t.trackKey, t.originalItemId, day);
  }
  return state;
}

/** What DailyTracker does: save until nothing is pending. */
function record(state: AppState, day: string): AppState {
  for (let guard = 0; guard < 5; guard++) {
    const update = pendingStreakUpdate(state, day);
    if (!update) return state;
    state = {
      ...state,
      settings: { ...state.settings, ...(update.streak ? { streak: update.streak } : {}) },
      days: update.day
        ? { ...state.days, [day]: { ...state.days[day], streak: update.day } }
        : state.days,
    };
  }
  throw new Error("recording never settles");
}

const qualify = (state: AppState, day: string) => record(finishDay(record(state, day), day), day);

test("the day follows Asia/Kolkata and changes exactly at IST midnight", () => {
  assert.equal(istDateKey(Date.parse("2026-12-22T18:29:59Z")), "2026-12-22");
  assert.equal(istDateKey(Date.parse("2026-12-22T18:30:00Z")), "2026-12-23");
});

test("with server time, changing the device clock does not change the day", () => {
  const real = Date.now;
  try {
    setServerTime(Date.parse("2026-12-22T06:00:00Z"));
    Date.now = () => Date.parse("2027-01-15T06:00:00Z");
    assert.equal(istDateKey(trustedNow()), "2026-12-22");
  } finally {
    Date.now = real;
    setServerTime(null);
  }
});

test("one task is not a streak day; finishing all of them is, and only once", () => {
  let s = record(start(), DAY);
  const first = getTodayPlanForDate(DAY, s)[0]!;
  s = record(solve(s, first.trackKey, first.originalItemId, DAY), DAY);
  assert.equal(streakSummary(s, DAY).current, 0);
  s = record(finishDay(s, DAY), DAY);
  assert.equal(streakSummary(s, DAY).current, 1);
  const more = getTrack("leetcode")!.items[0]!;
  s = record(solve(s, "leetcode", more.id, DAY), DAY);
  assert.equal(streakSummary(s, DAY).current, 1);
  assert.equal(pendingStreakUpdate(s, DAY), null);
});

test("finished tasks stay in today's list and are not replaced from the backlog", () => {
  const s = start();
  const before = getTodayPlanForDate(DAY, s).map((t) => t.id);
  const after = finishDay(s, DAY);
  assert.deepEqual(
    getTodayPlanForDate(DAY, after).map((t) => t.id),
    before,
  );
  assert.equal(dayProgress(dailyTasks(after, DAY)).allDone, true);
  const tomorrow = getTodayPlanForDate(addDays(DAY, 1), after).map((t) => t.id);
  assert.ok(before.every((id) => !tomorrow.includes(id)));
});

test("consecutive days add up, a missed day resets, the best streak stays", () => {
  let s = start();
  for (let i = 0; i < 3; i++) s = qualify(s, addDays(DAY, i));
  assert.equal(streakSummary(s, addDays(DAY, 2)).current, 3);
  assert.equal(streakSummary(s, addDays(DAY, 3)).current, 3, "not broken until the day is over");
  assert.equal(streakSummary(s, addDays(DAY, 4)).current, 0);
  s = qualify(s, addDays(DAY, 5));
  const summary = streakSummary(s, addDays(DAY, 5));
  assert.deepEqual([summary.current, summary.longest, summary.totalDays], [1, 3, 4]);
  const states = streakHistory(s, 5, addDays(DAY, 5))
    .slice(-6)
    .map((c) => c.state);
  assert.deepEqual(states, ["done", "done", "done", "missed", "missed", "done"]);
});

test("streaks earned under the old rule are kept and cannot be rewritten later", () => {
  let s = start();
  for (let i = 1; i <= 5; i++)
    s = solve(s, "striver-a2z", getTrack("striver-a2z")!.items[i]!.id, addDays(DAY, -i));
  s = record(s, DAY);
  assert.equal(streakSummary(s, DAY).current, 5);
  // Unmarking old work, or logging hours on a past day, changes nothing.
  s = record(
    { ...s, items: {}, days: { ...s.days, [addDays(DAY, -9)]: { minutes: { dsa: 60 } } } },
    DAY,
  );
  const summary = streakSummary(s, DAY);
  assert.deepEqual([summary.current, summary.longest, summary.totalDays], [5, 5, 5]);
});

test("future days never count and the rule is configurable", () => {
  let s = qualify(start(), DAY);
  s = {
    ...s,
    days: { ...s.days, [addDays(DAY, 1)]: { streak: { done: 1, total: 1, qualified: true } } },
  };
  assert.deepEqual([...streakDays(s, DAY)], [DAY]);

  let half = record(start(), DAY);
  half = {
    ...half,
    settings: { ...half.settings, streak: { ...half.settings.streak!, minPercent: 0 } },
  };
  half = record(solve(half, "leetcode", getTrack("leetcode")!.items[0]!.id, DAY), DAY);
  assert.equal(streakSummary(half, DAY).current, 1);
});

test("streak data survives a save and reload", () => {
  const s = qualify(start(), DAY);
  const again = normalize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(streakSummary(again, DAY), streakSummary(s, DAY));
  assert.equal(pendingStreakUpdate(again, DAY), null);
  assert.equal(longestRun(["2026-10-31", "2026-11-01", "2026-11-03"]), 2);
});

test("snapshot lists unfinished tasks only and goes quiet when the day is done", () => {
  const open = start();
  const first = getTodayPlanForDate(DAY, open)[1]!;
  const some = buildReminderSnapshot(solve(open, first.trackKey, first.originalItemId, DAY), DAY);
  assert.ok(!some.days[DAY]!.pending.includes(first.title));
  assert.equal(some.days[DAY]!.dsaPending, true);
  const done = buildReminderSnapshot(finishDay(open, DAY), DAY);
  assert.deepEqual(done.days[DAY]!.pending, []);
  assert.equal(done.days[DAY]!.dsaPending, false);
  assert.ok(done.days[addDays(DAY, 1)]!.pending.length > 0, "tomorrow resumes");
  assert.ok(done.days[addDays(DAY, -1)], "the midnight slot needs yesterday");
});

test("finishing DSA stops DSA reminders while other tasks stay pending", () => {
  let s = start();
  for (let guard = 0; guard < 50; guard++) {
    const t = dailyTasks(s, DAY).find((x) => x.dsa && !x.done);
    if (!t) break;
    s = solve(s, t.item!.trackKey, t.item!.itemId, DAY);
  }
  assert.equal(dsaStatus(s, DAY).done, true);
  const day = buildReminderSnapshot(s, DAY).days[DAY]!;
  assert.equal(day.dsaPending, false);
  assert.ok(day.pending.length > 0);
});

test("custom tasks dated today are part of the day", () => {
  const s = start();
  s.tasks = [
    {
      id: "a",
      title: "Mock test",
      date: DAY,
      subject: "Java",
      category: "Study",
      priority: "High",
      done: true,
    },
    {
      id: "b",
      title: "Later",
      date: addDays(DAY, 1),
      subject: "Java",
      category: "Study",
      priority: "Low",
      done: false,
    },
  ];
  assert.deepEqual([dayProgress(dailyTasks(s, DAY)).done, dailyTasks(s, DAY).length], [1, 5]);
});

test("the reminder suggests own urgent tasks, then DSA, then the rest, and never a finished one", () => {
  const s = start();
  const own = { date: DAY, subject: "Java", category: "Study", done: false } as const;
  s.tasks = [
    { ...own, id: "l", title: "Low", priority: "Low" },
    { ...own, id: "h", title: "Urgent", priority: "High" },
    { ...own, id: "d", title: "Done", priority: "High", done: true },
  ];
  const day = buildReminderSnapshot(s, DAY).days[DAY]!;
  assert.deepEqual(day.picks[0], { title: "Urgent", path: "/tasks" });
  assert.equal(day.dsaPending, true);
  const second = dailyTasks(s, DAY).find((t) => t.title === day.picks[1]!.title)!;
  assert.equal(second.dsa, true);
  assert.equal(day.picks[1]!.path, "/today");
  assert.ok(day.picks.every((p) => p.title !== "Done"));
  assert.equal(suggestTasks(dailyTasks(s, DAY), true).at(-1)!.title, "Low");
  assert.deepEqual(
    buildReminderSnapshot(finishDay(s, DAY), DAY).days[DAY]!.picks.filter(
      (p) => p.path === "/today",
    ),
    [],
  );
});

test("at least 100 unique messages, and general ones never nag about DSA", () => {
  const all = [...DSA_MESSAGES, ...GENERAL_MESSAGES];
  assert.ok(all.length >= 100, String(all.length));
  assert.equal(new Set(all.map((m) => m.toLowerCase())).size, all.length);
  for (const m of GENERAL_MESSAGES)
    assert.doesNotMatch(m, /dsa|leetcode|striver|recursion|\bdp\b/i);
});

test("LeetCode answers are used only when complete", () => {
  const stats = ["All", "Easy", "Medium", "Hard"].map((difficulty, i) => ({
    difficulty,
    count: 10 - i,
  }));
  const data = {
    matchedUser: { submitStatsGlobal: { acSubmissionNum: stats } },
    recentAcSubmissionList: [{ title: "Two Sum", titleSlug: "two-sum", timestamp: "1700000000" }],
  };
  const good = parseLeetCode("u", { data }, 1);
  assert.ok(
    good.ok && good.profile.solved.all === 10 && good.profile.recent[0]!.at === 1700000000000,
  );
  assert.deepEqual(parseLeetCode("u", { data: { matchedUser: null } }, 1), {
    ok: false,
    reason: "not-found",
  });
  assert.deepEqual(parseLeetCode("u", { errors: [] }, 1), { ok: false, reason: "unavailable" });
  stats.pop();
  assert.deepEqual(parseLeetCode("u", { data }, 1), { ok: false, reason: "unavailable" });
});

test("an accepted LeetCode problem matches only the same unfinished plan task", () => {
  const s = start();
  let checked = 0;
  for (let i = 0; i < 120 && checked < 3; i++) {
    const day = addDays("2026-09-28", i);
    for (const t of dailyTasks(s, day)) {
      const url =
        t.item && getTrack(t.item.trackKey)?.items.find((x) => x.id === t.item!.itemId)?.lcUrl;
      const slug = url?.match(/problems\/([a-z0-9-]+)/)?.[1];
      if (!slug || !t.item) continue;
      assert.equal(matchAccepted(s, day, [slug])[0]?.itemId, t.item.itemId);
      assert.deepEqual(
        matchAccepted(solve(s, t.item.trackKey, t.item.itemId, day), day, [slug]),
        [],
      );
      checked++;
    }
  }
  assert.deepEqual(matchAccepted(s, DAY, ["not-a-problem"]), []);
});
