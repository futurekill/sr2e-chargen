/** The printable sheet's fit test (docs/PLAN.md "Exports", docs/PLAN-sheet.md §4 + drafts 2–3): every fixture × paper
 * × font — nothing missing, nothing outside the safe area, nothing overlapping, nothing under the size floor — checked
 * on the renderer's placed runs AND on the text pdf.js reads back from the PDF. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { sheetModel, plain } from "../server/sheet/model.mjs";
import { renderSheet, SheetError, PAPER, FONT_SETS, STYLES, HEAD_FACES } from "../server/sheet/render.mjs";
import { SHEET_STYLES } from "../shared/sheet-styles.mjs";
import { newCharacter } from "../shared/creation.mjs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const dir = new URL("../content/sr2e-foundryvtt/packs-src/runners/", import.meta.url);
const pregens = readdirSync(dir).filter(f => f.endsWith(".json")).map(f => JSON.parse(readFileSync(new URL(f, dir), "utf8")));
const asBody = (a, notes = "") => ({ name: a.name, notes, creation: { options: {}, items: {}, finished: null }, actor: a });

/** A stress character: long names, many rows, unbreakable words, non-Latin text, long notes. */
function stress() {
  const a = structuredClone(pregens.find(p => /Razor/.test(p.name)));
  a.name = "Ж".repeat(10) + " " + "Long-Named Street Samurai of the Redmond Barrens, Second Of His Name Who Never Sleeps".slice(0, 100);
  const long = "Supercalifragilisticexpialidocious-Ultra-Heavy-Assault-Cannon-Of-Doom";   // 69 chars, no space
  for (let i = 0; i < 40; i++) a.items.push({ _id: `zz${String(i).padStart(14, "0")}`, name: i % 3 ? `${long} ${i}` : `Ελληνικά καλώδια Tiếng Việt item ${i}`, type: "gear", system: { quantity: 1, citation: { book: "sr2", page: "250" } } });
  for (let i = 0; i < 60; i++) a.items.push({ _id: `zy${String(i).padStart(14, "0")}`, name: `Knowledge: The Complete Underworld History of Seattle Volume ${i}`, type: "skill", system: { category: "knowledge", rating: 3, concentration: { name: "", rating: 0 }, specialization: { name: "", rating: 0 } } });
  // Spells and powers (1.12.0): a description longer than a column continues in the next column and page.
  a.items.push({ _id: "zw00000000000001", name: "Spell With The Longest Description", type: "spell", system: { force: 6, type: "mana", range: "los", duration: "sustained", drainCode: "(F/2)+2S", target: "4", category: "manipulation",
    description: ("<p>Words of the spell, " + long + " &amp; more.</p>").repeat(60) } });
  for (let i = 0; i < 12; i++) a.items.push({ _id: `zv${String(i).padStart(14, "0")}`, name: `Adept Power ${i}`, type: "adept_power", system: { level: 2, notes: `What power ${i} does, in a sentence or two. `.repeat(4) } });
  return asBody(a, ("A paragraph of notes that goes on. " + long + " ").repeat(120));
}
/** One cyberware row with hundreds of module names: taller than a page (code review r1 #3). */
function hugeRow() {
  const a = structuredClone(pregens.find(p => /Razor/.test(p.name)));
  a.name = "W".repeat(200);   // a 200-character name: the header wraps, the footer doesn't repeat it (r1 #1)
  a.items.push({ _id: "zx00000000000001", name: "Cybereyes", type: "cyberware", system: { installed: true, essenceCost: 0.2, capacity: 0.5, attributeMods: {},
    modules: Array.from({ length: 300 }, (_, i) => ({ name: `Accessory number ${i}`, essenceCost: 0 })), notes: "What the eyes do. ".repeat(40) } });
  // Implant descriptions (1.18.0): a bioware with text, so the huge row's heading goes through the description pages too.
  a.items.push({ _id: "zx00000000000002", name: "Muscle Augmentation", type: "bioware", system: { rating: 2, bodyCost: 0.8, citation: { book: "st", page: 35 }, notes: "Stronger muscles. ".repeat(20) } });
  return asBody(a, "x".repeat(30000));   // long notes print in full (r1 #2)
}
const FIXTURES = [["huge row", hugeRow()], ["new character", { ...newCharacter("Blank Slate") }], ...pregens.map(p => [p.name, asBody(p, "Notes.")]), ["stress", stress()]];
const squash = (s) => String(s).replace(/\s+/g, "");
/** Every string the model holds (what must appear on the sheet); the Fohawk style draws the attribute row, the stat
 * strip and the priorities instead of the Classic tables. */
