/** Weapons on a design's Rigger 2 mounts (docs/PLAN-workshop-mounts.md; R2 p.131–135), through the app's reducer. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCatalog, designTables } from "../tools/build-catalog.mjs";
import { entryOf } from "../server/catalog.mjs";
import { newDesignedVehicle, applyVehicleOp, vehiclePrice, vehicleActor, vehicleBooks, designResult } from "../shared/vehicle.mjs";
import { blankDesign } from "../shared/rules.mjs";

const root = new URL("../", import.meta.url);
const pins = JSON.parse(readFileSync(new URL("content-pins.json", root), "utf8")).content, contentDir = new URL("content", root).pathname;
const built = buildCatalog({ pins, contentDir }), tables = designTables({ pins, contentDir });
const catalog = { byId: new Map(built.entries.map(e => [e.id, e])), vehicles: new Map() };
const lookup = (id) => entryOf(catalog, id);
const op = (b, o) => applyVehicleOp(b, o, lookup, { tables });
const M = (id) => `sr2e-rigger-2.r2-vehicle-mods.${id}`, W = (id) => `sr2e.weapons.${id}`;
const FIXED_FIRM = M("9899f9283b954643"), MINI = M("e9082bd14a794425"), PINTLE = M("07ce1f02240a4aca");
const AK97 = W("9a954abc8f8a3315"), PREDATOR = W("238ee9d5c429d332"), HMG = W("ee9947f739c2cac6"), VALIANT = W("8ee88fc80bdff8f4");
const sedan = () => ({ ...blankDesign(), chassisKey: "sedan", powerPlantKey: "gasoline-cars-sedan" });
const secure = (d) => ({ ...d, markUp: { ...d.markUp, multipliers: { ...(d.markUp?.multipliers ?? {}), security: 2 } } });
const mountIdOf = (b, key) => b.actor.items.find(i => i.flags?.sr2e?.catalogId === key)._id;

function designWithMounts() {
  // A turret needs the room (6 CF); a design with mounts takes the security/military multiplier (p.131).
  let b = op(newDesignedVehicle(tables, "Gunboat"), { op: "setDesign", design: { ...secure(sedan()), cargo: 2 } });
  b = op(b, { op: "addDesignMod", catalogId: FIXED_FIRM, rating: 1 });
  b = op(b, { op: "addDesignMod", catalogId: MINI, rating: 1 });
  return b;
}

test("a rifle on a fixed firmpoint brings its kit; its DP, its weight on the Load, its price at list", () => {
  let b = designWithMounts();
  const dpBefore = designResult(b, tables).dp, loadBefore = designResult(b, tables).budgets.loadUsed;
  b = op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: mountIdOf(b, FIXED_FIRM) });
  const w = b.actor.items.find(i => i.type === "weapon");
  const kit = b.actor.items.find(i => i.flags?.sr2e?.kitFor === w._id);
  assert.equal(kit.flags.sr2e.catalogId, M("678b4d77eb54b3d7"), "the Rifle/Shotgun/LMG kit");
  assert.equal(kit.flags.sr2e.designMod, true);
  const r = designResult(b, tables);
  assert.equal(r.valid, true, JSON.stringify(r.problems));
  assert.equal(r.dp, dpBefore + 2, "the kit's 2 Design Points (p.131)");
  assert.equal(r.budgets.loadUsed, loadBefore + 0.5 + Number(lookup(AK97).system.weight), "the kit's 0.5 kg and the rifle's weight (p.132)");
  const p = vehiclePrice(b, tables);
  assert.equal(p.weapons, Number(lookup(AK97).system.cost), "list price, not doubled (R20)");
  assert.equal(p.total, r.price + p.weapons);
  assert.equal(w.flags.sr2e.mount, "firmpoint");
});

test("what a mount refuses: a heavy weapon on a firmpoint, a pistol in a turret, a turret over its Weapon Value, a second weapon on a fixed mount", () => {
  let b = designWithMounts();
  const firm = mountIdOf(b, FIXED_FIRM), mini = mountIdOf(b, MINI);
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: HMG, mountId: firm }), /hardpoints/);
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: PREDATOR, mountId: mini }), /no value/);
  b = op(b, { op: "mountDesignWeapon", catalogId: VALIANT, mountId: mini });   // LMG: 1.5 of 2
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: mini }), /Weapon Value 2; this would make 2.5/);
  b = op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: firm });
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: firm }), /holds one weapon/);
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: "gv00000000000099" }), /isn't a weapon mount/);
});

test("an occupied mount and a linked kit can't be removed; unmounting takes the kit; the mount then goes", () => {
  let b = designWithMounts();
  const firm = mountIdOf(b, FIXED_FIRM);
  b = op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: firm });
  const w = b.actor.items.find(i => i.type === "weapon"), kit = b.actor.items.find(i => i.flags?.sr2e?.kitFor === w._id);
  assert.throws(() => op(b, { op: "removeDesignMod", itemId: firm }), /holds weapons/);
  assert.throws(() => op(b, { op: "removeDesignMod", itemId: kit._id }), /converts/);
  const n = b.actor.items.length;
  b = op(b, { op: "unmountWeapon", itemId: w._id });
  assert.equal(b.actor.items.length, n - 2, "the weapon and its kit");
  b = op(b, { op: "removeDesignMod", itemId: firm });
  assert.ok(!b.actor.items.some(i => i._id === firm));
});

test("a pintle needs no kit (p.133); the export keeps mount links; books include each weapon's", () => {
  let b = op(newDesignedVehicle(tables, "Pickup"), { op: "setDesign", design: secure(sedan()) });
  b = op(b, { op: "addDesignMod", catalogId: PINTLE, rating: 1 });
  b = op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: mountIdOf(b, PINTLE) });
  assert.equal(b.actor.items.filter(i => i.flags?.sr2e?.kitFor).length, 0);
  assert.equal(designResult(b, tables).valid, true);
  const exp = vehicleActor(b), w = exp.items.find(i => i.type === "weapon");
  assert.equal(w.flags.sr2e.mountId, mountIdOf(b, PINTLE));
  assert.deepEqual(vehicleBooks(b), ["r2"]);
  const other = structuredClone(b); other.actor.items.find(i => i.type === "weapon").system.citation = { book: "ff", page: "1" };
  assert.deepEqual(vehicleBooks(other), ["ff", "r2"], "a mounted weapon's own book joins (code review r1 #5)");
});

test("a conversion kit can't be added on its own (code review r1 #1)", () => {
  const b = designWithMounts();
  assert.throws(() => op(b, { op: "addDesignMod", catalogId: M("678b4d77eb54b3d7"), rating: 1 }), /added with the weapon/);
});

// Part 3b (docs/PLAN-workshop-mounts-2.md): other books' weapons; missile/rocket mounts (R2 p.133); the p.131 multiplier.
const EXT = M("b043a33076ce8cc6"), INT = M("6b94ad02ae9ae211"), AVM = W("64d1f53fa35c8d71");
const SSC_G12 = "sr2e-street-samurai-catalog.ssc-weapons.97d54bd62ae243a2", LAW = "sr2e-fields-of-fire.ff-weapons.8f96c3dd1fa269e7";

test("a design with mounts and no security/military multiplier is unfinished (p.131)", () => {
  let b = op(newDesignedVehicle(tables, "Civvy"), { op: "setDesign", design: sedan() });
  b = op(b, { op: "addDesignMod", catalogId: FIXED_FIRM, rating: 1 });
  const r = designResult(b, tables);
  assert.ok(r.problems.some(p => p.code === "mountGrade"), JSON.stringify(r.problems));
  assert.equal(vehiclePrice(b, tables).unfinished, true);
  b = op(b, { op: "setDesign", design: secure(b.design.choices) });
  assert.ok(!designResult(b, tables).problems.some(p => p.code === "mountGrade"));
});

test("an SSC rifle goes on a fixed mount with its kit; a disposable LAW is refused; the book is listed", () => {
  let b = designWithMounts();
  b = op(b, { op: "mountDesignWeapon", catalogId: SSC_G12, mountId: mountIdOf(b, FIXED_FIRM) });
  const w = b.actor.items.find(i => i.type === "weapon");
  assert.equal(b.actor.items.find(i => i.flags?.sr2e?.kitFor === w._id).flags.sr2e.catalogId, M("678b4d77eb54b3d7"));
  assert.equal(designResult(b, tables).valid, true, JSON.stringify(designResult(b, tables).problems));
  assert.ok(vehicleBooks(b).includes("ssc"));
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: LAW, mountId: mountIdOf(b, MINI) }), /can't be put on a Rigger 2 mount/);
});

test("missile mounts: missiles only; Body missiles on a ground vehicle's external mounts; Signature; price at list", () => {
  let b = op(newDesignedVehicle(tables, "Rack"), { op: "setDesign", design: secure(sedan()) });
  b = op(b, { op: "addDesignMod", catalogId: EXT, rating: 1 });
  const ext = mountIdOf(b, EXT), body = designResult(b, tables).stats.body;
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: AK97, mountId: ext }), /missiles and rockets, not guns/);
  for (let i = 0; i < body; i++) b = op(b, { op: "mountDesignWeapon", catalogId: AVM, mountId: ext });
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: AVM, mountId: ext }), new RegExp(`a Body ${body} vehicle carries ${body}`));
  const r = designResult(b, tables);
  assert.equal(r.valid, true, JSON.stringify(r.problems));
  assert.equal(r.mountSignature, -1);
  assert.equal(b.actor.items.filter(i => i.type === "vehicle_mod" && i.flags?.sr2e?.kitFor).length, 0, "no kit for a missile");
  assert.equal(vehiclePrice(b, tables).weapons, body * Number(lookup(AVM).system.cost));
  const actor = vehicleActor(b);
  assert.equal(actor.items.filter(i => i.flags?.sr2e?.mountId === ext).length, body);
});

test("internal missile mount: 2 CF of actuators plus 3 CF per 2 missiles; a civilian external rack needs roll bars", () => {
  let b = op(newDesignedVehicle(tables, "Bay"), { op: "setDesign", design: { ...secure(sedan()), cargo: 6 } });
  b = op(b, { op: "addDesignMod", catalogId: INT, rating: 1 });
  const cf0 = designResult(b, tables).budgets.cfUsed;
  b = op(b, { op: "mountDesignWeapon", catalogId: AVM, mountId: mountIdOf(b, INT) });
  assert.equal(designResult(b, tables).budgets.cfUsed, cf0 + 3);
  b = op(b, { op: "mountDesignWeapon", catalogId: AVM, mountId: mountIdOf(b, INT) });
  assert.equal(designResult(b, tables).budgets.cfUsed, cf0 + 3, "the second missile shares the pair's 3 CF");
  let c = op(newDesignedVehicle(tables, "Civvy rack"), { op: "setDesign", design: sedan() });
  c = op(c, { op: "addDesignMod", catalogId: EXT, rating: 1 });
  assert.ok(designResult(c, tables).problems.some(p => p.code === "missileRollBars"));
});

test("an aircraft rack over 300 kg is refused even when another identical rack is already over (code review r1)", () => {
  const JAB = "sr2e-rigger-2.r2-vehicle-weapons.5872980ce5d219f6";   // 200 kg
  let b = op(newDesignedVehicle(tables, "Racks"), { op: "setDesign", design: { ...secure(sedan()), load: 100 } });
  b = op(b, { op: "addDesignMod", catalogId: EXT, rating: 1 });
  b = op(b, { op: "addDesignMod", catalogId: EXT, rating: 1 });
  const [a, c] = b.actor.items.filter(i => i.flags?.sr2e?.catalogId === EXT).map(i => i._id);
  b = op(b, { op: "mountDesignWeapon", catalogId: JAB, mountId: a });
  b = op(b, { op: "mountDesignWeapon", catalogId: JAB, mountId: c });
  const air = Object.keys(tables.chassis).find(k => tables.chassis[k].category === "fixedWing");
  const pp = Object.keys(tables.powerPlants).find(k => (tables.powerPlants[k].chassis ?? []).includes(air));
  const flip = (x) => op(x, { op: "setDesign", design: { ...x.design.choices, chassisKey: air, powerPlantKey: pp } });
  b = flip(b);
  b.actor.items.push({ ...structuredClone(b.actor.items.find(i => i.flags?.sr2e?.mountId === a)), _id: "gv00000000000090" });   // A: 400 kg
  assert.equal(designResult(b, tables).problems.filter(p => p.code === "missileMountKg").length, 1);
  assert.throws(() => op(b, { op: "mountDesignWeapon", catalogId: JAB, mountId: c }), /carries 400 kg/);
});

test("autosofts (R2 p.99–100): drones only, Rating × 2,500 points, nothing above the priced ratings", () => {
  const TAPS = M("64150d0d4e464e68"), CS = M("186a84bad6b98d60");
  assert.equal(lookup(TAPS)?.system?.modKey, "autosoft-taps");
  let car = op(newDesignedVehicle(tables, "Car"), { op: "setDesign", design: sedan() });
  assert.throws(() => op(car, { op: "addDesignMod", catalogId: TAPS, rating: 1 }), /drones only/);
  // A rotor drone (vehicle type "rotor"): the chassis' drone trait counts.
  let d = op(newDesignedVehicle(tables, "Spotter"), { op: "setDesign", design: { ...blankDesign(), chassisKey: "rotaryUavS", powerPlantKey: "electric-body-0-drone" } });
  const dp0 = designResult(d, tables).dp;
  d = op(d, { op: "addDesignMod", catalogId: TAPS, rating: 2 });
  assert.equal(designResult(d, tables).dp, dp0 + 5000, "Rating 2 × 2,500 points");
  assert.throws(() => op(d, { op: "addDesignMod", catalogId: TAPS, rating: 3 }), /over the maximum 2/);
  assert.throws(() => op(d, { op: "addDesignMod", catalogId: CS, rating: 4 }), /over the maximum 3/);
  d = op(d, { op: "addDesignMod", catalogId: CS, rating: 3 });
  assert.equal(designResult(d, tables).dp, dp0 + 5000 + 7500);
});
