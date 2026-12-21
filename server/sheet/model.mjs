/**
 * The sheet model (docs/PLAN-sheet.md §2): one character as sections of plain strings, the single source every sheet
 * style draws. No markup: every user string is reduced to plain text here (controls and bidi overrides removed).
 */
import { htmlText } from "./strip.mjs";
import { derive, UNARMED_STRIKE } from "../../shared/derive.mjs";
import { validate, totemNames, CATEGORY_NAMES, ATTR_NAMES, MAGIC_NAMES } from "../../shared/creation.mjs";
import { secondhandDead, deriveProgram, label } from "../../shared/rules.mjs";
import { essenceOf, bodyCostOf } from "../../shared/purchase.mjs";
import { TABLES, racialProfile, metavariantNotes, vehicleEffective, BOOKS } from "../../shared/rules.mjs";

/** Plain, printable text: no control characters, no bidi overrides/isolates, single spaces. */
export function plain(v, max = Infinity) {
  // eslint-disable-next-line no-control-regex -- removing control characters is the point
  return String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f‪-‮⁦-⁩‎‏]/g, "")
    .replace(/[ \t]+/g, " ").trim().slice(0, max);
}
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
/** What a spell focus is bonded to: its spell, or its category of spells (core p.137). */
const bondedTo = (s, items, max) => s.spellSubtype === "category" ? (s.spellCategory ? `${cap(s.spellCategory)} spells` : "")
  : s.boundSpellId ? plain(items.find(x => x._id === s.boundSpellId)?.name ?? "", max) : "";
/** The code a citation prints: SR2, SSC, CT…; an unknown (imported) key bounded to 8 of [A-Z0-9] (sheet legend r3 #2). */
export const bookCode = (key) => {
  if (key === "sr2") return "SR2";
  const c = String(key ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  // An unknown key that would print a known book's code ("ct!" → CT) is marked, never taken for that book (code r1 #1).
  return !Object.hasOwn(BOOKS, key) && Object.hasOwn(BOOKS, c.toLowerCase()) ? `${c}?` : c;
};
export const cite = (s) => { if (!s?.citation?.page) return ""; const c = bookCode(s.citation.book); return c ? `${c} p.${s.citation.page}` : `p.${s.citation.page}`; };
const num = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000));
const nuyen = (n) => `${Math.round(n).toLocaleString("en-US")}¥`;

/** The table card's model: the sheet model with only the chosen rows, and none of the long sections. */
export function cardModel(body, chosen) {
  const m = sheetModel(body), keep = new Set(chosen);
  // Rows and their ids are filtered TOGETHER, so row i still finds its own id (docs/PLAN-record-sheet.md r2 #1).
  const rowIds = {}, out = {};
  for (const k of Object.keys(m.rowIds)) {
    const at = m.rowIds[k].map((id, i) => i).filter(i => keep.has(m.rowIds[k][i]) && (k !== "skills" || m.skills[i][3] === "active"));
    out[k] = at.map(i => m[k][i]); rowIds[k] = at.map(i => m.rowIds[k][i]);
  }
  const card = { ...m, card: true, attacks: out.attacks, skills: out.skills, cyberware: out.cyberware, spells: out.spells, powers: out.powers, bioware: [], rowIds,
    gear: [], foci: [], vehicles: [], qualities: [], history: [], notes: "", record: null, reference: [] };
  card.legend = legendOf(card);
  return card;
}

