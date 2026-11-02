import test from "node:test";
import assert from "node:assert/strict";
import { TAILWIND_ROWS, TAILWIND_VERIFIED } from "../src/data/tailwind";

test("every Tailwind topic links to a page recorded as verified", () => {
  for (const [, name, url] of TAILWIND_ROWS) {
    assert.ok(url.startsWith("https://tailwindcss.com/docs/"), name);
    assert.ok(
      url.slice("https://tailwindcss.com".length) in TAILWIND_VERIFIED,
      `unverified: ${name}`,
    );
  }
  assert.equal(new Set(TAILWIND_ROWS.map((r) => r[2])).size, TAILWIND_ROWS.length, "duplicate URL");
});
