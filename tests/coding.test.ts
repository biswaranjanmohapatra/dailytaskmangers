import assert from "node:assert/strict";
import { test } from "node:test";

import {
  fetchCodeforces,
  readAnswer,
  summarize,
  uniqueSolved,
  type Submission,
} from "../src/lib/coding/codeforces";
import { parseHandle } from "../src/lib/coding/handles";
import {
  parseCalendars,
  parseContests,
  parseProfile,
  parseRecent,
} from "../src/lib/coding/leetcode";
import { handleCoding, readStats } from "../src/lib/coding/server";
import {
  activityView,
  codingStreak,
  combinedSolved,
  heatLevel,
  keepLastGood,
  longestStreak,
  topicRows,
} from "../src/lib/coding/stats";
import type { PlatformStats } from "../src/lib/coding/types";
import { toRows, fromSnapshot } from "../src/lib/cloud-sync";
import { defaultState, normalize } from "../src/lib/store";
import { linkProfile, normalizeName, normalizeProfiles } from "../src/lib/tracking-prefs";

const at = (day: string) => Date.parse(`${day}T10:00:00Z`) / 1000;
let nextId = 1;
const sub = (
  day: string,
  contestId: number,
  index: string,
  verdict = "OK",
  extra: Partial<Submission["problem"]> = {},
): Submission => ({
  id: nextId++,
  creationTimeSeconds: at(day),
  verdict,
  problem: { contestId, index, name: `P${contestId}${index}`, tags: ["dp", "math"], ...extra },
});
const user = { handle: "Biswa_Ranjan" };
const none = { ok: true as const, data: [] };
const cf = (rows: Submission[], complete = true, now = 1000) =>
  summarize(user, none, rows, complete, now);
const lc = (over: Partial<PlatformStats> = {}): PlatformStats => ({
  platform: "leetcode",
  username: "someone",
  solved: { total: 203, complete: true, byDifficulty: { easy: 115, medium: 77, hard: 11 } },
  contests: { state: "unavailable" },
  activity: { state: "hidden" },
  topics: { state: "ok", data: [{ name: "Dynamic Programming", solved: 20 }] },
  recent: { state: "hidden" },
  fetchedAt: 500,
  ...over,
});

test("usernames and profile addresses are read, everything else is refused", () => {
  const ok: [Parameters<typeof parseHandle>[0], string, string][] = [
    ["leetcode", " biswa_ranjan_mohapatra_10 ", "biswa_ranjan_mohapatra_10"],
    ["leetcode", "https://leetcode.com/u/code_force_c/", "code_force_c"],
    ["leetcode", "leetcode.com/code_force_c", "code_force_c"],
    ["codeforces", "https://codeforces.com/profile/Biswa_Ranjan", "Biswa_Ranjan"],
    ["codeforces", "m1.codeforces.com/profile/tourist?x=1", "tourist"],
    ["codeforces", "a.b-c", "a.b-c"],
  ];
  for (const [platform, input, name] of ok) assert.equal(parseHandle(platform, input), name, input);
  const bad: [Parameters<typeof parseHandle>[0], string][] = [
    ["leetcode", ""],
    ["leetcode", "two words"],
    ["leetcode", "https://evil.example/u/name"],
    ["leetcode", "https://leetcode.com.evil.example/u/name"],
    ["leetcode", "https://leetcode.com/problemset/"],
    ["leetcode", "https://codeforces.com/profile/tourist"],
    ["codeforces", "https://leetcode.com/u/name"],
    ["codeforces", "http://169.254.169.254/profile/x"],
    ["codeforces", "../../etc"],
    ["codeforces", "a;b"],
    ["codeforces", "codeforces.com"],
  ];
  for (const [platform, input] of bad) assert.equal(parseHandle(platform, input), null, input);
});