export function sheetModel(body) {
  const actor = body.actor, sys = actor.system, items = actor.items ?? [];
  const d = derive({ actor, options: body.creation?.options ?? {} });
  // Rigger 2 is Foundry's world setting: both Control Pools when they differ (PLAN-M5i Draft 3, r3 #1).
  const control = d.pools.controlRigger2 !== d.pools.control && d.pools.control > 0 ? `${d.pools.control} (Rigger 2 rules: ${d.pools.controlRigger2})` : String(d.pools.control);
  const cm = actor.system.conditionMonitor;
  // A metavariant (Companion p.39–44): "Troll (Cyclops)", its rules as a header line.
  const variant = racialProfile(sys, TABLES).variant, raceName = cap(sys.race ?? "human") + (variant ? ` (${plain(variant)})` : "");
  const variantNotes = metavariantNotes(sys, TABLES).join(" ");
  // A shapeshifter (Companion p.36–38): the attributes below are the human form; the animal form on its own line.
  const af = d.forms?.animal, short = { body: "B", quickness: "Q", strength: "S", charisma: "C", intelligence: "I", willpower: "W" };
  const animalLine = af ? [Object.entries(af.attributes).map(([a, v]) => `${short[a]} ${v}`).join(" "), `R ${af.reaction}`, `Init ${af.reaction} + ${af.initiativeDice}D6`,
    af.reach ? `Reach +${af.reach}` : "", af.dermalDice ? `dermal armor +${af.dermalDice} Body vs damage` : ""].filter(Boolean).join(" · ") : "";
  const check = validate(body);
  const pr = sys.chargen?.priorities ?? {};
  const magic = sys.magic ?? {};
  const totem = magic.totem ? totemNames()[magic.totem] ?? magic.totem : "";
  const magicLine = magic.type === "none" ? "Mundane"
    : `${cap(MAGIC_NAMES[magic.type] ?? magic.type)}${magic.tradition && magic.tradition !== "none" ? `, ${magic.tradition}` : ""}${totem ? ` (${totem})` : ""}`;
  const of = (t) => items.filter(i => i.type === t);
  // Building Points (Companion p.20–21): live during creation; after finishing, what finishing stored.
  const bp = { spent: check.budgets?.buildingPoints?.spent ?? body.creation?.finished?.buildingPoints ?? null,
    parts: check.budgets?.buildingPoints?.parts ?? body.creation?.finished?.buildingPointParts ?? null };

  const m = {
    title: plain(body.name),
    draft: !body.creation?.finished,
    header: [
      ["Metatype", sys.race === "shapeshifter" ? `Shapeshifter (${cap(sys.shapeshifter?.species ?? "")}), human form` : raceName],
      ...(variantNotes ? [["Metatype notes", plain(variantNotes, 400)]] : []),
      ...(animalLine ? [["Animal form", animalLine], ["Shapeshifter", "Severe allergy and vulnerability to silver; regenerates; rejects cyberware (Companion p.38)."]] : []),
      ["Magic", magicLine],
      sys.chargen?.priorityMethod === "points"   // point-based design (Companion p.20–21)
        // An imported character doesn't carry what it spent: the allotment alone, never "?".
        ? ["Creation", `Point-based, ${bp.spent == null ? "" : `${bp.spent} of `}${sys.chargen.buildingPoints ?? 100} Building Points`]
        : ["Priorities", Object.keys(CATEGORY_NAMES).map(c => `${CATEGORY_NAMES[c]} ${pr[c] || "–"}`).join(" · ") + (sys.chargen?.priorityMethod === "sumto10" ? " (sum-to-10)" : "")],
      // The lifestyle bought, or the street when none was (p.46; creation.mjs's rebuild stores it).
      ...(sys.lifestyle ? [["Lifestyle", sys.lifestyle === "streets" ? "Street" : plain(cap(sys.lifestyle), 40)]] : []),
      ...(d.bodyIndex?.raw ? [["Body Index", `${d.bodyIndex.value} / ${d.bodyIndex.max}`]] : []),
      ["Karma Pool", String(d.karmaPool)], ...(d.totalKarma > 0 ? [["Good Karma", String(d.goodKarma)], ["Total Karma", String(d.totalKarma)]] : []),
      ["Resources left", body.creation?.finished ? "" : nuyen(Math.max(0, check.budgets.resources.remaining))]
    ].filter(([, v]) => v !== ""),
    attributes: [
      ...Object.keys(ATTR_NAMES).map(a => [ATTR_NAMES[a], d.attributes[a] !== d.natural[a] ? `${d.natural[a]} (${d.attributes[a]})` : String(d.attributes[a])]),
      ["Essence", num(d.essence)],
      ...(magic.type !== "none" ? [["Magic", String(d.magic)]] : []),
      ["Reaction", String(d.reaction)],
      ["Initiative", `${d.reaction} + ${d.initiativeDice}D6`]
    ],
    // The big attribute row and the stat strip of the Fohawk style (the same values as `attributes`/`pools`).
    attrRow: Object.keys(ATTR_NAMES).map(a => ({ abbr: ATTR_NAMES[a].slice(0, 3).toUpperCase(), value: String(d.attributes[a]), natural: d.attributes[a] !== d.natural[a] ? String(d.natural[a]) : "" })),
    stats: [["Reaction", String(d.reaction)], ["Initiative", `${d.reaction} + ${d.initiativeDice}D6`], ["Combat pool", String(d.pools.combat)],
      ...[["Magic pool", d.pools.magic], ["Astral pool", d.pools.astral], ["Hacking pool", d.pools.hacking], ["Control pool", d.pools.control]].filter(([, v]) => v > 0).map(([k, v]) => [k, k === "Control pool" ? control : String(v)]),
      // Rigger 2's Task Pool (a world setting) and Enhanced Articulation's skill die (PLAN-M5k).
      ...(d.pools.taskRigger2 > 0 ? [["Task pool (Rigger 2 rules)", String(d.pools.taskRigger2)]] : []),
      ...(d.activeSkillDice > 0 ? [["Active skill dice", `+${d.activeSkillDice}`]] : []),
      ["Karma pool", String(d.karmaPool)], ...(d.totalKarma > 0 ? [["Good Karma", String(d.goodKarma)], ["Total Karma", String(d.totalKarma)]] : []), ["Essence", num(d.essence)], ...(magic.type !== "none" ? [["Magic", String(d.magic)]] : []), ["Armor", `${d.armor.ballistic} / ${d.armor.impact}`]],
    // The Fohawk header's boxes: the priority letters, or a point-based character's Building Points by part (the total
    // when the split isn't known: an imported character). `top`: the box in the accent colour — A, or the biggest part.
    priorities: sys.chargen?.priorityMethod === "points" ? bpBoxes(bp, sys.chargen.buildingPoints ?? 100)
      : Object.keys(CATEGORY_NAMES).map(c => [{ race: "RACE", magic: "MAGIC", attributes: "ATTR", skills: "SKILLS", resources: "RES" }[c], pr[c] || "–", pr[c] === "A"]),
    subtitle: [raceName, magicLine].join(" · "),
    pools: [["Combat", d.pools.combat], ["Magic", d.pools.magic], ["Astral", d.pools.astral], ["Hacking", d.pools.hacking], ["Control", d.pools.control]]
      .filter(([k, v]) => v > 0 || k === "Combat").map(([k, v]) => [k, k === "Control" ? control : String(v)])
      .concat(d.pools.taskRigger2 > 0 ? [["Task (Rigger 2 rules)", String(d.pools.taskRigger2)]] : [], d.activeSkillDice > 0 ? [["Active skill dice", `+${d.activeSkillDice}`]] : []),   // M5k r1 #2
    armor: `${d.armor.ballistic} / ${d.armor.impact}`,
    monitors: { physical: d.monitors.physical, stun: d.monitors.stun, overflow: d.monitors.overflow,
      // The wounds carried (PLAN-M4c): boxes filled, from Foundry's stored monitor (none before finishing).
      filled: { physical: cm?.physical?.value ?? 0, stun: cm?.stun?.value ?? 0, overflow: cm?.overflow ?? 0 } },
    attacks: d.weapons.map(w => [plain(w.name), plain(w.damageCode, 20), cap(String(w.skill).replace(/_/g, " "))]),
    skills: of("skill").map(i => {
      const s = i.system, sub = [s.concentration?.name && `${s.concentration.name} ${s.concentration.rating}`, s.specialization?.name && `${s.specialization.name} ${s.specialization.rating}`].filter(Boolean);
      return [plain(i.name), String(s.rating), plain(sub.join(" · ")), s.category === "active" ? "active" : s.category];
    }),
    cyberware: of("cyberware").map(i => [plain(i.name) + (i.system.modules?.length ? ` (${i.system.modules.map(m => plain(m.name)).join(", ")})` : "") + (i.system.installed === false ? " (spare, not installed)" : ""),
      i.system.rating ? `R${i.system.rating}` : "", `Ess ${num(essenceOf(i, items, sys.race))}`, cite(i.system)]),
    gear: withSofts([...of("weapon"), ...of("armor"), ...of("gear"), ...of("ammo")]).map(i => i.soft ? [i.name, i.value, "", cite(i.items[0].system)] : [plain(i.name),
      i.type === "ammo" ? `${i.system.quantity} rds` : i.system.quantity > 1 ? `×${i.system.quantity}` : i.system.rating ? `R${i.system.rating}` : "",
      i.type === "armor" ? `${i.system.ballistic}/${i.system.impact}` : "", cite(i.system)]),
    spells: of("spell").map(i => [plain(i.name), `F${i.system.force}`, plain(`${cap(i.system.category ?? "")} · ${i.system.drainCode ?? ""}`, 80), cite(i.system)]),
    // Edges and Flaws (Companion p.22–35): name (and its attribute), value, the detail (unescaped from Foundry's notes).
    // Bioware (Shadowtech; PLAN-M5e): rating, grade, Body Cost.
    bioware: of("bioware").map(i => [plain(i.name), i.system.rating ? `R${i.system.rating}` : "", `${i.system.grade || "standard"} · BC ${num(bodyCostOf(i, items))}`, cite(i.system)]),
    qualities: of("quality").map(i => [plain(i.name) + (i.system.attribute ? ` (${ATTR_NAMES[i.system.attribute] ?? i.system.attribute}${i.system.attributeBonus ? ` +${i.system.attributeBonus}` : ""})` : ""),
      (i.system.pointValue > 0 ? "+" : "") + String(i.system.pointValue ?? 0),
      plain(String(i.system.notes ?? "").replace(/<[^>]*>/g, " ").replace(/[<>]/g, ""), 80), cite(i.system)]),
    // The third column: a specific focus's spell, a category focus's category (p.137).
    foci: of("focus").map(i => [plain(i.name), `F${i.system.force}`, bondedTo(i.system, items, 80), cite(i.system)]),
    // The third column carries the power's choice: Improved Ability's skill, the senses named (p.125).
    // Vehicles bought at creation (S9): the core stats from the kept source (Handling, Speed, Body, Armor, Signature, Pilot).
    // Garage vehicles (docs/PLAN-garage.md 8): a bought one is its snapshot above; a live linked one comes in `_linked`
    // (read by the route, never stored). Mounted weapons follow the name.
    // The EFFECTIVE stats (base + installed mods, as Foundry's VehicleData shows them; PLAN-workshop 4.2).
    vehicles: [...Object.keys(body.creation?.vehicles ?? {}).sort().map(k => body.creation.vehicles[k].source),
      ...Object.keys(body.vehicles ?? {}).sort().map(k => ({ ...body.vehicles[k].source, name: `${body.vehicles[k].source.name} (bought in play)` })),
      ...(body._linked ?? []).map(l => l.source)].map(v => [
      plain([v.name, (v.items ?? []).filter(i => i.flags?.sr2e?.mount).map(i => `${i.name} (${i.flags.sr2e.mount})`).join(", ")].filter(Boolean).join(" — "), 200),
      ...vehicleStatCells(v), cite(v.system)]),
    powers: of("adept_power").map(i => [plain(i.name), `L${i.system.level}`, plain(i.system.improvedSkill || (/^Senses: /.test(i.system.notes ?? "") ? i.system.notes.slice(8) : ""), 80), cite(i.system)]),
    // The history after creation (Karma and money, docs/PLAN-M4b Draft 3): the GM reads it from the sheet.
    history: (body.ledger ?? []).map(e => [e.at ? new Date(e.at).toISOString().slice(0, 10) : "", plain(e.summary, 160), plain([e.by, e.note].filter(Boolean).join(" · "), 120), e.undoneBy ? "undone" : ""]),
    notes: plain(body.notes),
    // Item ids parallel to the rows above (the table card filters by them).
    // attacks: the same list and order as the attack rows (cyber weapons too).
    rowIds: { attacks: d.weapons.map(w => w.id), skills: of("skill").map(i => i._id), cyberware: of("cyberware").map(i => i._id),
      spells: of("spell").map(i => i._id), powers: of("adept_power").map(i => i._id), bioware: of("bioware").map(i => i._id) },
    // The Record Sheet style's extra columns and boxes (docs/PLAN-record-sheet.md): id-keyed, never parallel lists.
    detail: { weapons: weaponDetails(d, items), spells: Object.fromEntries(of("spell").map(i => [i._id, spellDetail(i.system)])) },
    bio: { race: sys.race === "shapeshifter" ? `Shapeshifter (${cap(sys.shapeshifter?.species ?? "")})` : raceName },
    contacts: of("contact").map(i => ({ id: i._id, text: contactLine(i) })),
    vehicleStats: [...Object.keys(body.creation?.vehicles ?? {}).sort().map(k => body.creation.vehicles[k].source),
      ...Object.keys(body.vehicles ?? {}).sort().map(k => ({ ...body.vehicles[k].source, name: `${body.vehicles[k].source.name} (bought in play)` })),
      ...(body._linked ?? []).map(l => l.source)].map(vehicleStatsOf),   // same names and order as `vehicles`, uncapped
    record: recordPartition(d, items, sys),
    // The "Spells and powers" pages (1.12.0): each with its stats line and description. The text is the catalog's (the
    // route's `_texts`, by item id), else the item's own (an imported Foundry character's items still carry it).
    reference: [...of("spell").map(i => { const s = i.system;
      return { kind: "spell", name: `${oneLine(i.name, 200)} · Force ${s.force}`, cite: cite(s), text: refText(body, i),
        line: [spellWord(s.type), `Range ${SPELL_RANGE[s.range] ?? spellWord(s.range)}`, spellWord(s.duration), s.target ? `Target ${plain(s.target, 40)}` : "", s.drainCode ? `Drain ${plain(s.drainCode, 20)}` : ""].filter(Boolean).join(" · ").replace(/\s+/g, " ").slice(0, 300) }; }),
      ...of("adept_power").map(i => ({ kind: "power", name: `${oneLine(i.name, 200)}${i.system.level ? ` · Level ${i.system.level}` : ""}`, cite: cite(i.system), text: refText(body, i),
        line: oneLine(i.system.improvedSkill ? `Skill: ${i.system.improvedSkill}` : /^Senses: /.test(i.system.notes ?? "") ? i.system.notes : "", 200) })),
      // Cyberware and bioware (docs/PLAN-sheet-ware-reference.md §2): only those with a description; the tables list the rest.
      ...of("cyberware").map(i => wareRef(body, i, "cyberware", [i.system.rating ? `Rating ${i.system.rating}` : "", `Essence ${num(essenceOf(i, items, sys.race))}`,
        i.system.grade && i.system.grade !== "standard" ? cap(String(i.system.grade)) : ""])),
      ...of("bioware").map(i => wareRef(body, i, "bioware", [i.system.rating ? `Rating ${i.system.rating}` : "", cap(String(i.system.grade || "standard")), `Body Cost ${num(bodyCostOf(i, items))}`]))]
      .filter(e => e.text || (e.kind !== "cyberware" && e.kind !== "bioware"))
  };
  m.legend = legendOf(m);
  return m;
}
const BP_PARTS = [["race", "RACE"], ["magic", "MAGIC"], ["attributes", "ATTR"], ["skills", "SKILLS"], ["resources", "RES"], ["forcePoints", "FORCE"], ["qualities", "EDGES"]];
/** The header's Building Points boxes: the five parts always, Force Points traded and Edges/Flaws only when used. */
function bpBoxes(bp, allotment) {
  if (!bp.parts) return [["BP", String(bp.spent ?? allotment), true]];
  const shown = BP_PARTS.filter(([k], i) => i < 5 || bp.parts[k]), n = (k) => bp.parts[k] ?? 0;
  const top = shown.reduce((best, [k]) => (n(k) > n(best) ? k : best), shown[0][0]);   // the first of equal biggest parts
  return shown.map(([k, label]) => [label, String(n(k)).replace("-", "−"), k === top && n(k) > 0]);
}
/** One implant's description entry: the heading bounded like every reference heading (r1 #8). */
function wareRef(body, i, kind, line) {
  const spare = i.system.installed === false ? " (spare, not installed)" : "";   // kept whole when the modules are cut (code r1 #3)
  const name = oneLine(plain(i.name) + (i.system.modules?.length ? ` (${i.system.modules.map(x => plain(x.name)).join(", ")})` : ""), 200 - spare.length) + spare;
  // Only Cybertechnology's table-only tail, and only when it IS the item's citation (it repeats the cite line); any
  // other parenthesis stays (plan r1 #6, code r1 #2).
  const c = i.system.citation, text = refText(body, i);
  return { kind, name, cite: cite(i.system), line: line.filter(Boolean).join(" · "),
    text: c?.book === "ct" ? text.replace(new RegExp(`\\s*\\(Cybertechnology, table p\\.${Number(c.page)}\\.\\)$`), "") : text };
}
/** The section title the description pages carry: unchanged "Spells and powers" unless implants are there too. */
export function referenceTitle(ref) {
  const has = (k) => ref.some(e => (e.kind ?? "magic") === k);
  if (!has("cyberware") && !has("bioware")) return "Spells and powers";
  const parts = [ref.some(e => e.kind === "spell") && "spells", ref.some(e => e.kind === "power") && "adept powers", has("cyberware") && "cyberware", has("bioware") && "bioware"].filter(Boolean);
  const t = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
  return t[0].toUpperCase() + t.slice(1);
}

