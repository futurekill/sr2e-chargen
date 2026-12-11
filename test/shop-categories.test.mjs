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

test("search: the tree counts what the other filters match, by type and category, and filters by category", async () => {
  const { mkdtempSync } = await import("node:fs"), { tmpdir } = await import("node:os"), { join } = await import("node:path");
  const { writeCatalog } = await import("../tools/build-catalog.mjs"), { loadCatalog, searchCatalog } = await import("../server/catalog.mjs");
  const dir = mkdtempSync(join(tmpdir(), "shopcat-"));
  writeCatalog(catalog, dir);
  const c = loadCatalog(dir), all = searchCatalog(c, { books: ["sr2"], limit: 1 });
  const w = all.groups.weapon;
  assert.ok(w.firearms > 0 && w.melee > 0 && !("" in w), JSON.stringify(w));
  assert.deepEqual(Object.keys(all.groups.armor), [""], "a type with no categories is one branch");
  for (const [cat, n] of Object.entries(w)) assert.equal(searchCatalog(c, { books: ["sr2"], types: ["weapon"], cat }).total, n, cat);
  const sum = Object.values(all.groups).flatMap(Object.values).reduce((a, b) => a + b, 0);
  assert.equal(sum, all.total, "every entry is in exactly one branch");
  assert.equal(searchCatalog(c, { books: ["sr2"], types: ["weapon"], cat: "nonesuch" }).total, 0);
  assert.equal(searchCatalog(c, { books: ["sr2"], types: ["armor"], cat: "none" }).total, all.groups.armor[""], '"none" = the uncategorized items');
  assert.equal(searchCatalog(c, { books: ["sr2"], types: ["weapon"], cat: "none" }).total, 0);
});

test("an Edge or Flaw's one-line description: its first sentence, skipping a value-only one, at most 160 characters", async () => {
  const { firstSentence } = await import("../server/catalog.mjs");
  assert.equal(firstSentence("Bonus dice to resist physical damage."), "Bonus dice to resist physical damage.");
  assert.equal(firstSentence("Value −2 or −4. Willpower is lower. More."), "Willpower is lower.");
  assert.equal(firstSentence("Body ÷ 2 days. Next."), "Body ÷ 2 days.");
  assert.equal(firstSentence(undefined), "");
  const long = firstSentence("word ".repeat(80));
  assert.ok(long.length <= 160 && long.endsWith("…"), long);
  for (const e of catalog.entries.filter(x => x.type === "quality")) assert.ok(firstSentence(e.text?.notes?.value), `${e.name} has a description`);
});
