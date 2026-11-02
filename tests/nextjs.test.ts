import test from "node:test";
import assert from "node:assert/strict";
import { NEXTJS_ROWS, NEXTJS_VERIFIED } from "../src/data/nextjs";

test("every Next.js topic links to a page recorded as verified", () => {
  for (const [, name, url] of NEXTJS_ROWS) {
    assert.ok(url.startsWith("https://nextjs.org/"), name);
    assert.ok(url.slice("https://nextjs.org".length) in NEXTJS_VERIFIED, `unverified: ${name}`);
  }
});