const LEGEND_TITLES = Object.fromEntries(Object.entries(BOOKS).map(([k, b]) => [bookCode(k), b.title]));
const KNOWN_CODE = new RegExp(`\\b(${Object.keys(LEGEND_TITLES).join("|")}) p\\.\\s?\\d`, "g");
/**
 * The footer's book legend (docs/PLAN-sheet-ware-reference.md §1): every code a cite on the sheet prints, plus known
 * codes the description text keeps ("SSC p.86"); known books in BOOKS order, then at most 3 unknown codes and a count.
 */
export function legendOf(m) {
  const cites = [m.cyberware, m.gear, m.spells, m.bioware, m.qualities, m.foci, m.vehicles, m.powers].flatMap(rows => (rows ?? []).map(r => r.at(-1)))
    .concat((m.reference ?? []).map(e => e.cite));
  const codes = new Set(cites.map(c => /^([A-Z0-9]{1,8}\??) p\./.exec(c ?? "")?.[1]).filter(Boolean));
  for (const e of m.reference ?? []) for (const x of `${e.line} ${e.text}`.matchAll(KNOWN_CODE)) codes.add(x[1]);
  const known = Object.keys(LEGEND_TITLES).filter(c => codes.has(c)).map(c => `${c} ${LEGEND_TITLES[c]}`);
  const unknown = [...codes].filter(c => !LEGEND_TITLES[c]);
  return [...known, ...unknown.slice(0, 3).map(c => `${c} (book not in this app's list)`),
    ...(unknown.length > 3 ? [`+${unknown.length - 3} other codes not in this app's list`] : [])];
}
/** A spell's or power's description, as plain text (HTML from Foundry is flattened). A power's "Senses: …" note is its
 *  choice, never its description. */
