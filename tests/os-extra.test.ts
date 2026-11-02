import test from "node:test";
import assert from "node:assert/strict";
import { OS_EXTRA_ROWS } from "../src/data/os-extra";
import { GFG_VERIFIED, GFG_VERIFIED_2 } from "../src/data/library/verified-links";

const GFG = "https://www.geeksforgeeks.org";
const ledger = new Set([...Object.keys(GFG_VERIFIED), ...Object.keys(GFG_VERIFIED_2)]);

test("every extra OS topic links to a page in the verification ledger", () => {
  for (const [, name, url] of OS_EXTRA_ROWS) {
    assert.ok(url.startsWith(GFG), name);
    assert.ok(ledger.has(url.slice(GFG.length)), `unverified: ${name} ${url}`);
  }
});
