/** The vehicle sheet (docs/PLAN-vehicle-sheet.md): the model from a garage vehicle, the fit test on every style × paper
 *  × font, and the route. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { buildCatalog, designTables, vehicleSources } from "../tools/build-catalog.mjs";
import { entryOf } from "../server/catalog.mjs";
import { vehicleFromFoundry, vehiclePrice, newVehicle, newDesignedVehicle, applyVehicleOp, designResult, MAX_VEHICLE_ITEMS } from "../shared/vehicle.mjs";
import { vehicleSheetModel, DAMAGE_MODS } from "../server/sheet/vehicle-model.mjs";
import { renderSheet, SheetError, PAPER, FONT_SETS, STYLES } from "../server/sheet/render.mjs";
import { getDocument as pdfDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const root = new URL("../", import.meta.url);
const pins = JSON.parse(readFileSync(new URL("content-pins.json", root), "utf8")).content, contentDir = new URL("content", root).pathname;
const built = buildCatalog({ pins, contentDir }), tables = designTables({ pins, contentDir });
const catalog = { byId: new Map(built.entries.map(e => [e.id, e])), vehicles: new Map(Object.entries(vehicleSources({ pins, contentDir }))), design: tables,
  index: built.entries.map(e => ({ e, hay: e.name.toLowerCase() })), manifest: { books: [], pins: [{ id: "sr2e", version: "0.183.0" }] } };
const lookup = (id) => entryOf(catalog, id);
const uuids = new Map(built.entries.filter(e => e.uuid).map(e => [e.uuid, e.id]));
const berserkerFile = () => JSON.parse(readFileSync(new URL("test/fixtures/foundry-vehicle-berserker.json", root), "utf8"));
const berserker = () => vehicleFromFoundry(berserkerFile(), { lookup, byUuid: (u) => uuids.get(u) ?? null, tables, pinnedVersion: "0.183.0" }).body;
const PATROL = "sr2e.vehicles.5af822ac2cddf8b8", HMG = "sr2e.weapons.ee9947f739c2cac6";
const CITYMASTER = [...built.entries].find(e => e.type === "vehicle" && e.id.startsWith("sr2e.") && /Citymaster/.test(e.name))?.id;
const MEDKIT = [...built.entries].find(e => e.type === "gear" && e.id.startsWith("sr2e.") && Number(e.cost) > 0)?.id;

/** What the route puts in `_sheet` (one design result, reused by the price; the chassis and plant names). */
function withSheet(body) {
  const b = structuredClone(body), c = b.design?.choices, r = b.design ? designResult(b, tables) : null, pp = c ? tables.powerPlants[c.powerPlantKey] : null;
  b._sheet = { price: vehiclePrice(b, tables, r), design: r && { budgets: r.budgets ?? null, problems: r.problems ?? [], valid: !!r.valid },
    chassis: c ? tables.chassis[c.chassisKey]?.name ?? "" : "", plant: pp ? pp.label ?? pp.name : "" };
  return b;
}
const patrol = () => {
  let b = newVehicle(lookup(PATROL), "Patrol One");
  b = applyVehicleOp(b, { op: "mountWeapon", catalogId: HMG, kind: "hardpoint" }, lookup);
  return applyVehicleOp(b, { op: "addGear", catalogId: MEDKIT, quantity: 3 }, lookup);
};
const blank = () => newDesignedVehicle(tables, "Blank Design");
/** A vehicle at the app's item limit, with long and non-Latin names and 20,000 characters of notes. */
function biggest() {
  let b = patrol();
  b = applyVehicleOp(b, { op: "setName", name: "Ελληνικά Кириллица " + "Very Long Vehicle Name ".repeat(4).trim() }, lookup);
  while (b.actor.items.length < MAX_VEHICLE_ITEMS) b = applyVehicleOp(b, { op: "addGear", catalogId: MEDKIT, quantity: 99 }, lookup);
  b = applyVehicleOp(b, { op: "setNotes", notes: ("Notes that go on and on, Ελληνικά and Кириллица. " + "Unbreakable-".repeat(12) + " ").repeat(130).slice(0, 20000) }, lookup);
  return b;
}