test("a problem counts once, however often and in whichever twin contest it was accepted", () => {
  const rows = [
    sub("2026-01-01", 1500, "A", "WRONG_ANSWER"),
    sub("2026-01-01", 1500, "A"),
    sub("2026-01-05", 1500, "A"),
    sub("2026-01-02", 1501, "C", "OK", { name: "P1500A" }), // same problem, other division
    sub("2026-01-02", 1501, "D"),
    sub("2026-01-03", 900, "A", "OK", { name: "P1500A" }), // same name, unrelated contest
    sub("2026-01-03", 1500, "B", "COMPILATION_ERROR"),
  ];
  assert.equal(uniqueSolved(rows).length, 3);
  const stats = cf(rows);
  assert.equal(stats.solved.total, 3);
  assert.equal(stats.contests.state === "ok" && stats.contests.data.rating, null); // unrated
  assert.ok(stats.activity.state === "ok");
  assert.deepEqual(stats.activity.data.submissions, {
    "2026-01-01": 2,
    "2026-01-02": 2,
    "2026-01-03": 2,
    "2026-01-05": 1,
  });
  assert.deepEqual(stats.activity.data.newlySolved, {
    "2026-01-01": 1,
    "2026-01-02": 1,
    "2026-01-03": 1,
  });
});

test("Codeforces answers: errors are told apart and never become empty results", () => {
  const failed = (comment: string) => readAnswer({ status: "FAILED", comment });
  assert.deepEqual(failed("handles: User with handle zz not found"), {
    ok: false,
    reason: "not-found",
  });
  assert.deepEqual(failed("Call limit exceeded"), { ok: false, reason: "rate-limited" });
  assert.deepEqual(readAnswer("<html>"), { ok: false, reason: "unavailable" });
  assert.deepEqual(readAnswer({ status: "OK", result: [] }), { ok: true, data: [] });
});

test("every page of a long Codeforces history is read, and shifted rows count once", async () => {
  const real = globalThis.fetch;
  const all = Array.from({ length: 5003 }, (_, i) =>
    sub("2026-02-01", 10 + Math.floor(i / 5) * 3, "ABCDE"[i % 5]!),
  );
  const asked: string[] = [];
  globalThis.fetch = (async (input: string) => {
    const url = new URL(input);
    asked.push(url.pathname);
    const from = Number(url.searchParams.get("from")) - 1;
    const result = url.pathname.endsWith("info")
      ? [user]
      : url.pathname.endsWith("rating")
        ? []
        : all.slice(Math.max(0, from - (from ? 1 : 0)), from + 5000); // one row repeats
    return Response.json({ status: "OK", result });
  }) as typeof fetch;
  try {
    const got = await fetchCodeforces("Biswa_Ranjan");
    assert.ok(got.ok);
    assert.equal(got.data.solved.total, 5003);
    assert.equal(got.data.solved.complete, true);
    assert.equal(asked.filter((p) => p.endsWith("status")).length, 2);
  } finally {
    globalThis.fetch = real;
  }
});

test("LeetCode: a private calendar is hidden, a missing user is not found, a gap is not zero", () => {
  const counts = ["All", "Easy", "Medium", "Hard"].map((difficulty, i) => ({
    difficulty,
    count: [203, 115, 77, 11][i],
  }));
  const good = parseProfile({
    data: { matchedUser: { username: "Someone", submitStatsGlobal: { acSubmissionNum: counts } } },
  });
  assert.ok(good.ok && good.data.solved.total === 203 && good.data.username === "Someone");
  assert.deepEqual(good.ok && good.data.topics, { state: "unavailable" });
  assert.deepEqual(
    parseProfile({
      data: { matchedUser: { submitStatsGlobal: { acSubmissionNum: counts.slice(1) } } },
    }),
    { ok: false, reason: "unavailable" },
  );
  const refused = (message: string) => ({ errors: [{ message }], data: { matchedUser: null } });
  assert.deepEqual(parseProfile(refused("That user does not exist.")), {
    ok: false,
    reason: "not-found",
  });
  assert.deepEqual(parseProfile(refused("Something broke")), { ok: false, reason: "unavailable" });
  assert.deepEqual(parseProfile(null), { ok: false, reason: "unavailable" });

  assert.deepEqual(parseCalendars(refused("no permission to check the calendar."), [2026]), {
    state: "hidden",
  });
  assert.deepEqual(parseCalendars(null, [2026]), { state: "unavailable" });
  const midnight = Date.parse("2026-03-04") / 1000;
  const calendar = { y2026: { submissionCalendar: JSON.stringify({ [midnight]: 7 }) } };
  assert.deepEqual(parseCalendars({ data: { matchedUser: calendar } }, [2026]), {
    state: "ok",
    data: { submissions: { "2026-03-04": 7 }, from: "2026-01-01" },
  });
  assert.deepEqual(parseCalendars({ data: { matchedUser: calendar } }, [2025, 2026]), {
    state: "unavailable",
  });
  assert.deepEqual(parseRecent({ data: {} }), { state: "unavailable" });
});

