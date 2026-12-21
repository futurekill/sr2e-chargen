/** The sheet footer's book legend (docs/PLAN-sheet-ware-reference.md §1): which codes, their titles, and room for it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { sheetModel, cardModel, legendOf, bookCode } from "../server/sheet/model.mjs";
import { renderSheet, PAPER } from "../server/sheet/render.mjs";
import { newCharacter } from "../shared/creation.mjs";
import { BOOKS } from "../shared/rules.mjs";

let n = 0;
const gear = (book, page = 10, extra = {}) => ({ _id: `g${String(n++).padStart(15, "0")}`, name: `Thing from ${book}`, type: "gear", system: { quantity: 1, citation: { book, page }, ...extra } });
const withItems = (items, name = "Legend") => { const b = newCharacter(name); b.actor.items.push(...items); return b; };

test("bookCode: SR2, upper-case keys, an unknown key bounded to 8 letters and digits", () => {
  assert.equal(bookCode("sr2"), "SR2");
  assert.equal(bookCode("ct"), "CT");
  assert.equal(bookCode("grim"), "GRIM");
  assert.equal(bookCode("x-y_z".repeat(40)), "XYZXYZXY");
  assert.equal(bookCode("—"), "");
  assert.equal(bookCode("ct!"), "CT?", "an unknown key never passes for a known book (code r1 #1)");
});

test("the legend: every cited book in BOOKS order, codes in description text, unknown codes bounded", () => {
  const body = withItems([gear("st"), gear("sr2"), gear("ct"), gear("sr2", 0), gear("ssc", null)]);
  assert.deepEqual(sheetModel(body).legend, ["SR2 Shadowrun, Second Edition", "ST Shadowtech", "CT Cybertechnology"], "an item with no page has no cite and no legend entry");
  // A description keeping another book's page adds that book (r2 #1); a code in prose with no page doesn't.
  const m = sheetModel(withItems([{ _id: "c000000000000001", name: "Cybergun", type: "cyberware", system: { essenceCost: 0.5, citation: { book: "ct", page: 52 }, notes: "As the SSC cybergun (SSC p.86). Not FF." } }]));
  assert.deepEqual(m.legend, ["SSC Street Samurai Catalog", "CT Cybertechnology"]);
  // Unknown imported keys (r2 #2, r3 #2): named, at most 3, then a count.
  const odd = sheetModel(withItems(["zz", "qq", "a very long imported book key", "w1", "w2", "w3"].map(k => gear(k)).concat(gear("none"))));
  assert.deepEqual(odd.legend, ["ZZ (book not in this app's list)", "QQ (book not in this app's list)", "AVERYLON (book not in this app's list)", "+4 other codes not in this app's list"]);
  assert.ok(odd.gear.some(r => r[3] === "AVERYLON p.10"), "the cite prints the same bounded code");
  assert.deepEqual(sheetModel(withItems([gear("ct!")])).legend, ["CT? (book not in this app's list)"]);
  assert.deepEqual(legendOf({}), []);
});

test("the table card's legend comes from its kept rows only", () => {
  const body = withItems([{ _id: "c000000000000001", name: "Wired Reflexes", type: "cyberware", system: { essenceCost: 2, citation: { book: "sr2", page: 300 } } }, gear("ct")]);
  assert.deepEqual(cardModel(body, ["c000000000000001"]).legend, ["SR2 Shadowrun, Second Edition"]);
});

/** Every page carries the whole legend in its footer, inside the page, clear of the content above it. */
async function check(body, style, paper) {
  const model = sheetModel(body), out = await renderSheet(model, { style, paper });
  const [, H] = out.size, want = `Books:${model.legend.join("·")}`.replace(/\s+/g, "");
  for (let p = 1; p <= out.pages; p++) {
    const foot = out.runs.filter(r => r.page === p && r.kind === "footer" && !/^Page \d/.test(r.text));
    assert.equal(foot.map(r => r.text).join("").replace(/\s+/g, ""), want, `${style} ${paper} page ${p}: the full legend`);
    const top = Math.min(...foot.map(r => r.y));
    assert.ok(foot.every(r => r.y + r.h <= H - 12 + 0.5), `${style} ${paper} page ${p}: at least 12 pt of margin below the legend`);
    // Flow pages reserve the legend's height; the Record Sheet's fixed pages 1–2 keep the book's grid above its first line.
    const content = out.runs.filter(r => r.page === p && r.kind !== "footer");
    assert.ok(content.every(r => r.y + r.h <= top + 0.5), `${style} ${paper} page ${p}: nothing overlaps the legend`);
  }
  return out;
}

test("render: a three-book legend on every page of every layout and paper", async () => {
  const body = withItems([gear("sr2"), gear("ct"), gear("st")]);
  for (const style of ["classic", "fohawk", "record"]) for (const paper of Object.keys(PAPER)) await check(body, style, paper);
});

test("render: the bounded worst case (all books + 3 unknown codes + the count) still prints in full", async () => {
  const body = withItems([...Object.keys(BOOKS).map(k => gear(k)), ...["u1", "u2", "u3", "u4", "u5"].map(k => gear(`${k}abcdefghij`))], "Every Book");
  assert.equal(sheetModel(body).legend.length, Object.keys(BOOKS).length + 4);
  for (const style of ["classic", "fohawk", "record", "printout"]) for (const paper of Object.keys(PAPER)) await check(body, style, paper);
});

test("render: no citations, no legend (the strips and a blank character)", async () => {
  const out = await renderSheet(sheetModel(newCharacter("Blank")), { style: "classic" });
  assert.ok(!out.runs.some(r => r.kind === "footer" && /^Books:/.test(r.text)));
});