test("the model: Berserker's stats with its mods, the mounts, the kit, the price, the monitor; a catalog vehicle; a blank design", () => {
  const m = vehicleSheetModel(withSheet(berserker()));
  assert.equal(m.title, "Berserker");
  assert.equal(m.subtitle, "Workshop design · Tractor · Cars: Tractors");
  const stat = (k) => m.stats.find(([n]) => n === k)?.[1];
  assert.equal(stat("Handling"), "4 (off-road 13)", "the mods apply to both handling values, as the Workshop shows them");
  assert.equal(stat("Armor"), "10"); assert.equal(stat("Cargo"), "18 of 46 CF used");
  assert.equal(m.mods.length, 13, "13 mods; the conversion kit is not a mod row");
  assert.deepEqual(m.weapons.map(w => w.slice(0, 2)), [["Ares Vanquisher Minigun", "Remote Turret (Small)"], ["Ares MP-LMG", "Fixed Mount (External Firmpoint) + Firearm Conversion Kit (Rifle/Shotgun/LMG)"]]);
  assert.equal(m.price.at(-1)[1], "1,657,150¥");
  assert.deepEqual(m.monitor, { boxes: 10, filled: 0 });
  assert.deepEqual(m.damageMods, DAMAGE_MODS);
  assert.match(m.notes, /^Not imported from Foundry: Sensor Upgrade/);
  assert.deepEqual(m.legend, ["SSC Street Samurai Catalog", "R2 Rigger 2"]);
  assert.equal(m.unfinished, false); assert.deepEqual(m.problems, []);

  const p = vehicleSheetModel(withSheet(patrol()));
  assert.match(p.subtitle, /^Garage vehicle/);
  assert.equal(p.weapons.length, 1); assert.equal(p.weapons[0][1], "Hardpoint");
  assert.equal(p.cargo.length, 1); assert.equal(p.cargo[0][1], "×3");
  assert.equal(p.price.at(-1)[1], `${vehiclePrice(patrol()).total.toLocaleString("en-US")}¥`);
  assert.ok(!p.stats.some(([, v]) => /undefined|NaN/.test(v)), "no missing field prints as undefined");

  const c = vehicleSheetModel(withSheet(newVehicle(lookup(CITYMASTER), "Riot")));
  assert.match(c.notes, /30\/120/, "a catalog vehicle's own book notes print (its cruising/maximum speed; r2 #2)");

  const b = vehicleSheetModel(withSheet(blank()));
  assert.deepEqual(b.stats, [], "a blank design stores no stats: none printed, never Body 0 (r2 #1)");
  assert.equal(b.unfinished, true); assert.ok(b.problems.length > 0, "the problems print");
  assert.equal(b.price.at(-1)[1], "Unfinished");
  assert.equal(b.subtitle, "Workshop design · no chassis · no power plant");
});

/** A full design (code r1 #5): Berserker's mods, mounts and kit, cargo to the item limit, a long name and long notes. */
function fullDesign() {
  let b = berserker();
  b = applyVehicleOp(b, { op: "setName", name: "Кириллица Ελληνικά " + "Berserker Of The Long Road ".repeat(3).trim() }, lookup, { tables });
  while (b.actor.items.length < MAX_VEHICLE_ITEMS) b = applyVehicleOp(b, { op: "addGear", catalogId: MEDKIT, quantity: 99 }, lookup, { tables });
  return applyVehicleOp(b, { op: "setNotes", notes: "A design's notes, Кириллица. ".repeat(600).slice(0, 20000) }, lookup, { tables });
}
const FIXTURES = [["Berserker", () => vehicleSheetModel(withSheet(berserker()))], ["Patrol", () => vehicleSheetModel(withSheet(patrol()))],
  ["blank design", () => vehicleSheetModel(withSheet(blank()))], ["biggest", () => vehicleSheetModel(withSheet(biggest()))],
  ["full design", () => vehicleSheetModel(withSheet(fullDesign()))]];