function refText(body, i) {
  const own = i.system.description || (/^Senses: /.test(i.system.notes ?? "") ? "" : i.system.notes);
  return plain(htmlText(body._texts?.[i._id] || (typeof own === "string" ? own : "")), 4000).replace(/[ﬁﬂ≤≥]/g, (c) => GLYPH_SWAP[c]);
}
/** A heading or stats line: one paragraph, bounded, so it stays a few lines in a column (1.12.0 r2). */
const oneLine = (t, max) => plain(String(t ?? "").replace(/\s+/g, " "), max);
/** Book text the sheet's fonts can't draw (ligatures from PDF extraction, ≤ ≥), spelled with what they can. */
const GLYPH_SWAP = { "ﬁ": "fi", "ﬂ": "fl", "≤": "<=", "≥": ">=" };

const SPELL_WORDS = { physical: "Physical", mana: "Mana", touch: "Touch", los: "LOS", limited: "Limited", self: "Self", area: "Area", instant: "Instant", sustained: "Sustained", permanent: "Permanent" };
const spellWord = (k) => (SPELL_WORDS[k] ? label(`SR2E.Spells.${SPELL_WORDS[k]}`) : plain(k));
/** Type and duration abbreviated (the book's spell entries spell them out; the record sheet's TYPE and DURATION columns
 *  are too narrow for "Physical" or "Permanent" on A4). */
