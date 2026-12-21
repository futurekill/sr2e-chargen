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


test("implants (1.18.0): catalog text by item id, the stats line, only Cybertechnology's table-only tail removed", () => {
  const wired = [...catalog.byId.values()].find(e => e.type === "cyberware" && e.book === "sr2" && /Wired Reflexes/.test(e.name));
  const muscle = entry("bioware", "Muscle Augmentation");
  const t = bookTexts(catalog, [{ _id: "c1", type: "cyberware", _stats: { compendiumSource: wired.uuid } }, { _id: "b1", type: "bioware", _stats: { compendiumSource: muscle.uuid } }]);
  assert.deepEqual(Object.keys(t).sort(), ["b1", "c1"]);
  assert.match(t.b1, /Quickness/);
  const body = newCharacter("Chrome");
  body.actor.items.push(
    { _id: "c1", name: "Wired Reflexes", type: "cyberware", system: { rating: 2, essenceCost: 3, citation: { book: "sr2", page: 300 } } },
    { _id: "c2", name: "Cybereyes", type: "cyberware", system: { essenceCost: 0.2, installed: false, modules: Array.from({ length: 300 }, (_, i) => ({ name: `Option ${i}` })), notes: "Eyes. (Cybertechnology, table p.52, SSC p.86.)" } },
    { _id: "c3", name: "Boosted Reflexes", type: "cyberware", system: { rating: 1, essenceCost: 0.5, citation: { book: "ct", page: 98 }, notes: "(Cybertechnology, table p.98.)" } },
    { _id: "c4", name: "Wired Reflexes", type: "cyberware", system: { rating: 2, essenceCost: 3, grade: "alpha", citation: { book: "ct", page: 99 } } },
    { _id: "c5", name: "Cyberarm", type: "cyberware", system: { essenceCost: 1, citation: { book: "sr2", page: 300 } } },
    { _id: "b1", name: "Muscle Augmentation", type: "bioware", system: { rating: 2, bodyCost: 0.8, citation: { book: "st", page: 35 } } });
  body._texts = { c1: "Faster.", c4: "Faster. (Cybertechnology, table p.99.)", c5: "An arm. (Cybertechnology, table p.98.)", b1: "<p>Stronger.</p>" };
  const ref = sheetModel(body).reference;
  assert.deepEqual(ref.map(e => e.kind), ["cyberware", "cyberware", "cyberware", "cyberware", "bioware"], "a table-only entry (c3) is left out; duplicates both print");
  const [w, eyes, w2, arm, mus] = ref;
  assert.equal(arm.text, "An arm. (Cybertechnology, table p.98.)", "the tail stays when the item cites another book (code r1 #2)");
  assert.equal(w.name, "Wired Reflexes"); assert.equal(w.line, "Rating 2 · Essence 3"); assert.equal(w.cite, "SR2 p.300"); assert.equal(w.text, "Faster.");
  assert.ok(eyes.name.length <= 200 && eyes.name.startsWith("Cybereyes (Option 0"), "a 300-module heading is bounded");
  assert.ok(eyes.name.endsWith(" (spare, not installed)"), "the spare marker survives the cut (code r1 #3)");
  assert.equal(eyes.text, "Eyes. (Cybertechnology, table p.52, SSC p.86.)", "another parenthesis stays");
  assert.equal(w2.text, "Faster."); assert.match(w2.line, /Alpha$/);
  assert.match(mus.line, /^Rating 2 · Standard · Body Cost/); assert.equal(mus.cite, "ST p.35"); assert.equal(mus.text, "Stronger.");
  assert.deepEqual(cardModel(body, ["c1"]).reference, []);
});

test("the description pages' title: unchanged for magic only, else the kinds present", async () => {
  const { referenceTitle } = await import("../server/sheet/model.mjs");
  assert.equal(referenceTitle([{ kind: "spell" }]), "Spells and powers");
  assert.equal(referenceTitle([{ kind: "spell" }, { kind: "power" }, { kind: "cyberware" }]), "Spells, adept powers and cyberware");
  assert.equal(referenceTitle([{ kind: "cyberware" }, { kind: "bioware" }]), "Cyberware and bioware");
  assert.equal(referenceTitle([{ kind: "bioware" }]), "Bioware");
});