const squash = (s) => String(s).replace(/\s+/g, "");
/** The fit test (as test/sheet.test.mjs): every string placed, cells exact, inside the safe area, nothing overlapping. */
async function fits(name, model, opts) {
  const { pdf, runs, shapes, cells, size: [W, H], margin, pages } = await renderSheet(model, { ...opts, layout: "vehicle" });
  const byCell = new Map();
  for (const r of runs) if (r.cell) byCell.set(r.cell, (byCell.get(r.cell) ?? "") + r.text);
  for (const [id, t] of Object.entries(cells)) assert.equal(squash(byCell.get(id) ?? ""), squash(t), `${name}: cell "${t.slice(0, 60)}" was not placed exactly`);
  const cellSet = new Set(Object.values(cells).map(squash)), free = squash(runs.filter(r => !r.cell && (r.kind === "text" || r.kind === "head")).map(r => r.text).join(""));
  const want = [model.title, model.subtitle, ...model.problems.flat(), ...model.stats.flat(), ...model.weapons.flat(), ...model.mods.flat(), ...model.cargo.flat(),
    ...model.price.flat(), ...model.damageMods.flat(), model.notes].filter(Boolean);
  for (const s of want) assert.ok(cellSet.has(squash(s)) || free.includes(squash(s)), `${name}: "${String(s).slice(0, 60)}" was not placed`);
  for (const r of runs) {
    assert.ok(r.x >= margin - 0.5 && r.x + r.w <= W - margin + 0.5 && r.y >= margin - 0.5 && r.y + r.h <= H - margin + 0.5, `${name}: "${r.text}" leaves the safe area`);
    assert.ok(r.size >= 6.5, `${name}: "${r.text}" is under the size floor`);
    assert.ok(r.x + r.w <= r.box.x + r.box.w + 0.5, `${name}: "${r.text}" leaves its box`);
  }
  for (const b of shapes) assert.ok(b.x >= margin - 0.5 && b.x + b.w <= W - margin + 0.5 && b.y >= margin - 0.5 && b.y + b.h <= H - margin + 0.5, `${name}: a ${b.kind} leaves the safe area`);
  assert.equal(shapes.filter(b => b.kind === "box").length, model.monitor.boxes, `${name}: the monitor's boxes`);
  for (const list of Map.groupBy(runs, r => r.page).values()) {
    list.sort((a, b) => a.y - b.y);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].y < list[i].y + list[i].h - 0.5; j++) {
      const a = list[i], b = list[j];
      assert.ok(!(a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h * 0.8 && b.y < a.y + a.h * 0.8), `${name}: "${a.text}" overlaps "${b.text}"`);
    }
  }
  const doc = await pdfDocument({ data: new Uint8Array(pdf), useSystemFonts: false, isEvalSupported: false }).promise;
  let text = "";
  for (let p = 1; p <= doc.numPages; p++) text += (await (await doc.getPage(p)).getTextContent()).items.map(i => i.str).join("");
  assert.equal(squash(text), squash([...runs].sort((a, b) => a.page - b.page).map(r => r.text).join("")), `${name}: the PDF's text is what was placed`);
  return { pages, runs };
}
for (const [name, make] of FIXTURES) {
  const model = make();
  for (const style of STYLES) for (const paper of Object.keys(PAPER)) for (const font of Object.keys(FONT_SETS))
    test(`vehicle fit: ${name} · ${style} · ${paper} · ${font}`, () => fits(name, model, { style, paper, font }));
}

