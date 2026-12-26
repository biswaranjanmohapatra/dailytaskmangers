import assert from "node:assert/strict";
import { test } from "node:test";

import { drawRoute, legAt, planPart } from "../src/components/moon/route";

test("the first day is the launch and the last day the landing", () => {
  assert.deepEqual(legAt(planPart(0, 182)), { leg: 0, flown: 0 });
  assert.deepEqual(legAt(planPart(181, 182)), { leg: 3, flown: 1 });
});

test("every later day is further along the route", () => {
  let before = -1;
  for (let i = 0; i < 180; i++) {
    const { leg, flown } = legAt(planPart(i, 180));
    assert.ok(leg + flown > before);
    before = leg + flown;
  }
});

test("a plan of one day and days outside the plan stay on the route", () => {
  assert.equal(planPart(0, 1), 0);
  assert.equal(planPart(-3, 180), 0);
  assert.equal(planPart(400, 180), 1);
});

test("the legs join up, and equal parts of a leg are equally long", () => {
  const { pointAt } = drawRoute(1180);
  const gap = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  for (const leg of [0, 1, 2]) assert.ok(gap(pointAt(leg, 1), pointAt(leg + 1, 0)) < 1);
  const steps = Array.from({ length: 10 }, (_, i) =>
    gap(pointAt(1, i / 10), pointAt(1, (i + 1) / 10)),
  );
  assert.ok(Math.max(...steps) / Math.min(...steps) < 1.05);
});
