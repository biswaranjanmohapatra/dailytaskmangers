import test from "node:test";
import assert from "node:assert/strict";
import { INDIABIX_LINKS, IBX_VERIFIED } from "../src/data/indiabix";
import { QUANT_TOPICS, LOGICAL_TOPICS, VERBAL_TOPICS } from "../src/data/aptitude";

const IBX = "https://www.indiabix.com";

test("every aptitude topic has an IndiaBIX link, and every link is a recorded page", () => {
  for (const name of [...QUANT_TOPICS, ...LOGICAL_TOPICS, ...VERBAL_TOPICS]) {
    const url = INDIABIX_LINKS[name];
    assert.ok(url, `no IndiaBIX link for "${name}"`);
    assert.ok(url.startsWith(IBX), url);
    assert.ok(url.slice(IBX.length) in IBX_VERIFIED, `unverified: ${name} ${url}`);
  }
});
