/** M5d (docs/PLAN-M5d.md): Edges and Flaws at creation (Shadowrun Companion p.22–35). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCatalog } from "../tools/build-catalog.mjs";
import { newCharacter, applyOp, validate } from "../shared/creation.mjs";
import { derive } from "../shared/derive.mjs";

const root = new URL("../", import.meta.url);
const catalog = buildCatalog({ pins: JSON.parse(readFileSync(new URL("content-pins.json", root), "utf8")).content, contentDir: new URL("content", root).pathname });
const byId = new Map(catalog.entries.map(e => [e.id, e])), lookup = (id) => byId.get(id) ?? null;
const BOOKS = catalog.books.map(b => b.key);
const run = (b, ops) => ops.reduce((x, o) => applyOp(x, o, lookup, { now: 1, catalogBooks: BOOKS }), b);
const qid = (name) => { const e = catalog.entries.find(x => x.type === "quality" && x.book === "sc" && x.name === name); assert.ok(e, name); return e.id; };
const rec = (b, name) => Object.keys(b.creation.items).find(k => b.creation.items[k].name === name);
const item = (b, name) => b.actor.items.find(i => i.name === name);
const concept = (b) => validate(b).problems.filter(p => p.step === "concept" && p.severity === "error").map(p => p.text);
const ATTRS = ["body", "quickness", "strength", "charisma", "intelligence", "willpower"];
const base = (n = 5) => run(newCharacter("Edgy"), [{ op: "setBooks", books: ["sc"] }, ...ATTRS.map(attr => ({ op: "setAttribute", attr, base: n }))]);
const add = (b, name, choices = {}) => {
  b = run(b, [{ op: "addItem", catalogId: qid(name) }]);
  return Object.keys(choices).length ? run(b, [{ op: "setItem", itemId: rec(b, name), choices: { ...b.creation.items[rec(b, name)].choices, ...choices } }]) : b;
};

test("balanced Edges and Flaws pass; Lightning Reflexes 4 gives Reaction +2; an unbalanced set is an error with the Companion cited", () => {
  let b = add(base(), "Lightning Reflexes", { points: 4 });
  const before = derive({ actor: base().actor }).reaction;
  assert.equal(derive({ actor: b.actor }).reaction, before + 2);
  assert.match(concept(b).join(), /must balance to 0/);
  assert.equal(validate(b).problems.find(p => /balance/.test(p.text)).cite.book, "sc");
  b = add(b, "Allergy", { points: -4, detail: "Silver" });
  assert.deepEqual(concept(b), []);
  assert.equal(item(b, "Allergy").system.notes, "Silver");
  assert.equal(item(add(b, "Phobia", { points: -1, detail: "<b>spiders</b> & snakes" }), "Phobia").system.notes, "bspiders/b & snakes", "markup characters dropped, plain text kept");
});

test("Bonus Attribute Point: priced 2 past the racial maximum; Exceptional Attribute lets it through", () => {
  let b = add(base(5), "Bonus Attribute Point", { attribute: "body", gain: 2 });
  assert.equal(item(b, "Bonus Attribute Point").system.pointValue, 3, "5 → 6 costs 1, 6 → 7 costs 2");
  assert.ok(validate(b).problems.some(p => p.step === "attributes" && /Body is 7 .*maximum is 6/.test(p.text)));
  b = add(b, "Exceptional Attribute", { attribute: "body" });
  assert.ok(!validate(b).problems.some(p => p.step === "attributes" && /Body/.test(p.text)));
  assert.equal(derive({ actor: b.actor }).attributes.body, 7);
  b = add(b, "Infirm", { points: -5 });
  assert.deepEqual(concept(b), [], "3 + 2 − 5 = 0");
});

test("budget effects: Bonus Skill Point adds skill points; Bonus Force Point only for a magician; Extra Contact asks for a third free contact", () => {
  let b = run(base(), [{ op: "setPriority", category: "skills", letter: "C" }, { op: "setPriority", category: "resources", letter: "D" }]);
  b = add(b, "Bonus Skill Point", { points: 2 });
  assert.equal(validate(b).budgets.skills.total, 24 + 2);
  b = add(b, "Bonus Force Point", { points: 1 });
  assert.equal(validate(b).budgets.forcePoints.total, 0, "a mundane gets no Force Points");
  assert.equal(validate(run(b, [{ op: "setMagic", type: "full_magician" }])).budgets.forcePoints.total, 15 + 2);
  b = add(b, "Extra Contact");
  assert.ok(validate(b).problems.some(p => /Choose your 3 free contacts/.test(p.text)));
});

test("the magically active values (Blind −6, −2 for a magician); a value off the table refused; a copy refused; only with the Companion", () => {
  let b = add(add(base(), "Blind", { points: -2 }), "Photographic Memory");
  assert.match(concept(b).join(), /worth -6 \(not magically active\), not -2/);
  assert.deepEqual(concept(run(b, [{ op: "setMagic", type: "physical_adept" }])).filter(t => /Blind/.test(t)), []);
  assert.throws(() => run(b, [{ op: "setItem", itemId: rec(b, "Blind"), choices: { ...b.creation.items[rec(b, "Blind")].choices, points: -3 } }]), /points is one of/);
  assert.match(concept(add(b, "Photographic Memory")).join(), /taken twice/);
  assert.throws(() => run(newCharacter("No book"), [{ op: "addItem", catalogId: qid("Bravery") }]), /isn't turned on/);
});

test("the sheet lists them; Will to Live raises the overflow", async () => {
  const b = add(add(base(), "Will to Live", { points: 2 }), "Dark Secret");
  assert.equal(derive({ actor: b.actor }).monitors.overflow, derive({ actor: base().actor }).monitors.overflow + 2);
  const { sheetModel } = await import("../server/sheet/model.mjs");
  assert.deepEqual(sheetModel(b).qualities.map(r => r.slice(0, 2)), [["Will to Live", "+2"], ["Dark Secret", "-2"]]);
});

test("Cyberpirates and Rigger 2 Edges and Flaws, from their own pages: Connected 3 or 5, Gremlins −1 to −4; cited to their book", () => {
  const id = (book, name) => { const e = catalog.entries.find(x => x.type === "quality" && x.book === book && x.name === name); assert.ok(e, name); return e.id; };
  let b = run(newCharacter("Pirate"), [{ op: "setBooks", books: ["cp", "r2"] }, { op: "addItem", catalogId: id("cp", "Connected") }, { op: "addItem", catalogId: id("r2", "Gremlins") }]);
  b = run(b, [{ op: "setItem", itemId: rec(b, "Connected"), choices: { ...b.creation.items[rec(b, "Connected")].choices, points: 5 } }]);
  assert.match(concept(b).join(), /balance to 0/);
  b = run(b, [{ op: "setItem", itemId: rec(b, "Gremlins"), choices: { ...b.creation.items[rec(b, "Gremlins")].choices, points: -4 } }]);
  assert.match(concept(b).join(), /balance to 0/, "+5 − 4 = +1");
  b = run(b, [{ op: "addItem", catalogId: id("cp", "Braggart") }]);
  assert.deepEqual(concept(b), []);
  assert.throws(() => run(b, [{ op: "setItem", itemId: rec(b, "Connected"), choices: { ...b.creation.items[rec(b, "Connected")].choices, points: 4 } }]), /points is one of 3, 5/);
});

test("sum-to-10 (Companion p.20): letters repeat without swapping; the levels add up to at most 10; not for a shapeshifter", () => {
  assert.throws(() => run(newCharacter("No book"), [{ op: "setMethod", method: "sumto10" }]), /turn it on/);
  let b = run(newCharacter("Sum"), [{ op: "setBooks", books: ["sc"] }, { op: "setMethod", method: "sumto10" },
    ...[["race", "C"], ["magic", "C"], ["attributes", "C"], ["skills", "C"], ["resources", "C"]].map(([category, letter]) => ({ op: "setPriority", category, letter }))]);
  assert.deepEqual(Object.values(b.actor.system.chargen.priorities), ["C", "C", "C", "C", "C"]);
  assert.ok(!validate(b).problems.some(p => p.step === "priorities" && p.severity === "error"), "2 × 5 = 10");
  b = run(b, [{ op: "setPriority", category: "race", letter: "A" }]);
  assert.match(validate(b).problems.filter(p => p.step === "priorities").map(p => p.text).join(), /add up to 12/);
  assert.throws(() => run(b, [{ op: "setBooks", books: [] }]), /comes from sc/);
  b = run(b, [{ op: "setMethod", method: "standard" }]);
  assert.match(validate(b).problems.filter(p => p.step === "priorities").map(p => p.text).join(), /used twice/);
  assert.throws(() => run(b, [{ op: "setMethod", method: "lottery" }]), /Standard, sum-to-10 or point-based/);
});

test("point-based design (Companion p.20–21): Building Points price every part; an overrun can't finish; the choices are bounded", async () => {
  let b = run(newCharacter("Points"), [{ op: "setBooks", books: ["sc"] }, { op: "setMethod", method: "points" },
    { op: "setPoints", buildingPoints: 100, nuyenTier: 400000, forcePointTrade: 0, qualitiesUseBP: false },
    ...["body", "quickness", "strength", "charisma", "intelligence", "willpower"].map(attr => ({ op: "setAttribute", attr, base: 4 }))]);
  const v = validate(b);
  assert.deepEqual([v.budgets.buildingPoints.parts.attributes, v.budgets.buildingPoints.parts.resources, v.budgets.resources.total], [48, 20, 400000]);
  assert.ok(!v.problems.some(p => p.step === "priorities" && p.severity !== "warning"), "no letters to choose");
  b = run(b, [{ op: "setMetatype", race: "troll" }, { op: "setMagic", type: "full_magician" }, { op: "setPoints", buildingPoints: 100, nuyenTier: 1000000, forcePointTrade: 5, qualitiesUseBP: false }]);
  const over = validate(b);
  assert.match(over.problems.map(p => p.text).join(), /113 Building Points spent; the allotment is 100/, "troll 10 + magician 20 + attributes 48 + 1,000,000¥ 30 + 5 traded = 113");
  assert.equal(over.finishable, false);
  assert.throws(() => run(b, [{ op: "setPoints", buildingPoints: 100, nuyenTier: 123, forcePointTrade: 0, qualitiesUseBP: false }]), /nuyen tier/);
  assert.throws(() => run(b, [{ op: "setPoints", buildingPoints: 100, nuyenTier: 500, forcePointTrade: -16, qualitiesUseBP: false }]), /−15 to 500/);
  const { sheetModel } = await import("../server/sheet/model.mjs");
  assert.match(Object.fromEntries(sheetModel(b).header).Creation, /Point-based, 1\d\d of 100 Building Points/);
  // The Fohawk header's boxes (1.18.1): the parts in Building Points, Force Points traded shown when used, the
  // biggest part marked; finished = the parts finishing stored; imported = the allotment, never "?".
  assert.deepEqual(sheetModel(b).priorities, [["RACE", "10", false], ["MAGIC", "20", false], ["ATTR", "48", true], ["SKILLS", "0", false], ["RES", "30", false], ["FORCE", "5", false]]);
  const done = structuredClone(b);
  done.creation.finished = { at: 1, buildingPoints: 97, buildingPointParts: { race: 10, magic: 0, attributes: 40, skills: 40, resources: 7, forcePoints: 0, qualities: -3 } };
  assert.deepEqual(sheetModel(done).priorities.map(([k, v, top]) => `${k} ${v}${top ? "*" : ""}`), ["RACE 10", "MAGIC 0", "ATTR 40*", "SKILLS 40", "RES 7", "EDGES −3"], "the first of equal parts is marked");
  assert.match(Object.fromEntries(sheetModel(done).header).Creation, /^Point-based, 97 of 100 Building Points$/);
  const imported = structuredClone(b);
  imported.creation.finished = { at: 1 };
  assert.deepEqual(sheetModel(imported).priorities, [["BP", "100", true]]);
  assert.equal(Object.fromEntries(sheetModel(imported).header).Creation, "Point-based, 100 Building Points");
  // A priority build keeps its letters; A is the marked one, wherever it is (was always the first box).
  const prio = run(newCharacter("Letters"), ["race:E", "magic:D", "attributes:A", "skills:B", "resources:C"].map(s => ({ op: "setPriority", category: s.split(":")[0], letter: s.split(":")[1] })));
  assert.deepEqual(sheetModel(prio).priorities.map(([k, v, top]) => `${k} ${v}${top ? "*" : ""}`), ["RACE E", "MAGIC D", "ATTR A*", "SKILLS B", "RES C"]);
});

test("Magical Talent (Companion p.33): one spell of the edge's category at Force = starting Magic − 1, no Force Points; Magic 1 or more", () => {
  const spell = (name) => catalog.entries.find(x => x.type === "spell" && x.book === "sr2" && x.name === name).id;
  const prio = ["race:E", "magic:B", "attributes:C", "skills:A", "resources:D"].map(s => ({ op: "setPriority", category: s.split(":")[0], letter: s.split(":")[1] }));
  let b = run(base(), [...prio, { op: "setMagic", type: "physical_adept" }]);
  b = add(b, "Magical Talent: Combat Spells");
  b = run(b, [{ op: "addItem", catalogId: spell("Mana Dart") }]);
  const sid = rec(b, "Mana Dart"), magic = validate(b).magic;
  b = run(b, [{ op: "setItem", itemId: sid, choices: { force: magic - 1 } }]);
  let t = validate(b).problems.map(p => p.text).join("\n");
  assert.doesNotMatch(t, /Mana Dart/, "the talent spell is legal");
  assert.equal(validate(b).budgets.forcePoints.spent, 0, "innate: no Force Points");
  b = run(b, [{ op: "setItem", itemId: sid, choices: { force: magic - 2 } }]);
  assert.match(validate(b).problems.map(p => p.text).join("\n"), new RegExp(`Mana Dart: a Magical Talent spell's Force is the starting Magic − 1, so ${magic - 1}`));
  b = run(b, [{ op: "setItem", itemId: sid, choices: { force: magic - 1 } }, { op: "addItem", catalogId: spell("Manaball") }, { op: "addItem", catalogId: spell("Invisibility") }]);
  t = validate(b).problems.map(p => p.text).join("\n");
  assert.match(t, /Manaball: Magical Talent gives one combat spell, no more/);
  assert.match(t, /Invisibility: only a full magician learns spells \(or a character with Magical Talent for illusion spells/);
  const mundane = add(run(base(), [...prio]), "Magical Talent: Astral Sight");
  assert.ok(concept(mundane).some(x => /Magical Talent: Astral Sight: only a magically active character/.test(x)));
});