test("LeetCode contests without a result give no rating and no history point", () => {
  const entry = (ranking: number, rating: number, attended = true) => ({
    attended,
    rating,
    ranking,
    contest: { title: "Weekly", startTime: 1_780_000_000 },
  });
  const unrated = parseContests({
    data: { userContestRanking: null, userContestRankingHistory: [entry(0, 1500), entry(0, 1500)] },
  });
  assert.deepEqual(unrated, {
    state: "ok",
    data: { rating: null, best: null, rated: 0, unrated: 2, history: [] },
  });
  const rated = parseContests({
    data: {
      userContestRanking: { rating: 1610.4 },
      userContestRankingHistory: [entry(90, 1650.2), entry(0, 1500, false), entry(900, 1610.4)],
    },
  });
  assert.ok(rated.state === "ok");
  assert.deepEqual([rated.data.rating, rated.data.best, rated.data.rated], [1610, 1650, 2]);
});

test("activity adds submissions of both platforms and marks unknown days as unknown", () => {
  const code = cf([sub("2026-05-02", 1, "A"), sub("2026-05-03", 2, "A")]);
  const visible = lc({
    activity: { state: "ok", data: { submissions: { "2026-05-02": 4 }, from: "2026-05-02" } },
  });
  const both = activityView({ leetcode: visible, codeforces: code }, "2026-05-01", "2026-05-04");
  assert.deepEqual(
    both.cells.map((c) => c.count),
    [0, 5, 1, 0],
  );
  assert.deepEqual(both.cells[1]!.by, { leetcode: 4, codeforces: 1 });
  assert.deepEqual([both.activeDays, both.submissions, both.bestStreak], [2, 6, 2]);

  const only = activityView(
    { leetcode: visible, codeforces: code },
    "2026-05-01",
    "2026-05-02",
    "leetcode",
  );
  assert.deepEqual(
    only.cells.map((c) => c.count),
    [null, 4], // before LeetCode's data starts
  );
  const hidden = activityView({ leetcode: lc(), codeforces: code }, "2026-05-01", "2026-05-02");
  assert.deepEqual(hidden.missing, [{ platform: "leetcode", why: "hidden" }]);
  assert.deepEqual(hidden.used, ["codeforces"]);
  assert.equal(activityView({ leetcode: lc() }, "2026-05-01", "2026-05-01").cells[0]!.count, null);
});

test("a partly read history starts where the reading stopped", () => {
  const part = cf([sub("2026-05-03", 1, "A"), sub("2026-05-02", 2, "A")], false);
  assert.equal(part.solved.complete, false);
  const view = activityView({ codeforces: part }, "2026-05-01", "2026-05-03");
  assert.deepEqual(
    view.cells.map((c) => c.count),
    [null, 1, 1],
  );
});

test("the coding streak survives an unfinished today and is unknown when all is hidden", () => {
  const stats = { codeforces: cf(["06", "07", "08", "02"].map((d) => sub(`2026-05-${d}`, 1, d))) };
  assert.deepEqual(codingStreak(stats, "2026-05-09"), {
    current: 3,
    best: 3,
    activeDays: 4,
    used: ["codeforces"],
  });
  assert.equal(codingStreak(stats, "2026-05-10").current, 0);
  assert.equal(codingStreak({ leetcode: lc() }, "2026-05-09").current, null);
  assert.equal(longestStreak(["2026-02-28", "2026-03-01", "2026-03-03"]), 2);
});

