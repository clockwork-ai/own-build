// Wrenhollow chat copy stays in plain British English. The house rules ban
// a short list of buzzwords, and they ban em dashes and en dashes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const chat = readFileSync(new URL("../demos/wrenhollow/chat.js", import.meta.url), "utf8");

test("Wrenhollow chat has no banned buzzwords and no em or en dashes", () => {
  assert.doesNotMatch(chat, /\b(unlock|seamless|elevate|game-changer|leverage)\b/i);
  assert.doesNotMatch(chat, /[\u2013\u2014]/);
});
