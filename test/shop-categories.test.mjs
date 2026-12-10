/** The Resources shop's Category menu on the REAL catalog: every book's weapons, cyberware, spells and vehicles get one. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCatalog } from "../tools/build-catalog.mjs";
import { shopCategory, shopCategoryName } from "../shared/shop-categories.mjs";

const root = new URL("../", import.meta.url);
const catalog = buildCatalog({ pins: JSON.parse(readFileSync(new URL("content-pins.json", root), "utf8")).content, contentDir: new URL("content", root).pathname });

test("every weapon, cyberware, spell, program, gear and vehicle entry has a shop category", () => {
  const missing = catalog.entries.filter(e => ["weapon", "cyberware", "spell", "program", "gear", "vehicle"].includes(e.type) && !shopCategory(e));
  assert.deepEqual(missing.map(e => `${e.type}: ${e.name} (${e.book})`), []);
});

test("categories read as words", () => {
  const byName = (n) => catalog.entries.find(e => e.book === "sr2" && e.name === n);
  assert.deepEqual(["Ares Predator", "Katana", "Cybereyes", "Mana Bolt"].map(n => shopCategoryName(shopCategory(byName(n)))), ["Firearms", "Melee", "Headware", "Combat"]);
  for (const e of catalog.entries) { const k = shopCategory(e); if (k) assert.doesNotMatch(shopCategoryName(k), /_/, k); }
});

test("search: the Category menu counts what the other filters match, and filters by it", async () => {
  const { mkdtempSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { join } = await import("node:path");
  const { writeCatalog } = await import("../tools/build-catalog.mjs"), { loadCatalog, searchCatalog } = await import("../server/catalog.mjs");
  const dir = mkdtempSync(join(tmpdir(), "shopcat-"));
  writeCatalog(catalog, dir);
  const c = loadCatalog(dir), base = { books: ["sr2"], types: ["weapon"] };
  const all = searchCatalog(c, base);
  assert.ok(all.categories.firearms > 0 && all.categories.melee > 0, JSON.stringify(all.categories));
  for (const [cat, n] of Object.entries(all.categories)) {
    const r = searchCatalog(c, { ...base, cat });
    assert.equal(r.total, n, cat);
    assert.deepEqual(r.categories, all.categories, "the menu keeps every choice while one is picked");
  }
  assert.equal(Object.values(all.categories).reduce((a, b) => a + b, 0), all.total, "every weapon is in one category");
  assert.equal(searchCatalog(c, { ...base, cat: "nonesuch" }).total, 0);
});
