import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const html = fs.readFileSync(path.join(root, "examples.html"), "utf8");

const demos = [
  { slug: "ginnel", name: "Ginnel Electrical", trade: "Electrician", where: "Made up, set in Rochdale", url: "https://ginnel.clockworkai.app/" },
  { slug: "brookstop", name: "Brookstop Plumbing & Heating", trade: "Plumbing and heating", where: "Made up, set in Chorley", url: "https://brookstop.clockworkai.app/" },
  { slug: "slatehollow", name: "Slatehollow Roofing", trade: "Roofing", where: "Made up, set in Rossendale", url: "https://slatehollow.clockworkai.app/" },
  { slug: "lunebrook", name: "Lunebrook Damp & Timber", trade: "Damp and timber", where: "Made up, set in Lancaster", url: "https://lunebrook.clockworkai.app/" },
  { slug: "marlbrow", name: "Marlbrow", trade: "Gardens and landscaping", where: "Made up, set in Ormskirk", url: "https://marlbrow.clockworkai.app/" },
  { slug: "tarnhale", name: "Tarnhale", trade: "Architect", where: "Made up, set in Lancaster and the North West", url: "https://tarnhale.clockworkai.app/" },
  { slug: "quarrigg", name: "Quarrigg Builders", trade: "Builders and extensions", where: "Made up, set in West Yorkshire", url: "https://quarrigg.clockworkai.app/" },
  { slug: "wrenhollow", name: "Wrenhollow Bathrooms", trade: "Bathroom fitters", where: "Made up, set in Cheshire", url: "https://wrenhollow.clockworkai.app/" },
  { slug: "hearthley", name: "Hearthley Kitchens", trade: "Kitchen fitters", where: "Made up, set in the Wirral", url: "https://hearthley.clockworkai.app/" },
  { slug: "culvermill", name: "Culvermill Drainage", trade: "Drainage", where: "Made up, set in Merseyside", url: "https://culvermill.clockworkai.app/" },
  { slug: "latchwick", name: "Latchwick Locksmiths", trade: "Locksmiths", where: "Made up, set in Salford and Trafford", url: "https://latchwick.clockworkai.app/" },
  { slug: "sashmoor", name: "Sashmoor Windows and Doors", trade: "Windows and doors", where: "Made up, set in Warrington and Widnes", url: "https://sashmoor.clockworkai.app/" },
  { slug: "setthorn", name: "Setthorn Driveways and Patios", trade: "Driveways and patios", where: "Made up, set in Bolton", url: "https://setthorn.clockworkai.app/" },
  { slug: "eavesdale", name: "Eavesdale Roofline", trade: "Gutters, fascias and roofline", where: "Made up, set in Blackburn and the Ribble Valley", url: "https://eavesdale.clockworkai.app/" },
  { slug: "skimwell", name: "Skimwell Plastering", trade: "Plastering", where: "Made up, set in Tameside", url: "https://skimwell.clockworkai.app/" },
  { slug: "coatsby", name: "Coatsby Decorators", trade: "Painting and decorating", where: "Made up, set on the Fylde coast", url: "https://coatsby.clockworkai.app/" },
];

function cards(source: string): string[] {
  return [...source.matchAll(/<li class="ex">([\s\S]*?)<\/li>/g)].map((match) => match[1]);
}

function webpSize(file: string): { width: number; height: number } {
  const buf = fs.readFileSync(file);
  assert.equal(buf.toString("ascii", 0, 4), "RIFF", file);
  assert.equal(buf.toString("ascii", 8, 12), "WEBP", file);
  assert.equal(buf.toString("ascii", 12, 16), "VP8 ", file);
  assert.equal(buf[23], 0x9d, file);
  assert.equal(buf[24], 0x01, file);
  assert.equal(buf[25], 0x2a, file);
  return {
    width: buf.readUInt16LE(26) & 0x3fff,
    height: buf.readUInt16LE(28) & 0x3fff,
  };
}

test("examples page lists all sixteen demo cards in order", () => {
  const found = cards(html);
  assert.equal(found.length, demos.length);
  found.forEach((card, index) => {
    const demo = demos[index];
    assert.equal((card.match(new RegExp(demo.url.replace(/[.]/g, "\\."), "g")) || []).length, 2, demo.slug);
    assert.match(card, new RegExp(`src="assets/examples/${demo.slug}\\.webp" width="585" height="1266"`));
    assert.match(card, new RegExp(`<span class="ex__trade">${demo.trade}</span>`));
    const heading = card.match(/<h3>([\s\S]*?)<small>([\s\S]*?)<\/small><\/h3>/);
    assert.ok(heading, demo.slug);
    assert.equal(heading[1].replace(/&amp;/g, "&"), demo.name);
    assert.equal(heading[2], demo.where);
    assert.match(card, /<b>Try this:<\/b> /);
  });
  assert.match(html, /Sixteen firms, sixteen trades/);
  assert.match(html, /content="Sixteen made-up trade firms/);
  assert.doesNotMatch(html, /\bSix\b/);
  assert.doesNotMatch(html, /—|–/);
  assert.doesNotMatch(html, /live[\s-]?chat/i);
});

test("examples ItemList names the same sixteen demos in the same order", () => {
  const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(block);
  const data = JSON.parse(block[1]) as {
    "@graph": Array<{ mainEntity?: { itemListElement?: Array<{ position: number; name: string; url: string }> } }>;
  };
  const list = data["@graph"][0].mainEntity?.itemListElement ?? [];
  assert.equal(list.length, demos.length);
  list.forEach((item, index) => {
    const demo = demos[index];
    assert.equal(item.position, index + 1);
    assert.equal(item.url, demo.url);
    assert.equal(item.name, `${demo.name} (made-up example)`);
  });
});

test("every examples phone screenshot exists at 585 by 1266", () => {
  for (const demo of demos) {
    const file = path.join(root, "assets/examples", `${demo.slug}.webp`);
    assert.equal(fs.existsSync(file), true, file);
    assert.deepEqual(webpSize(file), { width: 585, height: 1266 });
  }
  const referenced = [...html.matchAll(/src="(assets\/examples\/[^"]+\.webp)"/g)].map((match) => match[1]);
  assert.deepEqual(referenced, demos.map((demo) => `assets/examples/${demo.slug}.webp`));
});