/** Range as the book's spell entries print it ("Range: LOS", p.150ff.): "Line of Sight" would take two lines a spell. */
const SPELL_RANGE = { los: "LOS", touch: "Touch", limited: "Limited", self: "Self", area: "Area" };
const SPELL_CODE = { physical: "Phys", mana: "Mana", instant: "Inst", sustained: "Sust", permanent: "Perm" };
function spellDetail(s) {
  return { type: SPELL_CODE[s.type] ?? spellWord(s.type), range: SPELL_RANGE[s.range] ?? spellWord(s.range), target: plain(s.target), duration: SPELL_CODE[s.duration] ?? spellWord(s.duration), drain: plain(s.drainCode, 20), force: `F${s.force}` };
}

/** The Weapons box's columns, by attack id in d.weapons order (r1 #12): a weapon item, a cyber weapon (a reference: its
 *  owning row is in Cyberware, r4 #2) or the innate Unarmed Strike. Nothing invented: a field the item lacks is blank. */
/** One weapon's printed fields (the Record Sheet's row, the strip's line; PLAN-strip-sheet 1): from its stored `system`;
 *  `w` carries the derived damage code, Concealability and Reach when there are any (a character), else the stored ones. */
export function weaponFields(s, w = s, { smartlink = false, cyber = false } = {}) {
  const n = (v) => (Number(v) > 0 ? String(v) : "");
  const modes = Object.entries(s.firingModes ?? {}).filter(([, on]) => on).map(([k]) => k.toUpperCase()).join("/");
  const r = s.ranges ?? {}, ammo = s.ammo?.max > 0 ? `${s.ammo.current ?? 0}/${s.ammo.max}${s.ammo.type ? ` ${plain(s.ammo.type, 20)}` : ""}` : "";
  const mods = [s.recoilComp > 0 ? `RC ${s.recoilComp}` : "", smartlink && s.smartgunCompatible ? "Smartgun" : ""].filter(Boolean).join(", ");
  return { ref: cyber, type: cyber ? "Cyber" : cap(plain(s.weaponType ?? "")), conceal: w.concealability == null ? "" : String(w.concealability),
    // A melee weapon's Reach 0 is a value (code r1 #5); a gun has none.
    reach: s.weaponType === "melee" || w.reach > 0 ? String(w.reach ?? 0) : "", mode: modes, short: n(r.short), medium: n(r.medium), long: n(r.long), extreme: n(r.extreme), ammo, damage: plain(w.damageCode ?? "", 20), mods };
}
/** The strip's one-line weapon: "Ares Predator (Firearm): 9M, SA, ranges 5/20/40/60, ammo 15/15 pistol, Conceal 5". */
export function weaponLine(name, f) {
  const ranges = [f.short, f.medium, f.long, f.extreme].some(Boolean) ? `ranges ${[f.short, f.medium, f.long, f.extreme].map(v => v || "–").join("/")}` : "";
  return `${plain(name)}${f.type ? ` (${f.type})` : ""}: ${[f.damage, f.mode, ranges, f.ammo ? `ammo ${f.ammo}` : "", f.mods, f.reach ? `Reach ${f.reach}` : "", f.conceal ? `Conceal ${f.conceal}` : ""].filter(Boolean).join(", ")}`;
}
function weaponDetails(d, items) {
  const all = [...items, UNARMED_STRIKE];
  const smartlink = items.some(i => i.type === "cyberware" && /smartlink/i.test(i.name) && i.system.installed !== false && !secondhandDead(i));
  return Object.fromEntries(d.weapons.map(w => {
    const i = all.find(x => x._id === w.id);
    return [w.id, weaponFields(i?.system ?? {}, w, { smartlink, cyber: i?.type === "cyberware" })];
  }));
}

