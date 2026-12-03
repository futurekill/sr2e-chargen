/** The NPC strip sheet (docs/PLAN-strip-sheet.md): the fit checks on every pregen and book NPC, the strip model, the
 *  notes continuation, the page cap. The route is tested in test/library.test.mjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { renderSheet, SheetError, PAPER, FONT_SETS, MAX_PAGES } from "../server/sheet/render.mjs";
import { stripModel, htmlText } from "../server/sheet/strip.mjs";
import { sheetModel } from "../server/sheet/model.mjs";
import { newNpc } from "../shared/npc.mjs";
import { npcSources } from "../tools/build-catalog.mjs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const dir = new URL("../content/sr2e-foundryvtt/packs-src/runners/", import.meta.url);
const pregens = readdirSync(dir).filter(f => f.endsWith(".json")).map(f => JSON.parse(readFileSync(new URL(f, dir), "utf8")));
const pc = (a, notes = "") => ({ kind: "character", body: { name: a.name, notes, creation: { options: {}, items: {}, finished: {} }, actor: structuredClone(a) } });
// catalog/ is gitignored and the database CI jobs don't build it: read the book NPCs from the pinned content.
const root = new URL("../", import.meta.url);
const npcs = npcSources({ pins: JSON.parse(readFileSync(new URL("content-pins.json", root), "utf8")).content, contentDir: new URL("content", root).pathname });
const bookNpcs = Object.entries(npcs).map(([id, r]) => ({ kind: "npc", body: newNpc(r, "", id) }));
const npcNamed = (re) => structuredClone(bookNpcs.find(n => re.test(n.body.name)));
const render = (items, opts = {}) => renderSheet({ title: "NPC strips", strips: items.map(stripModel) }, { layout: "strips", ...opts });
const squash = (s) => String(s).replace(/\s+/g, "");

/** The sheet fit test's checks (test/sheet.test.mjs), on a strips render. */
async function checkFit(out, items, label) {
  const { pdf, runs, shapes, cells, size: [W, H], margin } = out;
  const byCell = new Map();
  for (const r of runs) if (r.cell) byCell.set(r.cell, (byCell.get(r.cell) ?? "") + r.text);
  for (const [id, t] of Object.entries(cells)) assert.equal(squash(byCell.get(id) ?? ""), squash(t), `${label}: "${t.slice(0, 60)}" was not placed exactly`);
  const placed = squash(runs.map(r => r.text).join(""));
  for (const s of items.map(stripModel)) for (const v of [s.name, ...s.attributes.map(([, x]) => x)].filter(Boolean)) assert.ok(placed.includes(squash(v)), `${label}: "${v}" was not placed`);
  for (const r of runs) {
    assert.ok(r.x >= margin - 0.5 && r.x + r.w <= W - margin + 0.5 && r.y >= margin - 0.5 && r.y + r.h <= H - margin + 0.5, `${label}: "${r.text}" leaves the safe area`);
    assert.ok(r.size >= 6.5, `${label}: "${r.text}" is under the size floor`);
    assert.ok(r.x + r.w <= r.box.x + r.box.w + 0.5 && r.y + r.h <= r.box.y + r.box.h + 0.5, `${label}: "${r.text}" leaves its box`);
  }
  for (const b of shapes) assert.ok(b.x >= margin - 0.5 && b.x + b.w <= W - margin + 0.5 && b.y >= margin - 0.5 && b.y + b.h <= H - margin + 0.5, `${label}: a ${b.kind} leaves the safe area`);
  const boxes = shapes.filter(b => b.kind === "box");
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    assert.ok(!(a.page === b.page && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h), `${label}: two monitor boxes overlap`);
  }
  // No text on a monitor box or across a rule.
  for (const g of shapes.filter(b => b.kind === "rule" || b.kind === "box")) for (const r of runs) {
    if (r.page !== g.page) continue;
    const ink = { y: r.y + r.size * 0.1, h: r.size * 1.05 };
    assert.ok(!(r.x < g.x + g.w && g.x < r.x + r.w && ink.y < g.y + g.h && g.y < ink.y + ink.h), `${label}: "${r.text}" touches a ${g.kind}`);
  }
  for (const list of Map.groupBy(runs, r => r.page).values()) {
    list.sort((a, b) => a.y - b.y);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].y < list[i].y + list[i].h - 0.5; j++) {
      const a = list[i], b = list[j];
      assert.ok(!(a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h * 0.8 && b.y < a.y + a.h * 0.8), `${label}: "${a.text}" overlaps "${b.text}"`);
    }
  }
  const doc = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: false, isEvalSupported: false }).promise;
  let text = "";
  for (let p = 1; p <= doc.numPages; p++) text += (await (await doc.getPage(p)).getTextContent()).items.map(i => i.str).join("");
  assert.equal(squash(text), squash([...runs].sort((a, b) => a.page - b.page).map(r => r.text).join("")), `${label}: the PDF's text differs from what was placed`);
}

