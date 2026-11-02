import test from "node:test";
import assert from "node:assert/strict";
import { NODE_ROWS, NODE_VERIFIED } from "../src/data/nodejs";

const GFG = "https://www.geeksforgeeks.org";

test("every Node.js topic links to a page recorded as verified", () => {
  for (const [, name, url] of NODE_ROWS) {
    assert.ok(url.startsWith(GFG), name);
    assert.ok(url.slice(GFG.length) in NODE_VERIFIED, `unverified: ${name} ${url}`);
  }
});