const CONTACT_KIND = { buddy: "Buddy", friend: "Friend for Life" };
/** A contact line, worded per kind (r1 #11): an enemy's number is animosity, not loyalty. */
function contactLine(i) {
  const s = i.system, name = plain(i.name), arch = plain(s.archetype, 80);
  switch (s.contactType) {
    case "enemy": return `${name} — enemy${arch ? `, ${arch}` : ""} · Animosity ${s.loyalty ?? 1}`;
    case "gang": return `${name} — gang${s.members > 0 ? `, ${s.members} members` : ""} · Loyalty ${s.loyalty ?? 1}`;
    case "follower": return `${name} — followers${(s.archetypes ?? []).filter(Boolean).length ? `: ${s.archetypes.filter(Boolean).map(a => plain(a, 40)).join(", ")}` : ""}`;
    default: return `${name}${arch ? ` — ${arch}` : ""}${CONTACT_KIND[s.contactType] ? ` · ${CONTACT_KIND[s.contactType]}` : ""} · Loyalty ${s.loyalty ?? 1}`;
  }
}

/** The deck the Cyberdeck box shows, as Foundry's _snapshotActiveDeck picks it (r1 #8): the active gear deck, else an
 *  active working cranial deck, else the actor's authored values. A snapshot of stored data: drug suppression of
 *  implants is play state the chargen doesn't hold (r2 #4). */
