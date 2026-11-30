// Homepage switches: one live headline, Dale on with his real job and proof,
// the Website Check target in one place, and Which? figures only when read from his live site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as cfg from "../scripts/home-config.mjs";
import { checkTarget, parseWhich, renderHome } from "../scripts/home-build.mjs";

const src = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const render = (o: Partial<Parameters<typeof renderHome>[1]> = {}) =>
  renderHome(src, { daleOn: false, headline: cfg.HEADLINES.A, check: checkTarget(cfg), which: null, town: "", ...o });

test("defaults: headline A live, Dale on, Website Check opens the phone", () => {
  assert.equal(cfg.HEADLINE, "A");
  assert.equal(cfg.DALE_ON, true);
  assert.equal(cfg.CHECK_MODE, "phone");
  assert.equal(cfg.CHECK_TARGETS.phone.href, "tel:+447460038202");
  assert.equal(cfg.DALE_ASSETS["dp-reroof.jpg"], "https://dandproofingandbuilding.co.uk/brand_assets/fb-reroof-ridge-2.jpg");
  assert.equal(cfg.DALE_ASSETS["dp-logo.png"], "https://dandproofingandbuilding.co.uk/brand_assets/logo-dandp-crop.png");
  assert.equal(cfg.DALE_ASSETS["badge-which.png"], "https://dandproofingandbuilding.co.uk/brand_assets/badge-which.png");
  assert.deepEqual(Object.keys(cfg.HEADLINES), ["A", "B", "C", "D"]);
});

test("built page: one H1 with headline A, B to D nowhere on it, nine sections in order", () => {
  const html = render();
  const h1s = html.match(/<h1\b[^>]*>([^<]*)<\/h1>/g) ?? [];
  assert.equal(h1s.length, 1);
  assert.ok(h1s[0].includes(cfg.HEADLINES.A));
  for (const k of ["B", "C", "D"] as const) assert.ok(!html.includes(cfg.HEADLINES[k]), k);
  const ids = [...html.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ["top", "breath", "jess", "what", "how", "proof", "measure", "faq", "go"]);
  assert.ok(!html.includes("{{"), "no placeholders left");
});

test("first screen: four trust lines, VAT wording is always 'no VAT added'", () => {
  const html = render();
  const trust = html.match(/<ul class="trust">(.*?)<\/ul>/)?.[1] ?? "";
  const items = [...trust.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]);
  assert.deepEqual(items, ["Built for trades", "You own your domain", "No VAT added", "No tech skills needed"]);
  assert.doesNotMatch(html, /plus VAT|ex VAT|VAT included|\+\s?VAT/i);
});

