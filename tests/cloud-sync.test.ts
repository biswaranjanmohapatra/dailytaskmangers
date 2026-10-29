import test from "node:test";
import assert from "node:assert/strict";
import {
  diffRows,
  fromSnapshot,
  isEmptyDiff,
  mergeStates,
  parseSyncMeta,
  toRows,
  type MergeOptions,
} from "../src/lib/cloud-sync";
import type { AppState } from "../src/lib/store";

const base = (over: Partial<AppState> = {}): AppState => ({
  version: 2,
  plan: {
    planVersion: 2,
    startDate: "2026-10-01",
    endDate: "2027-03-29",
    totalDays: 180,
    source: "onboarding",
    createdAt: "2026-10-01T00:00:00.000Z",
  },
  items: {},
  days: {},
  tasks: [],
  projects: [],
  settings: { slots: [], weeklyTargetMinutes: 2460, theme: "light" },
  ...over,
});
const opts = (o: Partial<MergeOptions> = {}): MergeOptions => ({
  pending: false,
  syncedTaskIds: new Set(),
  deletedTaskIds: new Set(),
  ...o,
});
const task = (id: string, title = id) => ({
  id, title, date: "2026-10-29", subject: "DSA", category: "Practice", priority: "Medium" as const, done: false,
});

test("rows round-trip back to the same state", () => {
  const s = base({
    items: { java: { j1: { status: "Completed", notes: "n", updatedAt: "2026-10-02T00:00:00Z" } } },
    days: { "2026-10-02": { marks: 80, minutes: { a: 30 } } },
    tasks: [task("t1")],
  });
  const r = toRows(s);
  const raw = fromSnapshot({
    userState: r.userState,
    items: [...r.items.values()],
    days: [...r.days.values()],
    tasks: [...r.tasks.values()],
  })!;
  assert.deepEqual(raw.items, s.items);
  assert.deepEqual(raw.days, s.days);
  assert.deepEqual(raw.tasks, s.tasks);
  assert.deepEqual(raw.plan, s.plan);
});

test("empty cloud keeps every local record (first migration)", () => {
  const local = base({ items: { dsa: { a: { status: "Solved" } } }, tasks: [task("t1")] });
  assert.equal(mergeStates(local, null, opts()), local);
  assert.equal(fromSnapshot({ userState: null, items: [], days: [], tasks: [] }), null);
});

test("login never replaces the account's plan / start date with a newer local one", () => {
  const cloud = base();
  const local = base({ plan: { ...cloud.plan!, startDate: "2026-10-29", createdAt: "2026-10-29T00:00:00Z" } });
  assert.equal(mergeStates(local, cloud, opts()).plan!.startDate, "2026-10-01");
  // ...but unsent local changes (e.g. made offline) are kept.
  assert.equal(mergeStates(local, cloud, opts({ pending: true })).plan!.startDate, "2026-10-29");
});

test("item progress: newer updatedAt wins, nothing is lost from either side", () => {
  const local = base({ items: { java: {
    a: { status: "Completed", updatedAt: "2026-10-20T00:00:00Z" },
    b: { status: "Learning", updatedAt: "2026-10-01T00:00:00Z" },
    c: { status: "Learning" },
  } } });
  const cloud = base({ items: { java: {
    a: { status: "Learning", updatedAt: "2026-10-10T00:00:00Z" },
    b: { status: "Completed", updatedAt: "2026-10-15T00:00:00Z" },
    d: { status: "Completed" },
  }, os: { x: { status: "Completed" } } } });
  const m = mergeStates(local, cloud, opts());
  assert.equal(m.items.java!.a!.status, "Completed");
  assert.equal(m.items.java!.b!.status, "Completed");
  assert.ok(m.items.java!.c && m.items.java!.d && m.items.os!.x);
});

test("tasks: unsent local tasks kept, remotely deleted ones dropped, local deletes honoured", () => {
  const local = base({ tasks: [task("new"), task("gone-remote"), task("both", "local title")] });
  const cloud = base({ tasks: [task("both", "cloud title"), task("deleted-here")] });
  const m = mergeStates(local, cloud, opts({
    syncedTaskIds: new Set(["gone-remote", "both", "deleted-here"]),
    deletedTaskIds: new Set(["deleted-here"]),
  }));
  assert.deepEqual(m.tasks.map((t) => t.id).sort(), ["both", "new"]);
  assert.equal(m.tasks.find((t) => t.id === "both")!.title, "cloud title");
});

test("diff sends only changed rows and task deletions", () => {
  const before = base({ items: { java: { a: { status: "Learning" } } }, tasks: [task("t1"), task("t2")] });
  const after = base({
    items: { java: { a: { status: "Learning" }, b: { status: "Completed" } } },
    tasks: [task("t1")],
  });
  const d = diffRows(toRows(before), toRows(after));
  assert.equal(d.userState, null);
  assert.deepEqual(d.items.map((r) => r.item_id), ["b"]);
  assert.deepEqual(d.deletedTaskIds, ["t2"]);
  assert.ok(isEmptyDiff(diffRows(toRows(after), toRows(after))));
  // Against an empty database everything is sent.
  assert.equal(diffRows(null, toRows(after)).items.length, 2);
});

test("tasks with an unreadable date stay local instead of failing the sync", () => {
  const s = base({ tasks: [{ ...task("bad"), date: "not-a-date" }, task("ok")] });
  assert.deepEqual([...toRows(s).tasks.keys()], ["ok"]);
});

test("sync bookkeeping tolerates missing or corrupt values", () => {
  assert.deepEqual(parseSyncMeta(null), { pending: false, syncedTaskIds: [], deletedTaskIds: [] });
  assert.deepEqual(parseSyncMeta("{oops"), { pending: false, syncedTaskIds: [], deletedTaskIds: [] });
  assert.equal(parseSyncMeta('{"ownerId":"u1","pending":true}').ownerId, "u1");
});