export function deckOf(actor) {
  const items = actor.items ?? [];
  const item = items.find(i => i.type === "gear" && i.system.category === "cyberdeck" && i.system.deck?.active)
    ?? items.find(i => i.type === "cyberware" && i.system.cranialDeck && i.system.deck?.active && i.system.installed !== false && !secondhandDead(i));
  const src = item?.system.deck ?? actor.system?.cyberdeck;
  if (!item && !(Number(src?.mpcp) > 0)) return null;
  return { id: item?._id ?? null, name: item ? plain(item.name) : "", mpcp: src.mpcp ?? 0, hardening: src.hardening ?? 0, memory: src.activeMemory ?? 0,
    storage: src.storageMemory ?? 0, load: src.loadSpeed ?? 0, io: src.ioSpeed ?? 0, response: src.response ?? 0 };
}

/** A program's size in Mp by Foundry's own deriveProgram (r2 #5); VR2.0 and Utility Options are Foundry world settings,
 *  so every combination that differs from the core size is shown, labelled (r4 #3). */
export function programSizeText(i) {
  const at = (vr2, optionsOn) => deriveProgram(i.name, i.system, { vr2, optionsOn }).size;
  const core = at(false, false);
  const other = [["VR2.0", at(true, false)], ["Utility Options", at(false, true)], ["both", at(true, true)]].filter(([, v]) => v !== core);
  return `${core}${other.length ? ` (${other.map(([k, v]) => `${k}: ${v}`).join("; ")})` : ""}`;
}
const PERSONA = ["bod", "evasion", "masking", "sensor"];

/** Every item is exactly one ROW on the Record Sheet (r2 #3, r3 #2, r4 #2): this decides which. The Cyberdeck box is a
 *  stat block; its persona slots and a gear deck's TYPE line are rows of their own items. */