test("Jess section: the approved call, caller labelled Customer only, no Lyme number, Made to Measure linked", () => {
  const html = render();
  const jess = html.match(/<section id="jess"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(jess, /I was on a job, so Jess picked up\./);
  assert.match(jess, /Hiya, you're through to Lyme Plumbing and Heating\. I'm Jess, Callum's AI assistant\./);
  assert.match(jess, /First time he'd ever used an AI receptionist, and it was really good\./);
  assert.equal((jess.match(/<small>Customer<\/small>/g) ?? []).length, 2);
  assert.doesNotMatch(jess, /07846|729203|live chat/i);
  assert.match(html, /href="\/made-to-measure"[^>]*data-where="strip"/);
  assert.doesNotMatch(html, /—|–/, "no em or en dashes on the homepage");
});

test("Dale off: no name, photo, figure or site of his in the page", () => {
  const html = render({ which: { rating: "5.0", count: "143" } });
  assert.doesNotMatch(html, /Dale|D&nbsp;&amp;&nbsp;P|D&amp;P|assets\/dale|dandproofingandbuilding|Which\?/);
});

test("sample-trade placeholders are gone from the homepage", () => {
  assert.doesNotMatch(src, /Illustrative images|AI-generated|Sample, for a plumber|assets\/h-1100|assets\/h-1400|Your business/);
  const on = render({ daleOn: true, which: { rating: "5.0", count: "143" } });
  assert.match(on, /assets\/dale\/dp-reroof\.jpg/);
  assert.match(on, /assets\/dale\/dp-logo\.png/);
  assert.match(on, /assets\/dale\/badge-which\.png/);
  assert.match(on, /stamp__card--logo/);
  assert.match(on, /07587 415299/);
  assert.doesNotMatch(on, /frame__bar|frame__logo/);
  assert.match(on, /assets\/dp-old-desktop\.webp/);
  assert.match(on, /assets\/dp-new-desktop\.webp/);
  assert.doesNotMatch(on, /Illustrative images|AI-generated|tarnhale\.clockworkai\.app|aldwyn\.clockworkai\.app/);
});

test("Dale on: his block shows, and the Which? figures appear only when they were read", () => {
  const on = render({ daleOn: true, which: { rating: "5.0", count: "143" } });
  assert.match(on, /5\.0<\/b><span>from 143 reviews/);
  assert.match(on, /See Dale's site/);
  const unread = render({ daleOn: true, which: null });
  assert.doesNotMatch(unread, /from \d+ reviews/);
  assert.match(unread, /See Dale's site/);
  assert.equal(parseWhich("<p>Rated 5.0 from 143 reviews on Which?</p>")?.count, "143");
  assert.equal(parseWhich("no figures here"), null);
});

test("the hero Website Check button points at the form", () => {
  const html = render();
  const hero = [...html.matchAll(/<a [^>]*data-ev="check"[^>]*>[\s\S]*?<\/a>/g)]
    .map((m) => m[0])
    .find((a) => a.includes('data-where="hero"')) ?? "";
  assert.match(hero, /href="\/website-check"/);
  assert.match(hero, /Get your free Website Check/);
  assert.doesNotMatch(hero, /target="_blank"|tel:|cal\.com/);
  assert.match(src, /<a class="btn btn--primary" href="\/website-check" data-ev="check" data-where="hero">Get your free Website Check<\/a>/);
});

test("the Website Check target is one switch, used on every Website Check button except the hero", () => {
  const html = render();
  const checks = [...html.matchAll(/<a [^>]*data-ev="check"[^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]);
  assert.ok(checks.length >= 6);
  for (const a of checks) {
    if (a.includes('data-where="hero"')) {
      assert.ok(a.includes('href="/website-check"') && !a.includes("_blank"), a);
      continue;
    }
    assert.ok(a.includes('href="tel:+447460038202"') && !a.includes("_blank"), a);
    assert.match(a, /Get your free Website Check|Free Website Check/);
  }
  const dock = html.match(/<nav class="dock"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.match(dock, /href="tel:\+447460038202"[^>]*data-where="dock">[\s\S]*?dock__t">Call/);
  assert.match(dock, /href="sms:\+447460038202"[^>]*data-where="dock">[\s\S]*?dock__t">Text/);
  const booked = renderHome(src, { daleOn: true, headline: cfg.HEADLINES.A, check: checkTarget({ ...cfg, CHECK_MODE: "call" }), which: null, town: "" });
  assert.ok([...booked.matchAll(/<a [^>]*data-ev="check"[^>]*>/g)].every((m) => {
    if (m[0].includes('data-where="hero"')) return m[0].includes('href="/website-check"') && !m[0].includes("_blank");
    return m[0].includes('href="https://cal.com/clockwork-ai/30min"') && m[0].includes('target="_blank"');
  }));
});

test("Facebook card: Dale's real re-roof post, with no year, and the photo file on disk", () => {
  const on = render({ daleOn: true, which: { rating: "5.0", count: "143" } });
  const list = on.match(/<ol class="breath__list">([\s\S]*?)<\/ol>/)?.[1] ?? "";
  const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(items.length, 4);
  const card = items[2] ?? "";
  assert.match(card, /D&nbsp;&amp;&nbsp;P Roofing and Building ltd/);
  assert.match(card, /Another one finished by the teams, full re roof with a new roofline 👌🔨🔨/);
  assert.match(card, />April 21</);
  assert.match(card, /3 likes/);
  assert.match(card, /3 shares/);
  assert.doesNotMatch(card, /\b(?:19|20)\d{2}\b/);
  assert.doesNotMatch(card, /comment/i);
  assert.match(card, /src="assets\/dp-fb-reroof\.webp"/);
  assert.equal(existsSync(new URL("../assets/dp-fb-reroof.webp", import.meta.url)), true);
  assert.match(card, /A real post from his own page, shown as an example of the Facebook channel\./);
  assert.match(items[0] ?? "", /<h3>Job finished<\/h3><p>One photo on his phone before he packs up\.<\/p>/);
  assert.match(items[1] ?? "", /<h3>Framed with his name<\/h3><p>His logo, score and number, ready to share\.<\/p>/);
  assert.match(items[3] ?? "", /<h3>Reviews on his site<\/h3><p>His score sits up front where customers look first\.<\/p>/);
  assert.doesNotMatch(items[3] ?? "", /Phone ringing/);
  assert.match(on, /One job\. Four places it shows up\./);
  assert.doesNotMatch(on, /Four ways it worked for him/);
  assert.doesNotMatch(on, /phone rings/i);
  assert.doesNotMatch(card, /Post goes out|written for him|copies, pastes|Just now/);
  assert.match(on, /D&nbsp;&amp;&nbsp;P Roofing &amp; Building<small>Just now<\/small>/);
});

test("house rules: no long dashes, no pound signs, no live chat, Autopilot not Automation, no prices, no review schema", () => {
  const foundation = "Foundation is £995 to set up plus £99 a month, or £179 a month with no setup fee. Both have a 12-month minimum. No VAT added. Growth and Autopilot are priced on your call. The price you pay is the one in your written agreement.";
  for (const html of [render(), render({ daleOn: true, which: { rating: "5.0", count: "143" } })]) {
    const text = html.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "");
    assert.equal(text.split(foundation).length - 1, 2);
    const rest = text.replaceAll(foundation, "");
    assert.doesNotMatch(rest, /[–—]|£|live[\s-]?chat|\bAutomation\b/i);
    assert.doesNotMatch(rest, /\b\d+\s*(per month|a month|\/mo)\b/i);
    assert.doesNotMatch(html, /AggregateRating|"@type":\s*"Review"|reviewRating/);
    for (const cut of ["02:14", "What's slowing you down", "1948", "Not a trade", "Moneypenny", "HBR"]) assert.ok(!text.includes(cut), cut);
  }
});
