/** The printed sheet's "Spells and powers" pages (1.12.0): the descriptions come from the catalog by the item's source. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadCatalog, bookTexts } from "../server/catalog.mjs";
import { buildCatalog, writeCatalog } from "../tools/build-catalog.mjs";
import { sheetModel, cardModel } from "../server/sheet/model.mjs";
import { newCharacter } from "../shared/creation.mjs";

// Built from the pinned content, as CI has no catalog/ (it is built, never committed).
const root = new URL("../", import.meta.url), dir = mkdtempSync(join(tmpdir(), "spellref-"));
writeCatalog(buildCatalog({ pins: JSON.parse(readFileSync(new URL("content-pins.json", root), "utf8")).content, contentDir: new URL("content", root).pathname }), dir);
const catalog = loadCatalog(dir);
const entry = (type, name) => [...catalog.byId.values()].find(e => e.type === type && e.name === name);

test("bookTexts: a spell's and a power's catalog text by item id; other items and unknown sources get none", () => {
  const bolt = entry("spell", "Mana Bolt"), power = [...catalog.byId.values()].find(e => e.type === "adept_power");
  const items = [
    { _id: "s1", type: "spell", _stats: { compendiumSource: bolt.uuid } },
    { _id: "p1", type: "adept_power", _stats: { compendiumSource: power.uuid } },
    { _id: "g1", type: "gear", _stats: { compendiumSource: bolt.uuid } },
    { _id: "s2", type: "spell", _stats: { compendiumSource: "Compendium.nowhere.Item.x" } }];
  const t = bookTexts(catalog, items);
  assert.deepEqual(Object.keys(t).sort(), ["p1", "s1"]);
  assert.match(t.s1, /bolt of magical energy/);
  assert.deepEqual(bookTexts(null, items), {});
});

test("the model: name with Force or Level, the stats line, the text (catalog first, else the item's own), glyphs the fonts lack swapped", () => {
  const body = newCharacter("Caster");
  body.actor.items.push(
    { _id: "s1", name: "Mana Bolt", type: "spell", system: { force: 4, type: "mana", range: "los", duration: "instant", drainCode: "(F/2)+1S", target: "4", citation: { book: "sr2", page: 151 } } },
    { _id: "p1", name: "Killing Hands", type: "adept_power", system: { level: 2, notes: "<p>Hands that kill ≤ fists. ﬁne.</p>" } },
    { _id: "p2", name: "Improved Senses", type: "adept_power", system: { level: 1, notes: "Senses: Low-light" } });
  body._texts = { s1: "A powerful bolt." };
  const [bolt, hands, senses] = sheetModel(body).reference;
  assert.equal(bolt.name, "Mana Bolt · Force 4");
  assert.match(bolt.line, /Range LOS/); assert.match(bolt.line, /Drain \(F\/2\)\+1S/); assert.match(bolt.line, /Target 4/);
  assert.equal(bolt.cite, "SR2 p.151");
  assert.equal(bolt.text, "A powerful bolt.");
  assert.equal(hands.name, "Killing Hands · Level 2");
  assert.equal(hands.text, "Hands that kill <= fists. fine.");
  assert.equal(senses.text, "", "a power's Senses note is its choice, not its description");
  assert.equal(senses.line, "Senses: Low-light");
  assert.deepEqual(cardModel(body, ["s1", "p1"]).reference, [], "the table card stays one page: no descriptions");
});

test("imported text can't break a print: a bad character code is dropped, a glyph no font has is left out (r1 #2, #3)", async () => {
  const { htmlText } = await import("../server/sheet/strip.mjs");
  assert.equal(htmlText("a &#x110000; b &#65;"), "a b A");
  const { renderSheet } = await import("../server/sheet/render.mjs");
  const body = newCharacter("Caster");
  body.actor.items.push({ _id: "s1", name: "Odd Spell", type: "spell", system: { force: 2, type: "mana", range: "los", duration: "instant", description: "Glows 🧙 brightly &#x110000;." } });
  const m = sheetModel(body);
  const { runs } = await renderSheet(m, { style: "classic" });
  assert.ok(runs.some(r => /Glows\s+brightly/.test(r.text)), "printed without the emoji");
  assert.ok(cardModel(body, ["s1"]), "the card's model builds too");
  const tall = newCharacter("Caster");
  tall.actor.items.push({ _id: "s2", name: "N\n".repeat(99), type: "spell", system: { force: 1, type: "mana", range: "los\n".repeat(50), duration: "instant", description: "Text." } });
  const [e] = sheetModel(tall).reference;
  assert.doesNotMatch(e.name + e.line, /\n/, "a heading and stats line are one paragraph each (r2)");
  const out = await renderSheet(sheetModel(tall), { style: "classic" });
  assert.ok(out.runs.every(r => r.y + r.h <= out.size[1] - out.margin + 0.5), "nothing below the page");
});