function recordPartition(d, items, sys) {
  const deck = deckOf({ items, system: sys });
  const attackIds = new Set(d.weapons.map(w => w.id));
  // Persona slots: per attribute, the two highest-rated loaded programs whose name starts with it (Foundry's match).
  // No deck, no persona: the programs go to Game Notes and the box stays blank (r1 #3).
  const slots = Object.fromEntries(PERSONA.map(a => [a, !deck ? [] : items.filter(i => i.type === "program" && i.system.loaded && i.name.toLowerCase().startsWith(a))
    .sort((x, y) => (y.system.rating ?? 0) - (x.system.rating ?? 0)).slice(0, 2)]));
  const slotIds = new Set(Object.values(slots).flat().map(i => i._id));
  const armorGear = withSofts([...items.filter(i => i.type === "armor"), ...items.filter(i => i.type === "gear" && i._id !== deck?.id)]).map(i => i.soft
    ? { id: i.items[0]._id, ids: i.items.map(x => x._id), cells: [i.name, i.value] } : ({ id: i._id,
    cells: [plain(i.name), i.type === "armor" ? `${i.system.ballistic}/${i.system.impact}` : i.system.quantity > 1 ? `×${i.system.quantity}` : i.system.rating ? `R${i.system.rating}` : ""] }));
  const OWN = new Set(["skill", "spell", "cyberware", "bioware", "contact", "armor", "gear"]);
  const kind = { ammo: 0, program: 1, lifestyle: 2, weapon: 3, focus: 4, adept_power: 5, quality: 6 };
  const extra = items.filter(i => !OWN.has(i.type) && !(attackIds.has(i._id) && i.type === "weapon") && !slotIds.has(i._id))
    .sort((a, b) => (kind[a.type] ?? 9) - (kind[b.type] ?? 9));
  const gameNotes = extra.map(i => ({ id: i._id, cells: [plain(i.name), plain(gameNote(i, items), 120)] }));
  return { armorGear, gameNotes, deck, slots: Object.fromEntries(PERSONA.map(a => [a, slots[a].map(i => ({ id: i._id, name: plain(i.name), rating: i.system.rating ?? 0, core: deriveProgram(i.name, i.system, {}).size, full: programSizeText(i) }))])) };
}
/** Skillsoft chips of one name and rating become one row that names each chip's skill ("ActiveSoft: Pistols,
 * Stealth", "R3"); an item made before 1.17.0 holds several copies and keeps its count ("Pistols ×3"). The row stands
 * where its first chip was; every other item passes through. */
export function withSofts(list) {
  const groups = new Map(), out = [];
  for (const i of list) {
    if (i.type !== "gear" || i.system?.category !== "skillsoft") { out.push(i); continue; }
    const key = `${i.name}\u0000${i.system.rating ?? 0}\u0000${i._stats?.compendiumSource ?? ""}\u0000${i.system.citation?.book ?? ""}`;   // one book a row: one citation
    if (!groups.has(key)) { const g = { soft: true, items: [] }; groups.set(key, g); out.push(g); }
    groups.get(key).items.push(i);
  }
  for (const g of groups.values()) {
    const s = g.items[0].system, names = g.items.map(i => (i.system.grantedSkill || "—") + (i.system.quantity > 1 ? ` ×${i.system.quantity}` : ""));
    Object.assign(g, { name: plain(`${g.items[0].name}: ${names.join(", ")}`), value: s.rating ? `R${s.rating}` : "" });
  }
  return out;
}
function gameNote(i, items) {
  const s = i.system ?? {};
  switch (i.type) {
    case "ammo": return `${s.quantity ?? 0} rds`;
    case "program": return `R${s.rating ?? 0} · ${programSizeText(i)} Mp`;
    case "weapon": return `${plain(s.damageCode, 20)} (not usable now)`;
    case "focus": { const b = bondedTo(s, items, 60); return `F${s.force ?? 0}${b ? ` · ${b}` : ""}`; }
    case "adept_power": return `L${s.level ?? 0}${s.improvedSkill ? ` · ${plain(s.improvedSkill, 40)}` : /^Senses: /.test(s.notes ?? "") ? ` · ${plain(s.notes.slice(8), 60)}` : ""}`;
    case "quality": return `${s.pointValue > 0 ? "+" : ""}${s.pointValue ?? 0}`;
    default: return s.rating ? `R${s.rating}` : s.quantity > 1 ? `×${s.quantity}` : cap(String(i.type).replace(/_/g, " "));
  }
}

/** A vehicle's effective ratings, the one function Foundry's data model also uses (vehicleEffective). */
export function effectiveOf(v) {
  const sys = v.system ?? {};
  // A Workshop design stores BASE stats; any other vehicle's stored values are what it has.
  return sys.design?.version === 2 ? { ...sys, ...vehicleEffective(sys, v.items ?? []).effective } : sys;
}
/** The Record Sheet's Vehicle box: separate values; firmpoints and hardpoints have no source field, so none (r1 #10). */
function vehicleStatsOf(v) {
  const e = effectiveOf(v), f = (x) => (x == null ? "" : String(x));
  return { name: plain(v.name), handling: f(e.handling), speed: f(e.speed), body: f(e.body), armor: f(e.armor), signature: f(e.signature), pilot: f(e.pilot),
    notes: plain((v.items ?? []).filter(i => i.flags?.sr2e?.mount).map(i => `${i.name} (${i.flags.sr2e.mount})`).join(", ")) };
}
/** A vehicle's stat cells for the table styles. */
function vehicleStatCells(v) {
  const e = effectiveOf(v);
  const f = (x) => (x ?? "–");
  return [`Hand ${f(e.handling)} · Speed ${f(e.speed)}`, `Body ${f(e.body)} · Armor ${f(e.armor)} · Sig ${f(e.signature)} · Pilot ${f(e.pilot)}`];
}
