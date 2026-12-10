/**
 * The Resources shop's Category menu: one category per catalog entry, from fields every book fills the same way
 * (never folder names, which differ book to book). "" = no category (the entry shows only under "Everything").
 */
const WEAPON = { firearms: "firearms", armed_combat: "melee", unarmed_combat: "melee", projectile_weapons: "projectile", throwing_weapons: "projectile", heavy_weapons: "heavy", gunnery: "vehicle" };

export function shopCategory(e) {
  const s = e?.system ?? {};
  switch (e?.type) {
    case "weapon": return s.weaponType === "grenade" ? "grenade" : WEAPON[s.skill] ?? "";
    case "cyberware": return s.location === "internals" ? "bodyware" : s.location ?? "";
    case "vehicle": return s.vehicleType ?? "";
    case "gear": case "spell": case "program": return typeof s.category === "string" ? s.category : "";
    default: return "";
  }
}

const NAMES = { firearms: "Firearms", melee: "Melee", projectile: "Bows & thrown", grenade: "Grenades", heavy: "Heavy weapons", vehicle: "Vehicle weapons",
  headware: "Headware", bodyware: "Bodyware", cyberlimb: "Cyberlimbs", drone: "Drones", vectored_thrust: "Vectored thrust", rotor: "Rotorcraft",
  ground: "Ground vehicles", aircraft: "Aircraft", boat: "Boats", hovercraft: "Hovercraft", accessories: "Weapon accessories",
  weapon_platform: "Weapon platforms", skillsoft: "Skillsofts", cyberdeck: "Cyberdecks", comms: "Communications", misc: "Miscellaneous",
  gear: "Other gear", general: "General", working: "Work gear", documents: "Documents & IDs" };

/** A category key as words. */
export const shopCategoryName = (k) => NAMES[k] ?? (k ? k[0].toUpperCase() + k.slice(1).replaceAll("_", " ") : "");