test("totals add up across platforms and shared topics are joined", () => {
  const stats = { leetcode: lc(), codeforces: cf([sub("2026-05-02", 1, "A")]) };
  assert.equal(combinedSolved(stats), 204);
  assert.equal(combinedSolved({ codeforces: stats.codeforces }), 1);
  assert.deepEqual(topicRows(stats)[0], {
    name: "Dynamic Programming",
    total: 21,
    by: { leetcode: 20, codeforces: 1 },
  });
  assert.deepEqual(
    topicRows(stats, "codeforces").map((t) => t.name),
    ["Dynamic Programming", "Mathematics"],
  );
  assert.deepEqual([0, 1, 2, 3, 6, 10, 99].map(heatLevel), [0, 1, 1, 2, 3, 4, 4]);
});

test("a part that fails keeps its last good value, but only for the same account", () => {
  const before = lc({
    activity: { state: "ok", data: { submissions: { "2026-05-02": 4 }, from: null } },
  });
  const failed = lc({ activity: { state: "unavailable" }, fetchedAt: 900 });
  const kept = keepLastGood(before, failed);
  assert.ok(kept.activity.state === "ok" && kept.activity.from === 500);
  assert.equal(kept.fetchedAt, 900);
  assert.equal(
    keepLastGood(before, { ...failed, username: "other" }).activity.state,
    "unavailable",
  );
  assert.equal(keepLastGood(before, lc()).activity.state, "hidden"); // now private: not kept
});

test("the server asks a platform once for many requests and caches only good answers", async () => {
  let calls = 0;
  const slow = async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 10));
    return { ok: true as const, data: lc() };
  };
  await Promise.all([1, 2, 3].map(() => readStats("leetcode", "Dedupe", false, slow)));
  await readStats("leetcode", "dedupe", false, slow);
  await readStats("leetcode", "dedupe", true, slow); // Refresh within a minute
  assert.equal(calls, 1);
  const down = async () => {
    calls++;
    return { ok: false as const, reason: "unavailable" as const };
  };
  await readStats("leetcode", "down", false, down);
  await readStats("leetcode", "down", false, down);
  assert.equal(calls, 3);
  for (const bad of ["platform=x&user=a", "platform=codeforces&user=http://10.0.0.1/", ""]) {
    assert.equal((await handleCoding(new Request(`http://x/api/coding?${bad}`))).status, 400);
  }
});

test("nobody starts with another person's accounts, and saved ones are kept", () => {
  assert.deepEqual(normalizeProfiles(undefined), {
    leetcode: "",
    codeforces: "",
    takeuforward: "",
  });
  const old = normalizeProfiles({ leetcode: "code_force_c", takeuforward: "someone" });
  assert.equal(old.leetcode, "code_force_c");
  const moved = linkProfile(old, "leetcode", "new_name");
  assert.deepEqual([moved.leetcode, moved.previous], ["new_name", { leetcode: "code_force_c" }]);
  const off = linkProfile(moved, "leetcode", "");
  assert.deepEqual([off.leetcode, off.previous], ["", { leetcode: "new_name" }]);
  assert.equal(off.takeuforward, "someone");
  assert.equal(normalizeProfiles({ codeforces: "<script>" }).codeforces, "");
});

test("the display name is cleaned and travels through the account's database row", () => {
  assert.equal(normalizeName("  Asha \n  Rao\u202e "), "Asha Rao");
  assert.equal(normalizeName("x".repeat(99)).length, 40);
  assert.equal(normalizeName(7), "");
  const state = normalize({
    ...defaultState(),
    settings: {
      ...defaultState().settings,
      displayName: "Asha Rao",
      profiles: { leetcode: "asha", codeforces: "asha.r", takeuforward: "" },
    },
  });
  const rows = toRows(state);
  const back = normalize(
    fromSnapshot(
      JSON.parse(JSON.stringify({ userState: rows.userState, items: [], days: [], tasks: [] })),
    ),
  );
  assert.equal(back.settings.displayName, "Asha Rao");
  assert.deepEqual(back.settings.profiles, state.settings.profiles);
  assert.equal(normalize({}).settings.displayName, undefined);
});
