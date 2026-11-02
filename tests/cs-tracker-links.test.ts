import test from "node:test";
import assert from "node:assert/strict";
import { CN_LINKS, DBMS_LINKS, OS_LINKS, SYSTEM_DESIGN_LINKS } from "../src/data/cs-tracker-links";
import { CS_VERIFIED_PAGES } from "../src/data/cs-verified-pages";
import { SUBJECT_TOPICS } from "../src/data/subjects";
import { GFG_VERIFIED, GFG_VERIFIED_2 } from "../src/data/library/verified-links";

const GFG = "https://www.geeksforgeeks.org";
const ledger = new Set([...Object.keys(GFG_VERIFIED), ...Object.keys(GFG_VERIFIED_2)]);
const verifiedUrls = new Set(CS_VERIFIED_PAGES);

const cases: [string, Record<string, string>][] = [
  ["os", OS_LINKS],
  ["cn", CN_LINKS],
  ["dbms", DBMS_LINKS],
  ["system-design", SYSTEM_DESIGN_LINKS],
];

for (const [key, links] of cases) {
  test(`every ${key} topic links to a verified GeeksforGeeks page`, () => {
    for (const name of SUBJECT_TOPICS[key] ?? []) {
      const url = links[name];
      assert.ok(url, `no link for "${name}"`);
      assert.ok(url.startsWith(GFG), url);
      const path = url.slice(GFG.length);
      assert.ok(ledger.has(path) || verifiedUrls.has(url), `unverified: ${name} ${url}`);
    }
  });
}
