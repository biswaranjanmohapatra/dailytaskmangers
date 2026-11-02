import test from "node:test";
import assert from "node:assert/strict";
import { SPRING_BOOT_ROWS, SPRING_VERIFIED } from "../src/data/spring-boot";
import { JAVA_ADVANCED_ROWS } from "../src/data/java-advanced";
import { GFG_VERIFIED, GFG_VERIFIED_2 } from "../src/data/library/verified-links";
import { JAVA_QA, SPRING_QA } from "../src/data/interview-qa";
import { NODE_QA } from "../src/data/node-qa";
import { CN_QA, DBMS_QA, OS_QA, SYSTEM_DESIGN_QA } from "../src/data/cs-qa";

const GFG = "https://www.geeksforgeeks.org";
const javaLedger = new Set([...Object.keys(GFG_VERIFIED), ...Object.keys(GFG_VERIFIED_2)]);

test("every Spring Boot topic links to a page recorded as verified", () => {
  for (const [, name, url] of SPRING_BOOT_ROWS) {
    assert.ok(url in SPRING_VERIFIED, `unverified: ${name} ${url}`);
  }
  assert.equal(
    new Set(SPRING_BOOT_ROWS.map((r) => r[2])).size,
    SPRING_BOOT_ROWS.length,
    "duplicate URL",
  );
});

test("every Java Advanced topic links to a page in the verification ledger", () => {
  for (const [, name, url] of JAVA_ADVANCED_ROWS) {
    assert.ok(url.startsWith(GFG), name);
    assert.ok(javaLedger.has(url.slice(GFG.length)), `unverified: ${name} ${url}`);
  }
});

test("interview Q&A has no empty questions or answers and no duplicate questions", () => {
  for (const item of [
    ...JAVA_QA,
    ...SPRING_QA,
    ...NODE_QA,
    ...OS_QA,
    ...CN_QA,
    ...DBMS_QA,
    ...SYSTEM_DESIGN_QA,
  ]) {
    assert.ok(item.q.trim().endsWith("?") || item.q.trim().length > 10, item.q);
    assert.ok(item.a.trim().length > 20, `short answer for: ${item.q}`);
  }
  for (const list of [JAVA_QA, SPRING_QA, NODE_QA, OS_QA, CN_QA, DBMS_QA, SYSTEM_DESIGN_QA]) {
    assert.equal(new Set(list.map((i) => i.q)).size, list.length, "duplicate question");
  }
});
