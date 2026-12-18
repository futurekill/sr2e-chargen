/** The Record Sheet style (docs/PLAN-record-sheet.md): the book's fixed boxes, whole rows only, everything else after
 * page 2; the card's filter; the deck, contacts, item partition and program sizes. The fit matrix in sheet.test.mjs
 * runs this style on every fixture × paper × font; these are the record-only checks (plan 7 a–l). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { sheetModel, cardModel, deckOf, programSizeText } from "../server/sheet/model.mjs";
import { renderSheet, PAPER, FONT_SETS } from "../server/sheet/render.mjs";
import { RECORD_GRID, PAGE1, PAGE2, linesOf } from "../server/sheet/record.mjs";
import { cardIds } from "../shared/creation.mjs";
import { deriveProgram } from "../shared/rules.mjs";

const dir = new URL("../content/sr2e-foundryvtt/packs-src/runners/", import.meta.url);
const pregens = readdirSync(dir).filter(f => f.endsWith(".json")).map(f => JSON.parse(readFileSync(new URL(f, dir), "utf8")));
const body = (who, notes = "Notes.") => { const a = structuredClone(pregens.find(p => p.name.includes(who))); return { name: a.name, notes, creation: { options: {}, items: {}, finished: null }, actor: a }; };
const titles = (runs) => runs.filter(r => r.kind === "title").map(r => ({ text: r.text, page: r.page }));
const skill = (i, name = `Skill ${i}`, extra = {}) => ({ _id: `sk${String(i).padStart(14, "0")}`, name, type: "skill", system: { category: "active", rating: 3, concentration: { name: "", rating: 0 }, specialization: { name: "", rating: 0 }, ...extra } });

test("geometry: on both papers every box is inside the content area above the footer, none overlap, the book's line counts", () => {
  for (const [paper, [W, H]] of Object.entries(PAPER)) {
    const G = RECORD_GRID[paper], CW = W - 72, CH = H - 72 - 14;
    for (const keys of [PAGE1, PAGE2]) {
      for (const k of keys) { const [x, y, w, h] = G[k]; assert.ok(x >= 0 && y >= 0 && x + w <= CW + 0.01 && y + h <= CH + 0.01, `${paper}: ${k} inside`); }
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
        const [a, b] = [G[keys[i]], G[keys[j]]];
        assert.ok(!(a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]), `${paper}: ${keys[i]} overlaps ${keys[j]}`);
      }
    }
    assert.ok(linesOf(G.skills[3]) >= 18 && linesOf(G.spells[3]) >= 12 && linesOf(G.armor[3]) >= 4 && linesOf(G.weapons[3]) >= 5 && 2 * linesOf(G.cyber[3]) >= 16, `${paper}: the book's counts`);
  }
});

test("pages 1–2 hold only boxed text: every run lies inside its OWN box; continuation starts on page 3", async () => {
  for (const paper of Object.keys(PAPER)) for (const font of Object.keys(FONT_SETS)) {
    const b = body("Razor", "word ".repeat(2000));
    const { runs, margin } = await renderSheet(sheetModel(b), { style: "record", paper, font });
    const G = RECORD_GRID[paper];
    for (const r of runs.filter(x => x.page <= 2 && x.kind !== "footer")) {
      const ink = { x: r.x, y: r.y + r.size * 0.1, w: r.w, h: r.size * 1.05 };
      assert.ok((r.page === 1 ? PAGE1 : PAGE2).includes(r.sect), `${paper}/${font}: "${r.text}" on page ${r.page} belongs to no box of that page (${r.sect})`);
      const [x, y, w, h] = G[r.sect];
      assert.ok(ink.x >= margin + x - 0.5 && ink.x + ink.w <= margin + x + w + 0.5 && ink.y >= margin + y - 0.5 && ink.y + ink.h <= margin + y + h + 0.5, `${paper}/${font}: "${r.text}" leaves its box ${r.sect}`);
    }
    const t = titles(runs);
    assert.ok(t.some(x => x.text === "VEHICLE" && x.page === 2) && t.some(x => x.text === "CYBERDECK" && x.page === 2), "page 2 has the Vehicle and Cyberdeck boxes, even empty");
    const cont = t.filter(x => /\(CONTINUED\)$/.test(x.text));
    assert.ok(cont.length && cont.every(x => x.page >= 3), `${paper}/${font}: continuations start on page 3 (${cont.map(x => `${x.text}@${x.page}`)})`);
  }
});

test("whole rows: a full Skills box, one row more, and a long last row that continues whole", async () => {
  const n = linesOf(RECORD_GRID.letter.skills[3]);
  const make = (rows) => { const b = body("Silk"); b.actor.items = b.actor.items.filter(i => i.type !== "skill").concat(rows); return b; };
  const full = await renderSheet(sheetModel(make(Array.from({ length: n }, (_, i) => skill(i)))), { style: "record" });
  assert.ok(!titles(full.runs).some(x => x.text === "SKILLS (CONTINUED)"), "exactly full: nothing continues");
  const more = await renderSheet(sheetModel(make(Array.from({ length: n + 1 }, (_, i) => skill(i)))), { style: "record" });
  assert.ok(titles(more.runs).some(x => x.text === "SKILLS (CONTINUED)" && x.page >= 3), "one more: it continues");
  assert.ok(more.runs.some(r => r.page >= 3 && r.text.includes(`Skill ${n}`)), "the last skill is on the continuation page");
  const long = skill(n - 1, "Pistols", { concentration: { name: "Semi-Automatic Pistols of Every Make and Model", rating: 5 }, specialization: { name: "Ares Predator II and Predator III", rating: 7 } });
  const tall = await renderSheet(sheetModel(make([...Array.from({ length: n - 1 }, (_, i) => skill(i)), long])), { style: "record" });
  assert.ok(titles(tall.runs).some(x => x.text === "SKILLS (CONTINUED)"), "a two-line row in the last line continues whole");
  assert.ok(!tall.runs.some(r => r.page === 1 && /Pistols/.test(r.text)), "none of it on page 1");
});

test("whole rows in every ruled box: full, one more, and a long last row (Spells, Weapons, Cyberware, Armor/Gear, Contacts)", async () => {
  for (const paper of Object.keys(PAPER)) {
    const G = RECORD_GRID[paper];
    const cases = [
      ["spells", "SPELLS", (i, long) => ({ _id: `sp${String(i).padStart(14, "0")}`, name: long ? "Spell With A Name So Long It Wraps Onto Two Lines" : `Spell ${i}`, type: "spell", system: { category: "combat", type: "mana", range: "los", duration: "instant", force: 3, drainCode: "(F / 2)M", target: "4" } })],
      ["weapons", "WEAPONS", (i, long) => ({ _id: `wp${String(i).padStart(14, "0")}`, name: long ? "Weapon With A Name So Long It Wraps Onto Two Lines" : `Gun ${i}`, type: "weapon", system: { weaponType: "firearm", skill: "firearms", damageCode: "6M", concealability: 5, reach: 0, firingModes: { sa: true }, ranges: { short: 5, medium: 20, long: 40, extreme: 60 }, ammo: { current: 10, max: 10, type: "pistol" } } })],
      ["cyber", "CYBERWARE", (i, long) => ({ _id: `cy${String(i).padStart(14, "0")}`, name: long ? "Cyberware With A Name So Long It Wraps Onto Two Lines Or More" : `Implant ${i}`, type: "cyberware", system: { installed: true, essenceCost: 0, attributeMods: {} } })],
      ["contacts", "CONTACTS AND INFORMATION", (i, long) => ({ _id: `ct${String(i).padStart(14, "0")}`, name: long ? "A Contact With A Very Long Name Indeed That Must Wrap Onto A Second Line Of The Box" : `Contact ${i}`, type: "contact", system: { contactType: "contact", archetype: "Fixer", loyalty: 1, archetypes: [] } })]
    ];
    for (const [k, title, mk] of cases) {
      const per = k === "cyber" ? 2 : 1, n = linesOf(G[k][3], k !== "contacts") * per;
      const base = k === "weapons" ? 1 : 0;   // the Unarmed Strike takes a Weapons line
      const make = (count, long = false) => { const b = body("Silk"); b.actor.items = b.actor.items.filter(i => !["spell", "weapon", "cyberware", "contact"].includes(i.type)); for (let i = 0; i < count; i++) b.actor.items.push(mk(i, long && i === count - 1)); return b; };
      const cont = (runs) => titles(runs).some(x => x.text === `${title} (CONTINUED)`) || (k === "cyber" && titles(runs).some(x => x.text === "CYBERWARE AND BIOWARE (CONTINUED)")) || (k === "contacts" && titles(runs).some(x => x.text === "CONTACTS (CONTINUED)"));
      assert.ok(!cont((await renderSheet(sheetModel(make(n - base)), { style: "record", paper })).runs), `${paper} ${k}: exactly full, nothing continues`);
      assert.ok(cont((await renderSheet(sheetModel(make(n - base + per)), { style: "record", paper })).runs), `${paper} ${k}: one more line continues`);
      if (k !== "cyber") {
        const tall = await renderSheet(sheetModel(make(n - base, true)), { style: "record", paper });
        assert.ok(cont(tall.runs), `${paper} ${k}: a two-line last row continues whole`);
        assert.ok(!tall.runs.some(r => r.page <= 2 && /So Long|Very Long/.test(r.text)), `${paper} ${k}: none of it in the fixed box`);
      }
    }
    // Armor/Gear: what doesn't fit goes to page 2's Game Notes/Gear, not to a continuation (r2 #3).
    const b = body("Silk"); for (let i = 0; i < 6; i++) b.actor.items.push({ _id: `gr${String(i).padStart(14, "0")}`, name: `Gadget ${i}`, type: "gear", system: { quantity: 1 } });
    const { runs } = await renderSheet(sheetModel(b), { style: "record", paper });
    assert.ok(runs.some(r => r.text === "Gadget 5" && r.page === 2 && r.sect === "gameNotes"), `${paper}: armor/gear overflow lands in Game Notes/Gear`);
  }
});

test("notes: a word longer than a line is split exactly; nothing is lost between page 2 and the continuation", async () => {
  const word = "x".repeat(1200), b = body("Razor", `Before. ${word} After.`);
  const { runs, cells } = await renderSheet(sheetModel(b), { style: "record" });
  assert.equal(runs.filter(r => r.cell === "notes").map(r => r.text).join("").replace(/\s+/g, ""), cells.notes.replace(/\s+/g, ""));
  const nb = await renderSheet(sheetModel(body("Razor", `${word} \u00a0${"B".repeat(100)}`)), { style: "record" });
  assert.ok(nb.runs.filter(r => r.cell === "notes").some(r => r.text.includes("\u00a0B")), "a no-break space that starts the continuation stays");
});

test("vehicles: a long second name and an unbroken mount note continue whole, with no space added", async () => {
  const note = "y".repeat(1200), long = "Z".repeat(237), b = body("Razor");
  const veh = (name, items = []) => ({ source: { name, type: "vehicle", system: { handling: 4, speed: 30, body: 2, armor: 0, signature: 2, pilot: 1 }, items } });
  b.vehicles = { a: veh("Bike", [{ name: note, type: "weapon", flags: { sr2e: { mount: "firmpoint" } } }]), b: veh(long) };
  const { runs } = await renderSheet(sheetModel(b), { style: "record" });
  const text = runs.map(r => r.text).join("");
  assert.ok(text.includes(long), "the whole second name prints");
  const notes = runs.filter(r => /^y+/.test(r.text) || r.text.startsWith(note.slice(0, 5))).map(r => r.text).join("").replace(/[^y]/g, "");
  assert.equal(notes.length, 1200, "every character of the note, once");
  assert.ok(!/y y/.test(runs.filter(r => r.page > 2).map(r => r.text).join("\n")), "no space inside the broken word");
  const nl = body("Razor");
  nl.vehicles = { a: veh("Bike", [{ name: `${"A".repeat(10)}\n${"B".repeat(1100)}`, type: "weapon", flags: { sr2e: { mount: "firmpoint" } } }]) };
  const bs = (await renderSheet(sheetModel(nl), { style: "record" })).runs.filter(r => /^B{5}/.test(r.text)).map(r => r.text).join("").replace(/[^B]/g, "");
  assert.equal(bs.length, 1100, "a newline in the note loses nothing");
  nl.vehicles.a.source.items[0].name = `${"A".repeat(10)}\n\u00a0${"B".repeat(1100)}`;   // a printed leading space is kept
  const bs2 = (await renderSheet(sheetModel(nl), { style: "record" })).runs.map(r => r.text).filter(t => /B{5}/.test(t)).join("").replace(/[^B]/g, "");
  assert.equal(bs2.length, 1100, "a leading no-break space loses nothing");
  nl.vehicles.a.source.items[0].name = `${"A\n".repeat(6)}\u00a0${"B".repeat(1100)}`;   // the no-break space starts the continuation
  const rest = (await renderSheet(sheetModel(nl), { style: "record" })).runs.filter(r => r.page > 2).map(r => r.text).join("");
  assert.ok(rest.includes("\u00a0B"), "the continuation keeps its leading no-break space");
});

test("a character with no deck: persona programs go to Game Notes, the deck box stays blank; melee Reach 0 prints", () => {
  const b = body("Glitch");
  b.actor.items = b.actor.items.filter(i => !(i.type === "gear" && i.system.category === "cyberdeck"));
  b.actor.system.cyberdeck = { mpcp: 0 };   // and no deck values typed on the character (the fallback)
  const m = sheetModel(b);
  assert.equal(m.record.deck, null);
  assert.ok(Object.values(m.record.slots).every(l => l.length === 0));
  assert.ok(m.record.gameNotes.some(r => /^Bod/.test(r.cells[0])), "the Bod program is a Game Notes row");
  const tiger = sheetModel(body("Tiger"));
  assert.equal(tiger.detail.weapons[tiger.rowIds.attacks[0]].reach !== "", true);
  const gun = sheetModel(body("Razor")), id = gun.rowIds.attacks.find(x => gun.detail.weapons[x].type === "Firearm");
  assert.equal(gun.detail.weapons[id].reach, "", "a firearm has no reach");
  const fist = Object.values(gun.detail.weapons).find(w => w.type === "Melee" && w.damage.includes("Str"));
  assert.ok(fist.reach !== "", "the fist's Reach 0 prints");
});

test("dice pools: three beside Combat Pool in the box, the rest continue", async () => {
  const m = sheetModel(body("Glitch"));
  m.pools = [["Combat", "8"], ["Magic", "4"], ["Astral", "6"], ["Hacking", "9"], ["Control", "5"], ["Task (Rigger 2 rules)", "3"]];
  const { runs } = await renderSheet(m, { style: "record" });
  assert.ok(runs.some(r => r.page === 1 && r.text === "Hacking pool"), "the fourth pool is in the box");
  assert.ok(titles(runs).some(x => x.text === "DICE POOLS (CONTINUED)"));
  assert.ok(runs.some(r => r.page >= 3 && r.text === "Control pool") && runs.some(r => r.page >= 3 && /Task/.test(r.text)), "the fifth and sixth continue");
});

test("the logo is inside the page and under no text", async () => {
  for (const paper of Object.keys(PAPER)) {
    const { runs, shapes, size: [W, H], margin } = await renderSheet(sheetModel(body("Razor")), { style: "record", paper });
    const logo = shapes.find(s => s.kind === "logo");
    assert.ok(logo && logo.page === 1 && logo.x >= margin && logo.x + logo.w <= W - margin && logo.y >= margin && logo.y + logo.h <= H - margin);
    for (const r of runs.filter(x => x.page === 1)) assert.ok(!(r.x < logo.x + logo.w && logo.x < r.x + r.w && r.y < logo.y + logo.h && logo.y < r.y + r.h * 0.8), `"${r.text}" over the logo`);
  }
});

test("card: rows keep their own ids; an unticked weapon and spell never print; an overfull card is refused by section", async () => {
  const b = body("Hexen"), all = cardIds(b);
  const spell = b.actor.items.find(i => i.type === "spell"), gun = b.actor.items.find(i => i.type === "weapon");
  const m = cardModel(b, all.filter(id => id !== spell._id && id !== gun._id));
  for (const k of Object.keys(m.rowIds)) assert.equal(m.rowIds[k].length, m[k].length, `${k}: ids aligned with rows`);
  m.spells.forEach((row, i) => assert.equal(row[0], b.actor.items.find(x => x._id === m.rowIds.spells[i]).name, "row i is item i"));
  const { runs, pages } = await renderSheet(m, { style: "record" });
  assert.equal(pages, 1);
  const text = runs.map(r => r.text).join(" ");
  assert.ok(!text.includes(spell.name) && !text.includes(gun.name), "unticked rows don't print");
  const crowd = body("Razor");
  for (let i = 0; i < 80; i++) crowd.actor.items.push({ _id: `cw${String(i).padStart(14, "0")}`, name: `Wired Thing ${i}`, type: "cyberware", system: { installed: true, essenceCost: 0, attributeMods: {} } });
  await assert.rejects(renderSheet(cardModel(crowd, cardIds(crowd)), { style: "record" }), (e) => e.overflow?.some(o => o.section === "Cyberware" && o.rows > 0) && /Untick/.test(e.message));
});

test("deck: the active gear deck, a working cranial deck, the authored values, or none", () => {
  const g = body("Glitch").actor;
  assert.match(deckOf(g).name, /Fuchi Cyber-6/);
  const cranial = { items: [{ _id: "c1", name: "Cranial Deck", type: "cyberware", system: { cranialDeck: true, installed: true, deck: { active: true, mpcp: 4, hardening: 1, activeMemory: 100, storageMemory: 200, loadSpeed: 20, ioSpeed: 40, response: 0 } } }], system: {} };
  assert.equal(deckOf(cranial).mpcp, 4);
  assert.equal(deckOf({ ...cranial, items: [{ ...cranial.items[0], system: { ...cranial.items[0].system, installed: false } }] }), null, "a spare cranial deck runs nothing");
  assert.equal(deckOf({ items: [], system: { cyberdeck: { mpcp: 5, hardening: 2 } } }).mpcp, 5, "the authored fallback");
  assert.equal(deckOf({ items: [], system: {} }), null);
});

test("contacts: each kind in its own words (an enemy's number is animosity)", () => {
  const b = body("Whisper");
  const c = (contactType, extra = {}) => ({ _id: `ct${contactType.padEnd(14, "0")}`, name: `The ${contactType}`, type: "contact", system: { contactType, archetype: "Fixer", loyalty: 3, members: 0, archetypes: [], ...extra } });
  b.actor.items.push(c("buddy"), c("friend"), c("gang", { members: 7 }), c("follower", { archetypes: ["Decker", "Rigger", "Mage", "Samurai", "Face"] }), c("enemy"));
  const lines = sheetModel(b).contacts.map(x => x.text);
  assert.ok(lines.includes("The buddy — Fixer · Buddy · Loyalty 3"));
  assert.ok(lines.includes("The friend — Fixer · Friend for Life · Loyalty 3"));
  assert.ok(lines.includes("The gang — gang, 7 members · Loyalty 3"));
  assert.ok(lines.includes("The follower — followers: Decker, Rigger, Mage, Samurai, Face"));
  assert.ok(lines.includes("The enemy — enemy, Fixer · Animosity 3"));
});

test("partition: every item is exactly one row (a cyber weapon's Weapons line is a reference)", () => {
  const b = body("Glitch");
  b.actor.items.push({ _id: "spur000000000001", name: "Hand Razors", type: "cyberware", system: { isWeapon: true, installed: true, essenceCost: 0.1, attributeMods: {}, damageCode: "(Str)L", concealability: 9, reach: 0 } },
    { _id: "life000000000001", name: "Low Lifestyle", type: "lifestyle", system: {} });
  const m = sheetModel(b), seen = new Map(), add = (id) => seen.set(id, (seen.get(id) ?? 0) + 1);
  const refs = new Set(m.rowIds.attacks.filter(id => m.detail.weapons[id].ref));
  ["skills", "spells", "cyberware", "bioware"].forEach(k => m.rowIds[k].forEach(add));
  m.rowIds.attacks.filter(id => !refs.has(id)).forEach(add);
  [...m.record.armorGear, ...m.record.gameNotes, ...m.contacts].forEach(r => (r.ids ?? [r.id]).forEach(add));   // a soft row stands for its chips
  Object.values(m.record.slots).flat().forEach(p => add(p.id));
  if (m.record.deck?.id) add(m.record.deck.id);
  for (const i of b.actor.items) assert.equal(seen.get(i._id), 1, `${i.type} ${i.name}`);
  assert.ok(refs.has("spur000000000001"), "the cyber weapon's attack line is a reference");
});

test("program sizes come from Foundry's deriveProgram; a size that differs by setting is shown, labelled", () => {
  const bod = { name: "Bod (Rating 4)", system: { rating: 4, multiplier: 1 } };
  assert.equal(programSizeText(bod), String(deriveProgram(bod.name, bod.system, {}).size));
  const attack = { name: "Attack", system: { rating: 4, multiplier: 1.5, damageLevel: "S" } };
  const core = deriveProgram(attack.name, attack.system, {}).size, vr2 = deriveProgram(attack.name, attack.system, { vr2: true }).size;
  assert.notEqual(core, vr2, "the fixture differs under VR2.0");
  assert.match(programSizeText(attack), new RegExp(`^${core} \\(VR2\\.0: ${vr2}`));
});

test("softs: one row a name and rating, naming each chip's skill; a pre-1.17.0 stack keeps its count", () => {
  const b = body("Glitch"), soft = (id, n, skill, rating, quantity = 1) => ({ _id: id.padEnd(16, "0"), name: n, type: "gear", system: { category: "skillsoft", grantedSkill: skill, rating, quantity } });
  b.actor.items.push(soft("so1", "ActiveSoft", "Pistols", 3), soft("so2", "ActiveSoft", "Stealth", 3), soft("so3", "ActiveSoft", "Athletics", 4),
    soft("so4", "LinguaSoft", "Japanese", 6, 2), soft("so5", "KnowSoft", "", 3));
  const m = sheetModel(b), rows = m.record.armorGear.filter(r => /Soft/.test(r.cells[0]));
  assert.deepEqual(rows.map(r => r.cells), [["ActiveSoft: Pistols, Stealth", "R3"], ["ActiveSoft: Athletics", "R4"], ["LinguaSoft: Japanese ×2", "R6"], ["KnowSoft: —", "R3"]]);
  assert.deepEqual(rows[0].ids, ["so1".padEnd(16, "0"), "so2".padEnd(16, "0")]);
  assert.deepEqual(m.gear.filter(r => /Soft/.test(r[0])).map(r => r.slice(0, 2)), rows.map(r => r.cells));
});