const ALL = [...pregens.map(a => pc(a, "Notes.")), ...bookNpcs];
for (const paper of Object.keys(PAPER)) for (const font of Object.keys(FONT_SETS)) {
  test(`fit: every pregen and book NPC as strips · ${paper} · ${font}`, async () => {
    const out = await render(ALL, { paper, font });
    assert.equal(out.pages >= Math.ceil(ALL.length / 5), true);
    await checkFit(out, ALL, `${paper}/${font}`);
  });
  test(`a 120-"W" name fits on two lines at most · ${paper} · ${font}`, async () => {
    const n = npcNamed(/Street Cop/);
    n.body.name = "W".repeat(120);
    const out = await render([n], { paper, font });
    const name = out.runs.filter(r => r.kind === "head" && /^W+$/.test(r.text));
    assert.equal(name.map(r => r.text).join(""), "W".repeat(120));
    assert.ok(name.length <= 2);
    await checkFit(out, [n], `long name ${paper}/${font}`);
  });
}

test("six strips: five on page 1, the sixth on page 2, in the order asked", async () => {
  const six = bookNpcs.slice(0, 6);
  const out = await render(six);
  const heads = out.runs.filter(r => r.kind === "head" && six.some(s => s.body.name.startsWith(r.text)));
  assert.deepEqual(heads.map(r => r.text), six.map(s => s.body.name));
  assert.deepEqual(heads.map(r => r.page), [1, 1, 1, 1, 1, 2]);
});

test("overflow: 40 skills and long notes fill the box with whole lines; the rest continues, nothing lost", async () => {
  const n = npcNamed(/Street Cop/);
  for (let i = 0; i < 40; i++) n.body.actor.items.push({ _id: `zz${String(i).padStart(14, "0")}`, name: `Skill number ${i}`, type: "skill", system: { category: "active", rating: 3, specialization: { name: "", rating: 0 }, concentration: { name: "", rating: 0 } } });
  n.body.notes = "A long note. ".repeat(200) + "x".repeat(900);
  const out = await render([n]);
  assert.ok(out.runs.some(r => r.kind === "title" && /Notes \(continued\)/i.test(r.text)), "the continuation is there");
  await checkFit(out, [n], "overflow");   // every note is one cell across the box and the continuation, placed exactly
});

test("the monitors: ten boxes a track, the strip's eight wound labels", async () => {
  const out = await render([npcNamed(/Street Cop/)]);
  assert.equal(out.shapes.filter(b => b.kind === "box").length, 20);
  const labels = out.runs.filter(r => r.kind === "label").map(r => r.text);
  for (const w of ["STUN", "WOUND"]) assert.equal(labels.filter(t => t === w).length, 4, `four "${w}" labels`);
  for (const l of ["LIGHT", "MODERATE", "SERIOUS", "DEADLY"]) assert.equal(labels.filter(t => t === l).length, 2);
});