const layoutOf = (style) => SHEET_STYLES.find(s => s.key === style).layout;
/** The Record Sheet (docs/PLAN-record-sheet.md) prints the book's boxes: every value it holds, in its own words. */
const recordStrings = (m) => {
  const d = m.detail, ids = m.rowIds, v = m.vehicleStats?.[0], deck = m.record.deck;
  return [m.title, m.bio.race, ...m.header.filter(([k]) => !["Metatype", "Karma Pool", "Good Karma", "Total Karma"].includes(k)).map(([k, x]) => `${k}: ${x}`),
    ...m.attributes.map(([, x]) => x), ...m.pools.flat().filter(x => x !== "Combat"), ...m.stats.filter(([k]) => /Karma/.test(k)).map(([, x]) => x),
    ...m.skills.flatMap(sk => [sk[2] ? `${sk[0]} (${sk[2]})` : sk[0], sk[1]]),
    ...m.spells.flatMap((row, i) => { const x = d.spells[ids.spells[i]]; return [`${row[0]} (${x.force})`, x.type, x.range, x.target, x.duration, x.drain]; }),
    ...m.cyberware.flatMap(c => [c[0], [c[1], c[2]].filter(Boolean).join(" · ")]), ...(m.bioware ?? []).flatMap(c => [c[0], [c[1], c[2]].filter(Boolean).join(" · ")]),
    ...m.attacks.flatMap((a, i) => { const w = d.weapons[ids.attacks[i]]; return [w.ref ? `${a[0]} (cyberware)` : a[0], w.type, w.conceal, w.reach, w.mode, w.short, w.medium, w.long, w.extreme, w.ammo, w.damage || a[1], w.mods]; }),
    ...m.record.armorGear.flatMap(r => r.cells), ...m.record.gameNotes.flatMap(r => r.cells), ...(m.contacts ?? []).map(c => c.text),
    ...(v ? [v.name, v.handling, v.speed, v.body, v.armor, v.signature, v.pilot, v.notes] : []), ...m.vehicles.slice(1).flat(),
    ...(deck ? [deck.name, deck.mpcp, deck.hardening, deck.memory, deck.storage, deck.load, deck.io, deck.response].map(String) : []),
    ...Object.values(m.record.slots).flat().map(p => `${p.rating}/${p.core}`), m.notes, ...refStrings(m)].map(String).filter(Boolean);
};
/** The "Spells and powers" pages (1.12.0): printed when any entry has a description; then every entry, in full. */
const refStrings = (m) => (m.reference ?? []).some(e => e.text) ? m.reference.flatMap(e => [e.name, [e.line, e.cite].filter(Boolean).join(" · "), e.text]) : [];
const strings = (m, style = "classic") => layoutOf(style) === "record" ? recordStrings(m) : [m.title,
  ...(layoutOf(style) === "classic" ? [...m.header.flat(), ...m.attributes.flat(), ...m.pools.flat(), m.armor]
    : [m.subtitle.toUpperCase(), ...m.header.filter(([k]) => !["Metatype", "Magic", "Priorities", "Karma Pool"].includes(k)).flat(),
      ...m.attrRow.flatMap(a => [a.abbr, a.value, a.natural]), ...m.stats.flatMap(([k, v]) => [k.toUpperCase(), v]), ...m.priorities.flatMap(([k, v]) => [k, v])]),
  ...m.attacks.flat(), ...m.skills.map(r => r.slice(0, 3)).flat(),
  ...m.cyberware.flat(), ...(m.bioware ?? []).flat(), ...m.gear.flat(), ...m.spells.flat(), ...m.foci.flat(), ...m.powers.flat(), m.notes, ...refStrings(m)].map(String).filter(Boolean);