test("a long vehicle continues onto later pages with every row placed; an impossible name is refused, never cut", async () => {
  const m = vehicleSheetModel(withSheet(patrol()));
  m.cargo = Array.from({ length: 80 }, (_, i) => [`Crate of spare parts number ${i}`, "×1", "100¥", "SR2 p.250"]);   // beyond the app's 30 items: renderer only (r1 #9)
  const { pages, runs } = await fits("80 cargo rows", m, { style: "classic" });
  assert.ok(pages >= 2);
  assert.ok(runs.some(r => r.page > 1 && /CARGO \(CONTINUED\)/i.test(r.text)), "the table says it continues");
  const huge = vehicleSheetModel(withSheet(patrol())); huge.subtitle = "X ".repeat(4000);
  await assert.rejects(renderSheet(huge, { layout: "vehicle" }), (e) => e instanceof SheetError && /too long/.test(e.message));
});

test("server: a vehicle prints; an NPC doesn't; another user's vehicle is not found; a design without tables says so", async () => {
  const { testContext, PW } = await import("./helpers.mjs");
  const { buildApp } = await import("../server/app.mjs");
  const { loadConfig } = await import("../server/config.mjs");
  const A = await import("../server/auth/accounts.mjs");
  const t = await testContext(), ORIGIN = "https://hoi.example", D = "/api/documents";
  const app = await buildApp({ ctx: t.ctx, config: loadConfig({ NODE_ENV: "production", BASE_URL: ORIGIN }), logger: false, catalog });
  const person = async (username, secret) => {
    const res = await app.inject({ method: "POST", url: "/api/redeem", headers: { origin: ORIGIN }, payload: { secret, username, password: PW } });
    const cookie = res.headers["set-cookie"].split(";")[0], csrf = (await app.inject({ url: "/api/session", headers: { cookie } })).json().csrf;
    return (method, url, body) => app.inject({ method, url, headers: { origin: ORIGIN, cookie, "x-csrf-token": csrf, ...(method === "GET" ? {} : { "idempotency-key": randomUUID() }) }, ...(body ? { payload: body } : {}) });
  };
  const boss = await person("Boss", (await A.bootstrap(t.ctx)).secret), razor = await person("Razor", (await A.createInvite(t.ctx)).secret);
  const v = (await boss("POST", `${D}/vehicles/import`, berserkerFile())).json().document.id;
  const res = await boss("GET", `${D}/${v}/sheet.pdf?style=record&paper=a4&t=1`);
  assert.equal(res.statusCode, 200, res.body);
  assert.equal(res.headers["content-type"], "application/pdf"); assert.match(res.headers["content-disposition"], /filename="Berserker-vehicle-sheet\.pdf"/, "named after the vehicle");
  assert.equal(res.rawPayload.subarray(0, 5).toString(), "%PDF-");
  // What the route computed reaches the page: stats with mods, the mounts, the price (code r1 #6).
  const doc = await pdfDocument({ data: new Uint8Array(res.rawPayload), useSystemFonts: false, isEvalSupported: false }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) text += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(" ") + " ";
  for (const want of ["Workshop design · Tractor", "4 (off-road 13)", "18 of 46 CF used", "Remote Turret (Small)", "Firearm Conversion Kit", "1,657,150¥", "Not imported from Foundry"])
    assert.ok(squash(text).includes(squash(want)), `the printed sheet shows "${want}"`);
  const p = (await boss("POST", `${D}/vehicles`, { catalogId: PATROL })).json().document.id;
  assert.equal((await boss("GET", `${D}/${p}/sheet.pdf`)).statusCode, 200, "a catalog vehicle prints");
  const n = (await boss("POST", `${D}/npcs`, { name: "Ganger" })).json().document.id;
  assert.equal((await boss("GET", `${D}/${n}/sheet.pdf`)).json().code, "wrong-kind");
  assert.equal((await razor("GET", `${D}/${v}/sheet.pdf`)).statusCode, 404, "another user's vehicle");
  const design = app.catalog.design;
  app.catalog.design = null;
  try {
    const r = await boss("GET", `${D}/${v}/sheet.pdf`);
    assert.equal(r.statusCode, 503); assert.equal(r.json().code, "no-tables");
    assert.equal((await boss("GET", `${D}/${p}/sheet.pdf`)).statusCode, 200, "a catalog vehicle needs no tables");
  } finally { app.catalog.design = design; }
  await app.close();
});