test("NPC model: attributes, Essence value, threat mode, unpicked Professional Rating, biography as text", () => {
  const cop = npcNamed(/Street Cop/), s = stripModel(cop);
  assert.equal(s.attributes.find(([k]) => k === "Essence")[1], String(cop.body.actor.system.essence?.value ?? 6));
  assert.equal(s.attributes.find(([k]) => k === "Magic")[1], "", "mundane: the (Magic) line is blank");
  assert.ok(!s.notes.some(t => /[<>]|&[a-z#0-9]+;/i.test(t)), "no HTML left");
  assert.equal(s.monitors.overflow, cop.body.actor.system.body.base, "overflow = natural Body (p.112)");
  const boosted = structuredClone(cop);
  boosted.body.actor.system.body.mod = 2;   // augmented: the printed Body rises, the overflow doesn't
  const sb = stripModel(boosted);
  assert.equal(sb.monitors.overflow, cop.body.actor.system.body.base);
  assert.match(sb.attributes.find(([k]) => k === "Body")[1], /\(/, "the augmented Body prints as natural (augmented)");
  cop.body.actor.system.threatRating = 3;
  assert.ok(stripModel(cop).notes.includes("Threat Rating 3 (p.187)"));
  const picked = bookNpcs.find(n => n.body.source?.prRange);
  assert.ok(stripModel(picked).notes.some(t => /^Professional Rating \d–\d \(not picked\)$/.test(t)));
  assert.equal(htmlText("<p>A &amp; B&#39;s &lt;deck&gt;</p><p>&#x2014;&nbsp;two</p>"), "A & B's <deck>\n\u2014 two", "tags gone, entities decoded, spaces collapsed");
});

test("NPC weapons and skills print the stored fields", () => {
  const n = npcNamed(/Street Cop/);
  const pred = JSON.parse(readFileSync(new URL("../content/sr2e-foundryvtt/packs-src/weapons/Ares_Predator_238ee9d5c429d332.json", import.meta.url), "utf8"));
  n.body.actor.items.push({ _id: "zw00000000000001", name: pred.name, type: "weapon", system: pred.system },
    { _id: "zw00000000000002", name: "Club", type: "weapon", system: { weaponType: "melee", damageCode: "(Str+1)M", reach: 0, concealability: 4 } },
    { _id: "zw00000000000003", name: "Firearms", type: "skill", system: { category: "active", rating: 5, specialization: { name: "Pistols", rating: 7 }, concentration: { name: "", rating: 0 } } },
    { _id: "zw00000000000004", name: "Stunbolt", type: "spell", system: { force: 4 } }, { _id: "zw00000000000005", name: "Killing Hands", type: "adept_power", system: { level: 2 } });
  const notes = stripModel(n).notes;
  assert.ok(notes.includes("Ares Predator (Firearm): 9M, SA, ranges 5/20/40/60, ammo 15/15 pistol, Conceal 5"), notes.join(" | "));
  assert.ok(notes.includes("Club (Melee): (Str+1)M, Reach 0, Conceal 4"));
  assert.ok(notes.some(t => /Firearms 5 \(Pistols 7\)/.test(t)));
  assert.ok(notes.some(t => /Stunbolt F4/.test(t)) && notes.some(t => /Killing Hands L2/.test(t)));
});

test("character strip numbers equal its sheet; in creation is marked; a 14-box monitor refuses the print by name", async () => {
  const p = pc(pregens.find(a => /Razor/.test(a.name))), m = sheetModel(p.body), s = stripModel(p);
  for (const [k, v] of m.attributes) assert.equal(s.attributes.find(([n]) => n === k)?.[1], v, k);
  p.body.creation.finished = null;
  assert.match(stripModel(p).name, /\(in creation\)$/);
  const bad = stripModel(pc(pregens[0]));
  bad.monitors = { ...bad.monitors, physical: 14 };
  await assert.rejects(renderSheet({ title: "x", strips: [bad] }, { layout: "strips" }), (e) => e instanceof SheetError && e.message.includes(bad.name) && /14-box Physical/.test(e.message));
});

test(`a huge batch stops at the ${MAX_PAGES}-page cap with a message, quickly`, async () => {
  const big = Array.from({ length: 25 }, () => { const n = npcNamed(/Street Cop/); n.body.notes = "word ".repeat(4000); return n; });
  const t0 = Date.now();
  await assert.rejects(render(big), (e) => e instanceof SheetError && /print fewer/.test(e.message));
  assert.ok(Date.now() - t0 < 15000, "well inside the worker's 20 s");
});
