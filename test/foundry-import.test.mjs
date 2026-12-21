/** Vehicles and NPCs from Foundry (docs/PLAN-import-vehicles-npcs.md): vehicles replayed from the catalog, NPCs bounded. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { buildCatalog, designTables, vehicleSources, npcSources } from "../tools/build-catalog.mjs";
import { entryOf } from "../server/catalog.mjs";
import { vehicleFromFoundry, vehiclePrice, vehicleActor, newVehicle, applyVehicleOp, designResult } from "../shared/vehicle.mjs";
import { npcFromFoundry, newNpc, npcActor, npcView, applyNpcOp } from "../shared/npc.mjs";
import { vehicleToFoundry } from "../shared/foundry.mjs";

const root = new URL("../", import.meta.url);
const pins = JSON.parse(readFileSync(new URL("content-pins.json", root), "utf8")).content, contentDir = new URL("content", root).pathname;
const built = buildCatalog({ pins, contentDir }), tables = designTables({ pins, contentDir });
const catalog = { byId: new Map(built.entries.map(e => [e.id, e])), vehicles: new Map(Object.entries(vehicleSources({ pins, contentDir }))),
  npcs: new Map(Object.entries(npcSources({ pins, contentDir }))), design: tables,
  index: built.entries.map(e => ({ e, hay: e.name.toLowerCase() })), manifest: { books: [], pins: [{ id: "sr2e", version: "0.183.0" }] } };
const lookup = (id) => entryOf(catalog, id);
const uuids = new Map(built.entries.filter(e => e.uuid).map(e => [e.uuid, e.id]));
const opts = { lookup, byUuid: (u) => uuids.get(u) ?? null, tables, pinnedVersion: "0.183.0" };
const berserker = () => JSON.parse(readFileSync(new URL("test/fixtures/foundry-vehicle-berserker.json", root), "utf8"));
const LEFT = ["Sensor Upgrade: Thermographic Imaging", "Sensor Upgrade: Low-Light Imaging", "Sensor Upgrade: Flare Compensation", "External Cargo Mount", "Large Vehicle Smoke Generator"];
const ids = (b) => b.actor.items.map(i => i.flags.sr2e.catalogId).sort();
const PATROL = "sr2e.vehicles.5af822ac2cddf8b8", HMG = "sr2e.weapons.ee9947f739c2cac6";

test("Berserker (a real Workshop export) imports as a designed vehicle at the same price; its customizations are listed, never copied", () => {
  const { body, dropped } = vehicleFromFoundry(berserker(), opts);
  assert.deepEqual(dropped, LEFT);
  assert.deepEqual(body.importDropped, LEFT);
  assert.equal(vehiclePrice(body, tables).total, 1657150);
  assert.equal(designResult(body, tables).valid, true);
  assert.equal(body.actor.items.length, 16);
  assert.equal(body.actor.items.filter(i => i.flags.sr2e.kitFor).length, 1, "the conversion kit comes back once, with its weapon");
  for (const w of body.actor.items.filter(i => i.type === "weapon")) assert.ok(body.actor.items.some(m => m._id === w.flags.sr2e.mountId && m.flags.sr2e.designMod), `${w.name} sits on a new mount id`);
  assert.equal(body.notes, `Not imported from Foundry: ${LEFT.join(", ")}. The app has no place for them (after-build customizations, or parts not in its catalog); add them in Foundry.\n\nA diesel trike & its rider.\n\nLine one\nline two`);
  // Tampered prices change nothing: the import reads only catalog entries (trust boundary).
  const cheap = berserker();
  cheap.system.cost = 1;
  for (const i of cheap.items) Object.assign(i.system, { cost: 0, dp: 0, dpPerLevel: 0 });
  assert.equal(vehiclePrice(vehicleFromFoundry(cheap, opts).body, tables).total, 1657150);
  const odd = berserker(); delete odd.items.find(i => i.name === "Ares MP-LMG").flags.sr2e.catalogId;
  assert.ok(vehicleFromFoundry(odd, opts).dropped.includes("Ares MP-LMG"), "an uncatalogued weapon on a good mount is left out, not refused");
  // Order-free: mods that need another one land in a later pass (r1 #3).
  const rev = berserker(); rev.items.reverse();
  const r = vehicleFromFoundry(rev, opts).body;
  assert.equal(vehiclePrice(r, tables).total, 1657150); assert.deepEqual(ids(r), ids(body));
  // Round trip: no new left-outs, the same price and notes (the warning paragraph is now the user's own note).
  const again = vehicleFromFoundry(JSON.parse(JSON.stringify(vehicleToFoundry(vehicleActor(body), "0.183.0", body.catalogId))), opts);
  assert.deepEqual(again.dropped, []); assert.equal(vehiclePrice(again.body, tables).total, 1657150); assert.equal(again.body.notes, body.notes);
});

test("vehicle import refusals: broken links, ratings, gamemaster options, newer files, sizes, unknown vehicles, a catalogued part that won't fit", () => {
  const no = (edit, re) => { const f = berserker(); edit(f); assert.throws(() => vehicleFromFoundry(f, opts), re); };
  no(f => { f.items[1]._id = f.items[0]._id; }, /isn't a unique Foundry id/);
  no(f => { f.items.find(i => i.type === "weapon").flags.sr2e.mountId = "gv00000000000099"; }, /mount link is broken/);
  no(f => { f.items.find(i => i.flags?.sr2e?.kitFor).flags.sr2e.kitFor = "gv00000000000099"; }, /weapon link is broken/);
  no(f => { f.items.find(i => i.name === "Standard Vehicle Armor").system.rating = 99; }, /rating isn't a whole number from 1 to 20/);
  no(f => { f.system.design.choices.gmDP = 5; }, /gamemaster sets/);
  no(f => { f._stats.systemVersion = "9.0.0"; }, /newer than this app knows/);
  no(f => { f.type = "npc"; }, /Only a vehicle actor/);
  no(f => { for (let n = 0; n < 50; n++) f.items.push({ ...structuredClone(f.items.at(-1)), _id: `zz${String(n).padStart(14, "0")}` }); }, /at most 60 items/);
  no(f => { delete f.system.design; }, /isn't from the app's catalog or the Rigger 2 Workshop/);
  no(f => { f.items[0].flags.sr2e.catalogId = HMG; }, /isn't a vehicle modification/);
  no(f => { delete f.items.find(i => i.name === "Standard Vehicle Armor").flags.sr2e.designMod; }, /in the catalog but has no place/);   // never dropped cheaper
  no(f => { delete f.items.find(i => i.name === "Remote Turret (Small)").flags.sr2e.catalogId; }, /Ares Vanquisher Minigun is in the catalog but has no place/);   // in the catalog, refused by its op: never dropped
  no(f => { f.items[0].flags = JSON.parse('{"__proto__": {"x": 1}}'); }, /won't read/);
});

test("a catalog vehicle round-trips by its catalog flag or its compendium source; the catalog's notes aren't doubled", () => {
  let b = newVehicle(lookup(PATROL), "Patrol One");
  b = applyVehicleOp(b, { op: "mountWeapon", catalogId: HMG, kind: "hardpoint" }, lookup);
  b = applyVehicleOp(b, { op: "setNotes", notes: "Mine." }, lookup);
  assert.ok(lookup(PATROL).actorSource.system.notes, "the core vehicle has notes of its own");
  const file = JSON.parse(JSON.stringify(vehicleToFoundry(vehicleActor(b), "0.183.0", b.catalogId)));
  assert.equal(file.flags.sr2e.catalogId, PATROL);
  const once = vehicleFromFoundry(file, opts), twice = vehicleFromFoundry(JSON.parse(JSON.stringify(vehicleToFoundry(vehicleActor(once.body), "0.183.0", once.body.catalogId))), opts);
  for (const r of [once, twice]) {
    assert.equal(r.body.notes, "Mine."); assert.deepEqual(r.dropped, []);
    assert.equal(vehiclePrice(r.body).total, vehiclePrice(b).total); assert.equal(r.body.catalogId, PATROL);
  }
  delete file.flags.sr2e; file._stats.compendiumSource = lookup(PATROL).uuid;
  assert.equal(vehiclePrice(vehicleFromFoundry(file, opts).body).total, vehiclePrice(b).total);
});

test("NPCs round-trip with their numbers, effects and item ids; every number the app reads is bounded", () => {
  for (const [id, rec] of catalog.npcs) {   // every book NPC and archetype: export, import, the same stat block
    const b = newNpc(rec, null, id); b.notes = "A note.";
    const back = npcFromFoundry(JSON.parse(JSON.stringify(vehicleToFoundry(npcActor(b), "0.183.0"))), opts);
    assert.deepEqual({ ...npcView(back), prRange: null }, { ...npcView(b), prRange: null }, rec.source.name);
    assert.equal(npcActor(back).system.biography, npcActor(b).system.biography, "the notes aren't added twice");
    assert.deepEqual(back.actor.items.map(i => i._id), b.actor.items.map(i => i._id), "ids kept");
  }
  const base = newNpc(null, "Ganger");
  base.actor.items.push({ _id: "gn00000000000007", name: "Charm", type: "gear", system: {}, flags: {},
    effects: [{ name: "Tough", changes: [{ key: "system.body.mod", mode: 2, value: "2" }] }] });
  const f = () => JSON.parse(JSON.stringify(vehicleToFoundry(npcActor(base), "0.183.0")));
  const got = npcFromFoundry(f(), opts);
  assert.equal(npcView(got).attributes.body, 5, "the item's effect still counts");
  assert.equal(applyNpcOp(got, { op: "addCustomSkill", name: "Brawl", category: "active", attribute: "strength", rating: 3 }).actor.items.at(-1)._id, "gn00000000000008", "a later item gets a fresh id");
  const neg = f(); neg.system.body.mod = -2;
  assert.equal(npcFromFoundry(neg, opts).actor.system.body.mod, -2, "a negative modifier is fine");
  const img = f(); img.img = " javascript:alert(1)"; img.prototypeToken.texture = { src: "data:image/png;base64,AA" };
  const safe = npcFromFoundry(img, opts);
  assert.equal(safe.actor.img, "icons/svg/mystery-man.svg"); assert.equal(safe.actor.prototypeToken.texture, undefined);
  const no = (edit, re) => { const j = f(); edit(j); assert.throws(() => npcFromFoundry(j, opts), re); };
  no(j => { j.system.body.base = 0; }, /body is out of range/);
  no(j => { j.system.quickness.mod = 1.5; }, /quickness modifier/);
  no(j => { j.system.body.base = 99; j.system.body.mod = 99; }, /body total/);
  no(j => { j.items[0].effects[0] = { name: "Odd", system: { changes: { key: "x" } } }; }, /effect is misshapen/);
  no(j => { j.items[0].system.rating = "999"; }, /rating isn't a whole number/);
  no(j => { j.system.race = "dragon"; }, /race/);
  no(j => { j.system.dicePools = { magic: { max: 1000 } }; }, /dice pools/);
  no(j => { j.items[0].effects[0].changes[0].value = "1000000000"; }, /body modifier is out of range/);   // after effects (r2 #4)
  no(j => { j.system.initiative.mod = 5; j.items[0].effects[0].changes[0] = { key: "system.initiative.mod", mode: 2, value: "-1000000000" }; }, /Initiative/);
  no(j => { j.effects = [{ name: "Haste", changes: [{ key: "system.reaction.mod", mode: 2, value: "2" }] }]; }, /effect on the actor itself/);
  no(j => { j.items[0]._id = "bad"; }, /unique Foundry id/);
  no(j => { j.type = "character"; }, /Only an NPC actor/);
  const status = f(); status.effects = [{ name: "Prone", changes: [] }];
  assert.ok(npcFromFoundry(status, opts), "a status marker with no changes is dropped, not refused");
});

/* ── The library ────────────────────────────────────────────────────────────────────────────────────────────── */
test("server: both imports store a document, are idempotent, charge the quota; the garage list and a purchase carry what they need", async () => {
  const { testContext, PW } = await import("./helpers.mjs");
  const { buildApp } = await import("../server/app.mjs");
  const { loadConfig } = await import("../server/config.mjs");
  const A = await import("../server/auth/accounts.mjs");
  const t = await testContext(), ORIGIN = "https://hoi.example", D = "/api/documents";
  const app = await buildApp({ ctx: t.ctx, config: loadConfig({ NODE_ENV: "production", BASE_URL: ORIGIN }), logger: false, catalog });
  const res = await app.inject({ method: "POST", url: "/api/redeem", headers: { origin: ORIGIN }, payload: { secret: (await A.bootstrap(t.ctx)).secret, username: "Boss", password: PW } });
  const cookie = res.headers["set-cookie"].split(";")[0], csrf = (await app.inject({ url: "/api/session", headers: { cookie } })).json().csrf;
  const call = (method, url, body, key = randomUUID()) => app.inject({ method, url, headers: { origin: ORIGIN, cookie, "x-csrf-token": csrf, ...(method === "GET" ? {} : { "idempotency-key": key }) }, ...(body ? { payload: body } : {}) });
  const key = randomUUID();
  const v = await call("POST", `${D}/vehicles/import`, berserker(), key);
  assert.equal(v.statusCode, 200, v.body);
  assert.equal(v.json().document.kind, "vehicle"); assert.deepEqual(v.json().dropped, LEFT);
  assert.equal((await call("POST", `${D}/vehicles/import`, berserker(), key)).json().document.id, v.json().document.id, "the same key and file: the same document");
  assert.equal((await call("POST", `${D}/vehicles/import`, { ...berserker(), type: "npc" })).json().code, "refused");
  const listed = (await call("GET", `${D}?limit=100`)).json().documents.find(d => d.id === v.json().document.id);
  assert.deepEqual(listed.importDropped, LEFT, "the character page shows what was left out before Buy");
  const n = await call("POST", `${D}/npcs/import`, vehicleToFoundry(npcActor(newNpc(null, "Ganger")), "0.183.0"));
  assert.equal(n.statusCode, 200, n.body); assert.equal(n.json().document.kind, "npc");
  assert.equal((await call("GET", `${D}/strips.pdf?ids=${n.json().document.id}`)).statusCode, 200, "the imported NPC prints");
  // A catalog vehicle from the garage, bought: its snapshot keeps the catalog id, so its export re-imports (r2 #2).
  const p = (await call("POST", `${D}/vehicles`, { catalogId: PATROL })).json().document.id;
  const cid = (await call("POST", `${D}/characters`, { name: "Rigger" })).json().document.id;
  const r = await call("POST", `${D}/${cid}/ops`, { revision: 1, ops: [{ op: "setPriority", category: "resources", letter: "A" }, { op: "buyGarageVehicle", garageId: p }] });
  assert.equal(r.statusCode, 200, r.body);
  const k = Object.keys(r.json().body.creation.vehicles)[0];
  assert.equal(r.json().body.creation.vehicles[k].catalogId, PATROL);
  assert.equal((await call("GET", `${D}/${cid}/foundry/vehicles/${k}`)).json().flags.sr2e.catalogId, PATROL);
  assert.equal((await call("GET", `${D}/${p}/foundry`)).json().flags.sr2e.catalogId, PATROL);
  await app.close();
});
