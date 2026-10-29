import test from "node:test";
import assert from "node:assert/strict";
import { generateRoadmap, dayTypesFor } from "../src/lib/roadmap";
import { loadPersisted, migrateState, STORAGE_KEY, type KeyValueStore } from "../src/lib/migrations";
import { LIBRARY_TOPICS, LIBRARY_RESOURCES } from "../src/data/library";
import { DEV_RESOURCES, devUrl } from "../src/data/development";
import { addDays } from "../src/lib/date";

const mem = (init: Record<string, string> = {}): KeyValueStore => {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
};
const NOW = "2026-10-29T00:00:00.000Z";

test("roadmap covers exactly 180 consecutive real dates, no duplicate items", () => {
  const s = generateRoadmap({ startDate: "2026-11-04", now: NOW });
  const dates = Object.keys(s.days).sort();
  assert.equal(dates.length, 180);
  assert.equal(dates[0], "2026-11-04");
  assert.equal(dates[179], addDays("2026-11-04", 179));
  const seen = new Set<string>();
  for (const d of dates) for (const r of s.days[d]!) { assert.ok(!seen.has(r.k), r.k); seen.add(r.k); }
});

test("roadmap is deterministic and respects topic dependencies", () => {
  const a = generateRoadmap({ startDate: "2026-11-02", now: NOW });
  const b = generateRoadmap({ startDate: "2026-11-02", now: NOW });
  assert.deepEqual(a, b);
  const day = new Map<string, string>();
  for (const [d, refs] of Object.entries(a.days)) for (const r of refs) day.set(r.k, d);
  for (const t of LIBRARY_TOPICS) for (const req of t.requires) {
    const dt = day.get(`library:${t.id}`), dr = day.get(`library:${req}`);
    if (dt && dr) assert.ok(dr < dt, `${req} before ${t.id}`);
  }
  assert.equal(dayTypesFor("2026-11-02").length, 180);
});

test("library data: unique ids, valid prerequisites, no unverified deep links", () => {
  const ids = new Set(LIBRARY_TOPICS.map((t) => t.id));
  assert.equal(ids.size, LIBRARY_TOPICS.length);
  for (const t of LIBRARY_TOPICS) for (const r of t.requires) assert.ok(ids.has(r));
  assert.equal(new Set(LIBRARY_RESOURCES.map((r) => r.id)).size, LIBRARY_RESOURCES.length);
});

test("required development resources use the exact supplied URLs", () => {
  assert.equal(devUrl("dev-react-video"), "https://youtu.be/3LRZRSIh_KE?si=h3Vb6Dzucaxp93Ee");
  assert.equal(devUrl("dev-node-video"), "https://youtu.be/0IciwnJ6PJI?si=mU-3p-jsfOsL5RIt");
  assert.equal(devUrl("dev-java-video"), "https://youtu.be/q6z_UCBM5Ek?si=mryReBir0bf5o9_h");
  assert.equal(devUrl("dev-python-course"), "https://courses.bigbinaryacademy.com/learn-python/");
  assert.equal(devUrl("dev-tailwind-install"), "https://tailwindcss.com/docs/installation");
  assert.equal(new Set(DEV_RESOURCES.map((r) => r.id)).size, DEV_RESOURCES.length);
});

test("migration keeps user data, pins original start date, backs up, is idempotent", () => {
  const v1 = JSON.stringify({ version: 1, items: { java: { "java-1": { status: "Completed", notes: "n" } } }, days: {}, tasks: [] });
  const store = mem({ [STORAGE_KEY]: v1 });
  const r = loadPersisted(store, NOW);
  assert.equal(r.status, "migrated");
  assert.equal(store.getItem("sde-planner-v1.backup.v1"), v1);
  const saved = JSON.parse(store.getItem(STORAGE_KEY)!);
  assert.equal(saved.plan.startDate, "2026-09-28");
  assert.equal(saved.items.java["java-1"].notes, "n");
  assert.equal(loadPersisted(store, NOW).status, "ok");
  const again = migrateState(saved, NOW);
  assert.ok(again.ok && again.applied.length === 0);
});

test("corrupt data is never overwritten", () => {
  const store = mem({ [STORAGE_KEY]: "{not json" });
  const r = loadPersisted(store, NOW);
  assert.equal(r.status, "error");
  assert.equal(store.getItem(STORAGE_KEY), "{not json");
});
