import test from "node:test";
import assert from "node:assert/strict";
import { JAVA_TRACKER_LINKS, JAVA_LANDING } from "../src/data/tracker-links";
import { SUBJECT_TOPICS } from "../src/data/subjects";
import { GFG_VERIFIED, GFG_VERIFIED_2 } from "../src/data/library/verified-links";

const GFG = "https://www.geeksforgeeks.org";
const verified = new Set([...Object.keys(GFG_VERIFIED), ...Object.keys(GFG_VERIFIED_2)]);

test("every Java tracker topic has a link, and every link is verified or the landing page", () => {
  for (const name of SUBJECT_TOPICS.java ?? []) {
    const url = JAVA_TRACKER_LINKS[name];
    assert.ok(url, `missing link for "${name}"`);
    if (url === JAVA_LANDING) continue;
    assert.ok(url.startsWith(GFG), `${name}: ${url}`);
    assert.ok(verified.has(url.slice(GFG.length)), `unverified page for "${name}": ${url}`);
  }
});

test("no link is mapped to a topic that is not in the checklist", () => {
  const names = new Set(SUBJECT_TOPICS.java ?? []);
  for (const name of Object.keys(JAVA_TRACKER_LINKS)) assert.ok(names.has(name), name);
});
