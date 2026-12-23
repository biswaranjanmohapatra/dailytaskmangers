import test from "node:test";
import assert from "node:assert/strict";
import { CYBERSECURITY_ROWS } from "../src/data/cybersecurity";
import { CYBERSECURITY_PAGES } from "../src/data/cybersecurity-pages";
import { getTrack } from "../src/lib/tracks";

const GFG = "https://www.geeksforgeeks.org";

test("every Cybersecurity topic links to a recorded GeeksforGeeks page", () => {
  for (const [, name, url] of CYBERSECURITY_ROWS) {
    assert.ok(url.startsWith(`${GFG}/`), name);
    assert.ok(CYBERSECURITY_PAGES[url.slice(GFG.length)], `unrecorded: ${name} ${url}`);
  }
});

test("the Cybersecurity track has separate modules and no repeated topics", () => {
  const items = getTrack("cybersecurity")?.items ?? [];
  assert.equal(items.length, CYBERSECURITY_ROWS.length);
  assert.equal(items[0]?.id, "cyber-1");
  assert.equal(new Set(items.map((i) => i.name)).size, items.length);
  assert.equal(new Set(items.map((i) => i.link)).size, items.length);
  // Each module is one unbroken block, so the page shows every module once.
  const blocks = items.filter((item, i) => item.group !== items[i - 1]?.group);
  assert.equal(new Set(items.map((i) => i.group)).size, blocks.length);
  assert.ok(blocks.length > 1);
});
