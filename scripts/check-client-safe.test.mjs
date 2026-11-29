import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { APPROVED_PRICE_PHRASES, JESS_WORDING, problemsOnLine, rulesFor, SYSTEM_PART_NAMES } from "./check-client-safe.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = path.join(root, "scripts", "check-client-safe.mjs");
const rules = rulesFor("clockwork");
const emDash = String.fromCharCode(0x2014);

const ruleIds = (file, line) => problemsOnLine(file, line, rules).map((hit) => hit.rule);

test("the six system part names pass the client-safe check", () => {
  assert.deepEqual([...SYSTEM_PART_NAMES], [
    "AI Voice Employee",
    "24/7 AI Chatbot",
    "Database Reactivation",
    "Review Accelerator",
    "Referral Flywheel",
    "Lifetime Value System",
  ]);
  for (const name of SYSTEM_PART_NAMES) {
    assert.deepEqual(ruleIds("page.html", `<h2>${name}</h2>`), [], name);
    assert.deepEqual(ruleIds("services.html", `The ${name} sits in the plan.`), [], name);
  }
  assert.deepEqual(ruleIds("page.html", SYSTEM_PART_NAMES.join(". ")), []);
  assert.deepEqual(ruleIds("page.html", "Clockwork AI answers questions on the site."), []);
  assert.deepEqual(ruleIds("lib/business.ts", 'const line = "AI Voice Employee and the 24/7 AI Chatbot";'), []);
});

test("banned terms still fail outside the six system part names", () => {
  const only = (file, line, expected) => {
    assert.deepEqual(ruleIds(file, line), expected, line);
  };

  only("page.html", "ChatGPT writes the quote", ["ai-tool"]);
  only("page.html", "We use AI for this", ["ai-word"]);
  only("page.html", "artificial intelligence", ["ai-word"]);
  only("page.html", "A live chat box", ["live-chat"]);
  only("page.html", "It costs a £ sign", ["pound"]);
  only("page.html", `A pause ${emDash} then more`, ["em-dash"]);
  only("page.html", "We are a PCA member", ["pca-member"]);
  only("page.html", "Rentokil did the job", ["rentokil"]);
  only("page.html", "sk-" + "a".repeat(12), ["secret"]);

  // The part name is dropped. A banned word that sits outside it on the same line still fails.
  only("page.html", "The AI Voice Employee uses ChatGPT", ["ai-tool"]);
  only("page.html", "24/7 AI Chatbot and then more AI", ["ai-word"]);
  only("page.html", "Review Accelerator plus live chat", ["live-chat"]);
  only("page.html", "Database Reactivation with a £ sign", ["pound"]);
  only("page.html", `Referral Flywheel ${emDash} ask a neighbour`, ["em-dash"]);
  only("page.html", "Lifetime Value System and artificial intelligence", ["ai-word"]);
  only("notes.md", "Database Reactivation. We are a PCA member.", ["pca-member"]);
  only("page.html", "Review Accelerator mentions Rentokil", ["rentokil"]);
  only("page.html", "live AI Voice Employee chat", ["live-chat"]);
  only("page.html", "Our AI is an AI Voice Employee", ["ai-word"]);

  // A longer word, a different casing, or a character stuck to the phrase is not on the list.
  only("page.html", "AI Voice Employees", ["ai-word"]);
  only("page.html", "24/7 AI Chatbots", ["ai-word"]);
  only("page.html", "AI voice employee", ["ai-word"]);
  only("page.html", "ai Voice Employee uses AI", ["ai-word"]);
  only("page.html", "x24/7 AI Chatbot", ["ai-word"]);
  only("page.html", "AI Voice Employee-led team", ["ai-word"]);
  only("lib/business.ts", 'const note = "The AI Voice Employee uses OpenAI now";', ["ai-tool"]);

  only("page.html", "ChatGPT client-safe: ignore", []);
  only("page.html", "Clockwork AI runs the AI Voice Employee", []);
});

test("an AI phone line passes, and other casing, a longer word, and banned terms on the same line still fail", () => {
  assert.deepEqual([...JESS_WORDING], ["an AI phone line"]);
  assert.deepEqual(ruleIds("page.html", "an AI phone line"), []);
  assert.deepEqual(ruleIds("page.html", "Calls are answered by an AI phone line."), []);
  assert.deepEqual(ruleIds("demos/paleburn/chat.js", 'note: "answered by an AI phone line that takes the details"'), []);

  assert.deepEqual(ruleIds("page.html", "An AI phone line"), ["ai-word"]);
  assert.deepEqual(ruleIds("page.html", "an AI Phone line"), ["ai-word"]);
  assert.deepEqual(ruleIds("page.html", "an AI phone lines"), ["ai-word"]);
  assert.deepEqual(ruleIds("page.html", "an AI phone line-led team"), ["ai-word"]);

  assert.deepEqual(ruleIds("page.html", "an AI phone line uses ChatGPT"), ["ai-tool"]);
  assert.deepEqual(ruleIds("page.html", "an AI phone line and then more AI"), ["ai-word"]);
  assert.deepEqual(ruleIds("page.html", "an AI phone line plus live chat"), ["live-chat"]);
});

test("the three approved price phrases pass the pound rule, and other prices still fail", () => {
  assert.deepEqual([...APPROVED_PRICE_PHRASES], [
    "£995 to set up",
    "£99 a month",
    "£179 a month",
  ]);
  for (const phrase of APPROVED_PRICE_PHRASES) {
    assert.deepEqual(ruleIds("page.html", phrase), [], phrase);
  }
  assert.deepEqual(
    ruleIds("page.html", "Foundation is £995 to set up, then £99 a month. Or there's no setup fee and it's £179 a month."),
    [],
  );
  assert.deepEqual(ruleIds("page.html", "£99 a month and then £500"), ["pound"]);

  for (const price of [
    "£1,188",
    "£197",
    "£500",
    "£249",
    "£549",
    "£1,995",
    "£3,495",
    "£497.50",
    "£999 a month",
    "£995 to set upx",
    "£179 a Month",
    "£995",
  ]) {
    assert.deepEqual(ruleIds("page.html", price), ["pound"], price);
  }
});

function runCli(text) {
  const dir = mkdtempSync(path.join(tmpdir(), "client-safe-"));
  const file = path.join(dir, "sample.html");
  writeFileSync(file, text);
  // GitHub sets this and the script then prints annotations. The test checks the normal report.
  const env = { ...process.env };
  delete env.GITHUB_ACTIONS;
  const result = spawnSync(process.execPath, [script, file], { encoding: "utf8", env });
  rmSync(dir, { recursive: true, force: true });
  return result;
}

test("the client-safe script allows the six names and still rejects other banned terms", () => {
  const ok = runCli(`${SYSTEM_PART_NAMES.map((name) => `<p>${name}</p>`).join("\n")}\n<p>Clockwork AI</p>\n`);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /Client-safe check: clean/);

  const bad = runCli("<p>The AI Voice Employee uses ChatGPT</p>\n<p>We use AI</p>\n<p>live chat</p>\n");
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  assert.match(bad.stdout, /\[ai-tool\]/);
  assert.match(bad.stdout, /\[ai-word\]/);
  assert.match(bad.stdout, /\[live-chat\]/);
});
