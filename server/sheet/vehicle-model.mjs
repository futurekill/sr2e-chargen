/**
 * The vehicle sheet's model (docs/PLAN-vehicle-sheet.md 3): a garage vehicle as rows of plain strings. Pure: the route
 * puts what needs the design tables (the price, the one design result, the chassis and plant names) in `body._sheet`.
 */
import { plain, cite, effectiveOf, legendOf, weaponFields } from "./model.mjs";
import { htmlText } from "./strip.mjs";
import { modRated } from "../../shared/vehicle.mjs";

const nuyen = (n) => `${Math.round(Number(n) || 0).toLocaleString("en-US")}¥`;
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const has = (v) => v !== undefined && v !== null && v !== "";
/** SR2 p.109, VEHICLE DAMAGE MODIFIERS (checked on the page render): the book's three rows; Destroyed has none. */
export const DAMAGE_MODS = [["Light", "+1", "−1", "No change"], ["Moderate", "+2", "−2", "75%"], ["Serious", "+3", "−3", "50%"]];

export function vehicleSheetModel(body) {
  const actor = body.actor ?? {}, sys = actor.system ?? {}, items = actor.items ?? [], sheet = body._sheet ?? {};
  const designed = !!body.design, r = sheet.design ?? null, e = effectiveOf({ system: sys, items });
  // A stat prints only when the vehicle STORES it (a blank design stores none: no invented Body 0; r2 #1).
  const stored = (k) => Object.hasOwn(sys, k) && has(sys[k]);
  const val = (k) => plain(String(e[k] ?? sys[k]), 40);
  const stats = [];
  const row = (label, k, text = val(k)) => { if (stored(k)) stats.push([label, text]); };
  // Off-road handling with its mods too (vehicleEffective adjusts the pair, as the Workshop shows it).
  row("Handling", "handling", `${val("handling")}${stored("handlingOffRoad") ? ` (off-road ${val("handlingOffRoad")})` : ""}`);
  row("Speed", "speed", `${Number(sys.stallSpeed) > 0 ? `${val("stallSpeed")}/` : ""}${val("speed")}${Number(sys.stallSpeed) > 0 ? " (stall/maximum)" : ""}`);
  for (const [label, k] of [["Acceleration", "acceleration"], ["Body", "body"], ["Armor", "armor"], ["Signature", "signature"], ["Autonav", "autonav"], ["Pilot", "pilot"], ["Sensor", "sensor"]]) row(label, k);
  const b = r?.budgets;
  row("Cargo", "cargo", b ? `${b.cfUsed} of ${b.cargo} CF used` : `${val("cargo")} CF`);
  row("Load", "load", b ? `${b.loadUsed} of ${b.load} kg used` : `${val("load")} kg`);
  row("Seating", "seating", `${plain(sys.seating, 40)}${Number(sys.seatingExtra) > 0 ? ` (+${plain(sys.seatingExtra, 10)})` : ""}`);
  row("Entry points", "entryPoints", plain(sys.entryPoints, 40));
  if (Number(sys.fuelSize) > 0) stats.push(["Fuel", plain([cap(sys.fuelType), sys.fuelSize, sys.fuelUnit].filter(has).join(" "), 60)]);
  if (Number(sys.economy) > 0) stats.push(["Economy", plain([sys.economy, sys.economyUnit].filter(has).join(" "), 60)]);
  for (const [label, k] of [["Landing/takeoff profile", "ltProfile"], ["Setup time", "setupTime"], ["Other features", "otherFeatures"]]) if (stored(k)) stats.push([label, plain(sys[k], 400)]);

  const byId = new Map(items.map(i => [i._id, i]));
  const kitOf = (w) => items.find(k => k.flags?.sr2e?.kitFor === w._id);
  const weapons = items.filter(i => i.type === "weapon" && (i.flags?.sr2e?.mount || i.flags?.sr2e?.mountId)).map(w => {
    const f = w.flags.sr2e, kit = kitOf(w);
    const mount = f.mountId ? plain(byId.get(f.mountId)?.name ?? "") : cap(plain(f.mount, 40));
    const wf = weaponFields(w.system ?? {});
    return [plain(w.name), [mount, kit && plain(kit.name)].filter(Boolean).join(" + "), [wf.damage, wf.mode, wf.ammo && `ammo ${wf.ammo}`].filter(Boolean).join(" · "), cite(w.system)];
  });
  const choiceText = (c) => Object.entries(c && typeof c === "object" ? c : {}).filter(([, v]) => has(v) && typeof v !== "object").map(([k, v]) => `${k} ${v}`).join(", ");
  const mods = items.filter(i => i.flags?.sr2e?.designMod && !i.flags.sr2e.kitFor).map(m => [plain(m.name),
    modRated(m.system ?? {}) ? `R${plain(m.system.rating, 10)}` : "", plain(choiceText(m.system?.custom?.choice), 200), cite(m.system)]);
  const cargo = items.filter(i => i.flags?.sr2e?.cargo).map(c => [plain(c.name), `×${plain(c.flags.sr2e.quantity ?? 1, 10)}`, nuyen((Number(c.system?.cost) || 0) * (c.flags.sr2e.quantity ?? 1)), cite(c.system)]);

  // The Vehicle page's Price box: the same labels and the same vehiclePrice numbers.
  const p = sheet.price ?? {}, price = [];
  if (designed) price.push(["Design (Rigger 2 p.114)", p.unfinished ? "Unfinished" : nuyen(p.vehicle)]);
  else price.push(["Vehicle (p.264)", p.vehicle ? nuyen(p.vehicle) : "Restricted"]);
  if (p.points) price.push(["Firmpoints fitted (p.251)", nuyen(p.points)]);
  price.push([designed ? "Weapons on the mounts (list price, R20)" : "Weapons (adapted ×2, p.251; vehicle weapons at list)", nuyen(p.weapons)], ["Cargo", nuyen(p.cargo)],
    ["Total", p.vehicle ? nuyen(p.total) : designed ? "Unfinished" : "Restricted"]);

  const unfinished = designed && !r?.valid;
  const problems = unfinished ? (r?.problems ?? sheet.problems ?? []).map(x => [plain(x.msg, 400), plain(x.page ?? "", 20)]) : [];
  const subtitle = designed
    ? `Workshop design · ${plain(sheet.chassis, 80) || "no chassis"} · ${plain(sheet.plant, 80) || "no power plant"}`
    : ["Garage vehicle", cite(sys)].filter(Boolean).join(" · ");
  const cm = sys.conditionMonitor ?? {}, boxes = Math.min(20, Math.max(1, Number(cm.max) || 10));
  const model = { title: plain(body.name, 120) || "Vehicle", subtitle, unfinished, problems, stats, weapons, mods, cargo, price,
    monitor: { boxes, filled: Math.min(boxes, Math.max(0, Math.floor(Number(cm.value) || 0))) }, damageMods: DAMAGE_MODS,
    // The catalog's own text first (a catalog vehicle's book notes, e.g. its cruising/maximum speed; r2 #2), then the user's.
    notes: [plain(htmlText(sys.notes)), plain(body.notes ?? "")].filter(Boolean).join("\n\n") };
  model.legend = legendOf({ gear: [...weapons, ...mods, ...cargo, [cite(sys)]] });
  return model;
}