for (const [name, body] of FIXTURES) for (const style of STYLES) for (const paper of Object.keys(PAPER)) for (const font of Object.keys(FONT_SETS)) {
  test(`fit: ${name} · ${style} · ${paper} · ${font}`, async () => {
    const model = sheetModel(body);
    // The Record Sheet's NAME box is fixed: a 200-character name is refused with a message, never cut.
    if (style === "record" && name === "huge row") return assert.rejects(renderSheet(model, { paper, font, style }), (e) => e instanceof SheetError && /Classic/.test(e.message));
    const { pdf, runs, shapes, cells, size: [W, H], margin } = await renderSheet(model, { paper, font, style });
    // 1. Every model string is placed (in order-insensitive, whitespace-free form: wrapping may split a string).
    const placed = squash(runs.filter(r => (r.kind === "text" || r.kind === "head") && !r.cell).map(r => r.text).join(""));
    // Table cells exactly: each cell's runs, joined, equal its full text (a split cell too).
    const byCell = new Map();
    for (const r of runs) if (r.cell) byCell.set(r.cell, (byCell.get(r.cell) ?? "") + r.text);
    for (const [id, t] of Object.entries(cells)) assert.equal(squash(byCell.get(id) ?? ""), squash(t), `${name}: cell "${t.slice(0, 60)}" was not placed exactly`);
    // Every model string is in a cell or in the free text (title, header, notes).
    const cellSet = new Set(Object.values(cells).map(squash));
    for (const s of strings(model, style)) { const w = squash(s); assert.ok(cellSet.has(w) || placed.includes(w), `${name}: "${s.slice(0, 60)}" was not placed`); }
    // 2. Inside the safe area, not under the floor, inside its own box.
    for (const r of runs) {
      assert.ok(r.x >= margin - 0.5 && r.x + r.w <= W - margin + 0.5 && r.y >= margin - 0.5 && r.y + r.h <= H - margin + 0.5, `${name}: "${r.text}" leaves the page's safe area`);
      assert.ok(r.size >= 6.5, `${name}: "${r.text}" is under the size floor`);
      assert.ok(r.x + r.w <= r.box.x + r.box.w + 0.5, `${name}: "${r.text}" leaves its box`);
    }
    // 2b. Bands and pencil boxes inside the safe area; boxes never overlap each other.
    for (const b of shapes) assert.ok(b.x >= margin - 0.5 && b.x + b.w <= W - margin + 0.5 && b.y >= margin - 0.5 && b.y + b.h <= H - margin + 0.5, `${name}: a ${b.kind} leaves the safe area`);
    const boxes = shapes.filter(b => b.kind === "box");
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      assert.ok(!(a.page === b.page && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${name}: two monitor boxes overlap`);
    }
    // 2c. No text touches a rule (a bar's line ornament; docs/PLAN-sheet-styles.md).
    for (const g of shapes.filter(b => b.kind === "rule")) for (const r of runs) {
      if (r.page !== g.page) continue;
      const glyphs = { y: r.y + r.size * 0.1, h: r.size * 1.05 };   // the ink box: the run's line minus its leading
      assert.ok(!(r.x < g.x + g.w && g.x < r.x + r.w && glyphs.y < g.y + g.h && g.y < glyphs.y + glyphs.h), `${name}: "${r.text}" touches a rule`);
    }
    // 3. No two runs overlap on a page.
    const byPage = Map.groupBy(runs, r => r.page);
    for (const list of byPage.values()) {
      list.sort((a, b) => a.y - b.y);
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].y < list[i].y + list[i].h - 0.5; j++) {
        const a = list[i], b = list[j];
        const overlap = a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h * 0.8 && b.y < a.y + a.h * 0.8;
        assert.ok(!overlap, `${name}: "${a.text}" overlaps "${b.text}"`);
      }
    }
    // 4. The PDF itself: pdf.js reads back the same text.
    const doc = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: false, isEvalSupported: false }).promise;
    let text = "";
    for (let p = 1; p <= doc.numPages; p++) text += (await (await doc.getPage(p)).getTextContent()).items.map(i => i.str).join("");
    const want = squash([...runs].sort((a, b) => a.page - b.page).map(r => r.text).join(""));   // stable: each page's runs in drawing order
    if (squash(text) !== want) {
      const a = squash(text); let i = 0; while (i < a.length && a[i] === want[i]) i++;
      assert.fail(`${name}: the PDF's text differs from what was placed at ${i}: pdf "${a.slice(i - 20, i + 40)}" vs placed "${want.slice(i - 20, i + 40)}"`);
    }
  });
}

test("Fohawk measures its fixed rows: long values grow the row; an impossible header is refused, never cut", async () => {
  const body = asBody(structuredClone(pregens.find(p => /Hexen/.test(p.name))));
  const model = sheetModel(body);
  model.attrRow[0] = { abbr: "BOD", value: "12345678901234567890", natural: "8" };
  model.stats[1] = ["Initiative", "12345678901234567890 + 2D6"];
  model.monitors.physical = 14;
  const { runs, shapes } = await renderSheet(model, { style: "fohawk" });
  const byPage = runs.filter(r => r.page === 1).sort((a, b) => a.y - b.y);
  for (let i = 0; i < byPage.length; i++) for (let j = i + 1; j < byPage.length; j++) {
    const a = byPage[i], b = byPage[j];
    assert.ok(!(a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h * 0.8 && b.y < a.y + a.h * 0.8), `"${a.text}" overlaps "${b.text}"`);
  }
  assert.equal(shapes.filter(s => s.kind === "box").length, 24);
  const huge = sheetModel(body); huge.subtitle = "X ".repeat(3000);
  await assert.rejects(renderSheet(huge, { style: "fohawk" }), (e) => e instanceof SheetError && /Classic/.test(e.message));
  // Near the limit: either refused, or everything (text, bands, boxes) inside the safe area (r2 #1).
  for (let n = 900; n <= 1700; n += 100) for (const paper of ["letter", "a4"]) {
    const m = sheetModel(body); m.subtitle = "X ".repeat(n);
    let out;
    try { out = await renderSheet(m, { style: "fohawk", paper }); } catch (e) { assert.ok(e instanceof SheetError, e.message); continue; }
    const [W, H] = out.size, M = out.margin;
    for (const b of [...out.runs.map(r => ({ ...r, h: r.h })), ...out.shapes]) assert.ok(b.y + b.h <= H - M + 0.5 && b.x + b.w <= W - M + 0.5, `${n}/${paper}: something at y=${b.y + b.h} leaves the safe area`);
  }
});

test("a portrait prints in the header of every style, inside the page, over no text", async () => {
  const sharp = (await import("sharp")).default;
  const jpeg = await sharp({ create: { width: 400, height: 600, channels: 3, background: "#336" } }).jpeg().toBuffer();
  for (const style of STYLES) for (const paper of Object.keys(PAPER)) {
    const model = sheetModel(asBody(structuredClone(pregens.find(p => /Razor/.test(p.name)))));
    model.portrait = jpeg;
    const { runs, shapes, size: [W, H], margin } = await renderSheet(model, { style, paper });
    const img = shapes.find(s => s.kind === "image");
    assert.ok(img, `${style}: the portrait is drawn`);
    assert.ok(img.x >= margin - 0.5 && img.x + img.w <= W - margin + 0.5 && img.y >= margin - 0.5 && img.y + img.h <= H - margin + 0.5, `${style}/${paper}: inside the page`);
    for (const r of runs.filter(r => r.page === img.page)) assert.ok(!(r.x < img.x + img.w && img.x < r.x + r.w && r.y < img.y + img.h && img.y < r.y + r.h * 0.8), `${style}: "${r.text}" overlaps the portrait`);
  }
});

test("a character no bundled font has stops the export with a message, never a box", async () => {
  const body = newCharacter("龍");
  await assert.rejects(renderSheet(sheetModel(body)), (e) => e instanceof SheetError && /U\+9F8D/.test(e.message));
});

test("user text is plain: control characters and bidi overrides removed", () => {
  assert.equal(plain("Razor‮\u0007 ⁦x⁩  y"), "Razor x y");
});

import { statBlock } from "../server/sheet/markdown.mjs";
test("the Markdown stat block: every string, escaped, tables with the right columns", () => {
  for (const [name, body] of FIXTURES) {
    const model = sheetModel(body), md = statBlock(model);
    const unescaped = squash(md.replace(/\\(.)/g, "$1").replace(/`+ ?| ?`+/g, ""));
    const ref = new Set(refStrings(model));   // descriptions print on the sheet only, not in the stat block
    for (const s of strings(model).filter(x => !ref.has(x))) assert.ok(unescaped.includes(squash(s)), `${name}: "${s.slice(0, 50)}" missing from the stat block`);
    for (const line of md.split("\n").filter(l => l.startsWith("| "))) {
      const cells = line.replace(/\\\|/g, "").split("|").length - 2;
      assert.ok(cells >= 1 && cells <= 4, `${name}: a table row with ${cells} cells: ${line.slice(0, 80)}`);
    }
  }
  const tricky = sheetModel(newCharacter("| *Razor* [x](http://e) <b>#1"));
  const md = statBlock(tricky);
  const head = md.split("\n")[0];
  assert.ok(head.startsWith("# \\| \\*Razor\\* \\[x\\](` http://e) ` \\<b\\>\\#1"), head);
  assert.doesNotMatch(md, /(?<!\\)\]\(http/, "no live link (the bracket is escaped)");
  const bare = statBlock(sheetModel({ ...newCharacter("x"), notes: "see https://evil.example and www.evil.example or mail me@evil.example ok https://x.test/a|b" }));
  assert.ok(bare.includes("` https://x.test/a `\\|b"), "a pipe ends the code span and is escaped for the table");
  for (const u of ["https://evil.example", "www.evil.example", "me@evil.example"]) assert.match(bare, new RegExp("` " + u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " `"), `${u} is in a code span`);
});

import { applyOp, cardIds } from "../shared/creation.mjs";
import { cardModel } from "../server/sheet/model.mjs";
test("the table card: everything by default, a choice per item, one page or refused with what didn't fit", async () => {
  const razor = asBody(structuredClone(pregens.find(p => /Razor/.test(p.name))));
  const ids = cardIds(razor);
  assert.ok(ids.length >= 9, "attacks, active skills and cyberware by default");
  const fire = razor.actor.items.find(i => i.name === "Firearms")._id;
  const off = applyOp(razor, { op: "setCard", itemId: fire, on: false });
  assert.ok(!cardIds(off).includes(fire));
  assert.ok(cardIds(applyOp(off, { op: "setCard", itemId: fire, on: true })).includes(fire));
  assert.throws(() => applyOp(razor, { op: "setCard", itemId: razor.actor.items.find(i => i.type === "armor")._id, on: true }), /table card/);
  const know = razor.actor.items.find(i => i.type === "skill" && i.system.category !== "active");
  if (know) assert.throws(() => applyOp(razor, { op: "setCard", itemId: know._id, on: true }), /table card/, "a knowledge skill can't go on the card");
  const odd = structuredClone(razor); odd.actor.items.push({ _id: "zzzzzzzzzzzzzzzz", name: "x", type: "constructor", system: {} });
  assert.throws(() => applyOp(odd, { op: "setCard", itemId: "zzzzzzzzzzzzzzzz", on: true }), /table card/, "no inherited type names");
  const done = structuredClone(razor); done.creation.finished = { at: 1 };
  const skill = done.actor.items.find(i => i._id === fire); skill.system.rating = 9;   // as Karma might have raised it
  const chosen = applyOp(done, { op: "setCard", itemId: fire, on: false });
  assert.equal(chosen.actor.items.find(i => i._id === fire).system.rating, 9, "a print choice changes nothing else on a finished character");
  for (const style of STYLES) for (const paper of Object.keys(PAPER)) {
    const { pages, runs, size: [W, H], margin } = await renderSheet(cardModel(razor, ids), { style, paper });
    assert.equal(pages, 1, `${style}/${paper}: one page`);
    for (const r of runs) assert.ok(r.y + r.h <= H - margin + 0.5 && r.x + r.w <= W - margin + 0.5, `${style}/${paper}: "${r.text}" leaves the page`);
  }
  // Too many rows: refused, naming the sections and counts that didn't fit.
  const crowd = structuredClone(razor);
  for (let i = 0; i < 80; i++) crowd.actor.items.push({ _id: `cw${String(i).padStart(14, "0")}`, name: `Wired Thing ${i}`, type: "cyberware", system: { installed: true, essenceCost: 0, attributeMods: {} } });
  await assert.rejects(renderSheet(cardModel(crowd, cardIds(crowd)), { style: "fohawk" }), (e) => e instanceof SheetError && e.overflow?.some(o => o.section === "Cyberware" && o.rows > 0) && /Untick/.test(e.message));
});

test("a header too long for page 1 is refused, never cut (card r1 #2)", async () => {
  const body = newCharacter("x"); body.name = body.actor.name = "Long ".repeat(800);
  for (const style of STYLES) await assert.rejects(renderSheet(cardModel(body, []), { style }), (e) => e instanceof SheetError);
});

// ── More sheet styles (docs/PLAN-sheet-styles.md) ───────────────────────────────────────────────────────────────
const razorBody = () => asBody(structuredClone(pregens.find(p => /Razor/.test(p.name))), "Notes.");
const pkgOf = (faceName) => faceName.replace(/-(latin|latin-ext|greek|greek-ext|cyrillic|cyrillic-ext|vietnamese)-\d+$/, "");
const expectedSet = (style, font) => { const look = SHEET_STYLES.find(s => s.key === style); return font === "readable" || !look.head ? font : look.head; };
const familiesOf = (set) => (FONT_SETS[set] ?? HEAD_FACES[set]).map(p => p.split("/")[1]);

test("heading faces: each style's title and header runs exist and are drawn in the expected faces (sheet and card)", async () => {
  const body = razorBody();
  for (const style of STYLES) for (const font of Object.keys(FONT_SETS)) for (const card of [false, true]) {
    const model = card ? cardModel(body, []) : sheetModel(body);
    const { runs } = await renderSheet(model, { style, font });
    const heads = runs.filter(r => r.kind === "head");
    const at = `${style}/${font}/${card ? "card" : "sheet"}`;
    assert.ok(heads.some(r => squash(model.title).startsWith(squash(r.text))), `${at}: the title is a head run`);
    if (layoutOf(style) === "classic" && model.header.length) assert.ok(heads.some(r => r.text.includes(`${model.header[0][0]}:`)), `${at}: the header line is a head run`);
    const [primary, ...fallback] = familiesOf(expectedSet(style, font));
    const checked = [...heads, ...runs.filter(r => r.kind === "title")];
    for (const r of checked) for (const f of r.faces) assert.ok([primary, ...fallback].includes(pkgOf(f)), `${style}/${font}: "${r.text}" drawn in ${f}`);
    // The primary face carries every Latin title (the fallback is only for glyphs it lacks).
    for (const r of checked.filter(r => /^[\x20-\x7e]+$/.test(r.text))) assert.ok(r.faces.every(f => pkgOf(f) === primary), `${style}/${font}: "${r.text}" fell back`);
  }
});

test("motifs: Printout bands every other row, on the sheet and the card; the others none", async () => {
  const body = razorBody();
  for (const style of STYLES) for (const card of [false, true]) {
    const { shapes } = await renderSheet(card ? cardModel(body, cardIds(body)) : sheetModel(body), { style });
    const fills = shapes.filter(b => b.kind === "fill");
    if (style !== "printout") { assert.equal(fills.length, 0, `${style}: no bands`); continue; }
    assert.ok(fills.length >= 1, `printout ${card ? "card" : "sheet"}: bands`);
    // Every other row: a band's row separator is followed by an unbanded row, so two bands in one column never touch.
    const cols = Map.groupBy(fills, f => `${f.page}:${f.x}`);
    for (const list of cols.values()) { list.sort((p, q) => p.y - q.y); for (let i = 1; i < list.length; i++) assert.ok(list[i].y >= list[i - 1].y + list[i - 1].h + 10, "two bands in a row"); }
    // And the first row of each table is unbanded: a band starts one row below some table's first row.
    assert.ok(fills.every(f => f.y > 40), "a band under a table's first row");
  }
});

test("heading font files: 400 and 700 latin WOFFs and a licence for each heading face", () => {
  for (const pkgs of Object.values(HEAD_FACES)) {
    const pkg = pkgs[0], fam = pkg.split("/")[1], d = new URL(`../node_modules/${pkg}/`, import.meta.url);
    for (const w of [400, 700]) assert.ok(readdirSync(new URL("files/", d)).includes(`${fam}-latin-${w}-normal.woff`), `${fam} ${w}`);
    assert.ok(readdirSync(d).includes("LICENSE"), `${fam} licence`);
  }
});

test("the card in every style × paper × font: one page, the pdf.js text, and both refusals", async () => {
  const razor = razorBody(), ids = cardIds(razor);
  assert.ok(ids.length > 0, "the card has selected rows");
  const chosen = ids.map(id => razor.actor.items.find(i => i._id === id)?.name).filter(Boolean);
  const crowd = structuredClone(razor);
  for (let i = 0; i < 80; i++) crowd.actor.items.push({ _id: `cw${String(i).padStart(14, "0")}`, name: `Wired Thing ${i}`, type: "cyberware", system: { installed: true, essenceCost: 0, attributeMods: {} } });
  const long = newCharacter("x"); long.name = long.actor.name = "Long ".repeat(800);
  for (const style of STYLES) for (const paper of Object.keys(PAPER)) for (const font of Object.keys(FONT_SETS)) {
    const at = `${style}/${paper}/${font}`;
    const { pdf, pages, runs } = await renderSheet(cardModel(razor, ids), { style, paper, font });
    assert.equal(pages, 1, `${at}: one page`);
    const doc = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: false, isEvalSupported: false }).promise;
    const text = (await (await doc.getPage(1)).getTextContent()).items.map(i => i.str).join("");
    assert.equal(squash(text), squash(runs.map(r => r.text).join("")), `${at}: the PDF's text is what was placed`);
    for (const n of chosen) assert.ok(squash(text).includes(squash(n)), `${at}: the selected "${n}" is on the card`);
    await assert.rejects(renderSheet(cardModel(crowd, cardIds(crowd)), { style, paper, font }), (e) => e instanceof SheetError && /Untick/.test(e.message), `${at}: overflow refused`);
    await assert.rejects(renderSheet(cardModel(long, []), { style, paper, font }), (e) => e instanceof SheetError, `${at}: header refused`);
  }
});

test("every consumer takes its styles from shared/sheet-styles.mjs, never its own list", () => {
  for (const f of ["server/routes/documents.mjs", "server/sheet/render.mjs", "client/src/pages/Character.svelte"]) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.match(src, /shared\/sheet-styles\.mjs/, `${f} imports the shared list`);
    assert.ok(!/"fohawk-ink"|value="classic"|enum: \["classic"/.test(src), `${f} names styles itself`);
  }
});

test("the header names the lifestyle: the street when none was bought (p.46), else the one bought", () => {
  const life = (b) => sheetModel(b).header.find(([k]) => k === "Lifestyle")?.[1];
  const b = newCharacter("Squat");
  assert.equal(life(b), "Street");
  b.actor.system.lifestyle = "high";
  assert.equal(life(b), "High");
});
