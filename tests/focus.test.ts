import assert from "node:assert/strict";
import { test } from "node:test";

import {
  focusClock,
  focusLeft,
  focusMinutes,
  parseFocus,
  pauseFocus,
  resumeFocus,
  startFocus,
} from "../src/lib/focus";

const MIN = 60_000;
const info = { owner: "u1", day: "2026-12-27", taskId: "t1", title: "Arrays" };

test("the timer counts down, also over a time when nothing ran", () => {
  const f = startFocus(info, 25, 1000);
  assert.equal(focusLeft(f, 1000), 25 * MIN);
  assert.equal(focusLeft(f, 1000 + 10 * MIN), 15 * MIN);
  assert.equal(focusMinutes(f, 1000 + 10 * MIN + 59_000), 10);
  assert.equal(focusLeft(f, 1000 + 500 * MIN), 0);
  assert.equal(focusMinutes(f, 1000 + 500 * MIN), 25);
});

test("paused time does not count", () => {
  const paused = pauseFocus(startFocus(info, 25, 0), 5 * MIN);
  assert.equal(focusLeft(paused, 300 * MIN), 20 * MIN);
  const on = resumeFocus(paused, 300 * MIN);
  assert.equal(focusLeft(on, 301 * MIN), 19 * MIN);
  assert.equal(focusMinutes(on, 301 * MIN), 6);
});

test("a clock set back never adds time", () => {
  const f = startFocus(info, 25, 100 * MIN);
  assert.equal(focusLeft(f, 0), 25 * MIN);
  assert.equal(focusMinutes(f, 0), 0);
});

test("the clock is readable and ends at zero", () => {
  assert.equal(focusClock(25 * MIN), "25:00");
  assert.equal(focusClock(61_000), "1:01");
  assert.equal(focusClock(60 * MIN), "1:00:00");
  assert.equal(focusClock(400), "0:01");
  assert.equal(focusClock(0), "0:00");
});

test("a stored timer is read back; damaged ones are ignored", () => {
  const f = startFocus(info, 25, 5);
  assert.deepEqual(parseFocus(JSON.stringify(f)), f);
  for (const bad of [
    null,
    "",
    "{",
    "3",
    "{}",
    JSON.stringify({ ...f, total: 1e12 }),
    JSON.stringify({ ...f, end: "x" }),
  ])
    assert.equal(parseFocus(bad), null);
});
