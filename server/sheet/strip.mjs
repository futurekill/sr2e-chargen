/**
 * The NPC strip sheet (docs/PLAN-strip-sheet.md): the core book's NPC strips (SR2 PDF p.312) — five to a page, each the
 * book's ATTRIBUTES, CONDITION MONITOR and WEAPONS / SPELLS / NOTES boxes, filled from a character or an NPC document.
 * The notes box takes whole lines; the rest continues after the strips, never cut.
 */
import { sheetModel, plain, weaponFields, weaponLine, withSofts } from "./model.mjs";
import { npcView, npcActor } from "../../shared/npc.mjs";
import { ATTR_NAMES } from "../../shared/creation.mjs";
import { recordKit, attributesBox, monitorBox, restAfter } from "./record.mjs";

const num = (v) => String(Math.round(Number(v) * 100) / 100);
const list = (label, items) => (items.length ? `${label}: ${items.join(", ")}` : "");
/** HTML (a book NPC's biography) to text (r3 #2): paragraphs and breaks to new lines, tags dropped, entities decoded. */
export function htmlText(html) {
  const ent = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };
  // Tags out until none is left (one pass can leave "<b" + "r>" joined); the text goes to a PDF, never HTML.
  let text = String(html ?? "").replace(/<\/p\s*>|<br\s*\/?>/gi, "\n"), was;
  do { was = text; text = text.replace(/<[^>]*>/g, ""); } while (text !== was);
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (m, e) => {
      const cp = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : /^#\d/.test(e) && e !== "#39" ? Number(e.slice(1)) : null;
      if (cp !== null) return cp <= 0x10ffff ? String.fromCodePoint(cp) : "";   // not a character: dropped (1.12.0 r1 #3)
      return ent[e.toLowerCase()] ?? m;
    }).split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}
const skillText = (i) => {
  const s = i.system, sub = [s.specialization?.name && `${s.specialization.name} ${s.specialization.rating}`, s.concentration?.name && `${s.concentration.name} ${s.concentration.rating}`].filter(Boolean);
  return `${plain(i.name)} ${s.rating}${sub.length ? ` (${plain(sub.join(", "))})` : ""}`;
};

/** One strip from a `{ kind, body }` document (PLAN-strip-sheet 1). */
export function stripModel({ kind, body }) {
  return kind === "npc" ? npcStrip(body) : characterStrip(body);
}

function characterStrip(body) {
  const m = sheetModel(body), at = (k) => m.attributes.find(([n]) => n === k)?.[1] ?? "";
  const pools = m.pools.map(([k, v]) => `${k} ${/pool|dice|\(/i.test(k) ? "" : "Pool "}${v}`.replace(/\s+/g, " "));
  const notes = [
    pools.join(" · "),
    `Armor ${m.armor}`,
    list("Skills", [...m.skills].sort((a, b) => (a[3] === "active" ? 0 : 1) - (b[3] === "active" ? 0 : 1)).map(([n, r, sub]) => `${n} ${r}${sub ? ` (${sub})` : ""}`)),
    ...m.attacks.map(([n], i) => weaponLine(n, m.detail.weapons[m.rowIds.attacks[i]] ?? {})),
    list("Spells", m.spells.map(([n, f]) => `${n} ${f}`)),
    list("Foci", m.foci.map(([n, f, b]) => `${n} ${f}${b ? ` (${b})` : ""}`)),
    list("Adept powers", m.powers.map(([n, l, c]) => `${n} ${l}${c ? ` (${c})` : ""}`)),
    list("Cyberware", m.cyberware.map(([n, r]) => `${n}${r ? ` ${r}` : ""}`)),
    list("Bioware", (m.bioware ?? []).map(([n, r]) => `${n}${r ? ` ${r}` : ""}`)),
    list("Edges and Flaws", (m.qualities ?? []).map(([n, v]) => `${n} ${v}`)),
    list("Gear", withSofts(body.actor.items.filter(i => ["armor", "gear", "ammo"].includes(i.type))).map(i => i.soft ? `${i.name} ${i.value}` : plain(i.name) + (i.type === "ammo" ? ` ${i.system.quantity} rds` : i.system.quantity > 1 ? ` ×${i.system.quantity}` : i.system.rating ? ` R${i.system.rating}` : ""))),
    list("Vehicles", (m.vehicleStats ?? []).map(v => v.name)),
    m.notes
  ].filter(Boolean);
  return { name: m.title + (m.draft ? " (in creation)" : ""), attributes: [...Object.values(ATTR_NAMES).map(n => [n, at(n)]), ["Essence", at("Essence")], ["Magic", at("Magic")], ["Reaction", at("Reaction")], ["Initiative", at("Initiative")]],
    monitors: m.monitors, notes };
}

function npcStrip(body) {
  const v = npcView(body), sys = npcActor(body).system, items = body.actor.items ?? [];
  const of = (t) => items.filter(i => i.type === t);
  const attrs = Object.entries(ATTR_NAMES).map(([a, n]) => [n, sys[a].base !== v.attributes[a] ? `${sys[a].base} (${v.attributes[a]})` : String(v.attributes[a])]);
  const pools = v.threat ? `Threat Rating ${v.threat} (p.187)`
    : [`Combat Pool ${v.combatPool}`, v.magicPool > 0 ? `Magic Pool ${v.magicPool}` : "", v.astralPool > 0 ? `Astral Combat Pool ${v.astralPool}` : ""].filter(Boolean).join(" · ");
  const skills = of("skill").map((i, n) => ({ i, n })).sort((a, b) => (a.i.system.category === "active" ? 0 : 1) - (b.i.system.category === "active" ? 0 : 1) || a.n - b.n).map(({ i }) => skillText(i));
  const pr = v.prRange ? `Professional Rating ${v.prRange[0]}–${v.prRange[1]} (not picked)` : sys.professionalRating ? `Professional Rating ${sys.professionalRating}` : "";
  const notes = [
    pools,
    `Armor ${v.armor.ballistic} / ${v.armor.impact}`,
    list("Skills", skills),
    ...of("weapon").map(i => weaponLine(i.name, weaponFields(i.system))),
    list("Spells", of("spell").map(i => `${plain(i.name)} F${i.system.force}`)),
    list("Foci", of("focus").map(i => `${plain(i.name)} F${i.system.force}`)),
    list("Adept powers", of("adept_power").map(i => `${plain(i.name)} L${i.system.level}`)),
    list("Cyberware", of("cyberware").map(i => `${plain(i.name)}${i.system.rating ? ` R${i.system.rating}` : ""}`)),
    list("Bioware", of("bioware").map(i => `${plain(i.name)}${i.system.rating ? ` R${i.system.rating}` : ""}`)),
    list("Gear", items.filter(i => ["armor", "gear", "ammo"].includes(i.type)).map(i => plain(i.name))),
    pr,
    plain(htmlText(body.actor.system?.biography)),
    plain(body.notes ?? "")
  ].filter(Boolean);
  const magic = v.awakened ? String(sys.magic?.value ?? 0) : "";
  return { name: plain(body.name), attributes: [...attrs, ["Essence", num(sys.essence.value)], ["Magic", magic], ["Reaction", String(v.reaction)], ["Initiative", `${v.reaction} + ${v.initiativeDice}D6`]],
    // An NPC starts unhurt; Physical overflow is NATURAL Body (p.112), as a character's (shared/derive.mjs) — code r1 #1.
    monitors: { physical: v.monitors.physical, stun: v.monitors.stun, overflow: Math.max(1, sys.body.base), filled: { physical: 0, stun: 0, overflow: 0 } }, notes };
}

const TITLE = 14, GAP = 6, NAME = 16, BAND = 16;
/** Draw the strips five to a page (PLAN-strip-sheet 4); returns the continuation flow `[[title, rows, cols, heads]]`. */
export function drawStrips(ctx, strips) {
  const { L, T, CW, BOTTOM, draw, leaf, group, art, wrap, newPage, C } = ctx;
  const kit = recordKit(ctx, "an NPC strip", { heading: "H3" }), { fit, box } = kit;
  const sh = (BOTTOM - T - TITLE - 4 * GAP) / 5, mw = ctx.paper === "a4" ? 262 : 269;
  const aw = Math.round((CW - mw - 12) / 2), nw = CW - mw - 12 - aw;
  const rest = [];
  strips.forEach((s, i) => {
    const slot = i % 5;
    if (slot === 0) {
      if (i > 0) newPage();
      const t = "NPC STRIPS";
      if (i === 0) leaf("H1", {}, () => draw(t, L, T, 11, 700, { x: L, y: T, w: CW, h: TITLE }, "head"));
      else art(() => draw(`${t} (continued)`, L, T, 11, 700, { x: L, y: T, w: CW, h: TITLE }, "head"));
    }
    const y = T + TITLE + slot * (sh + GAP);
    group("Sect", {}, () => {
      // The name: one line from 11 pt down to the floor, else two lines (r4 #1); never cut.
      const nf = fit(s.name, CW, NAME, { size: 11, floor: C.LABEL_FLOOR, weight: 700, lines: 2 });
      if (!nf) ctx.fail(`The name "${s.name}"`);
      leaf("H2", {}, () => nf.ln.forEach((t, k) => draw(t, L, y + k * nf.s * C.LINE, nf.s, 700, { x: L, y, w: CW, h: NAME }, "head")));
      const by = y + NAME, bh = sh - NAME;
      attributesBox(ctx, kit, { x: L, y: by, w: aw, h: bh }, (n) => s.attributes.find(([k]) => k === n)?.[1] ?? "", { compact: true });
      monitorBox(ctx, kit, { x: L + aw + 6, y: by, w: mw, h: bh }, s.monitors, { strip: true, who: s.name });
      // WEAPONS / SPELLS / NOTES: whole lines; the rest continues by name (exact character offset, as Character Notes).
      const r = { x: L + aw + mw + 12, y: by, w: nw, h: bh };
      group("Sect", {}, () => {
        box("WEAPONS / SPELLS / NOTES", r);
        const x = r.x + 4, w = r.w - 8, size = 7.5, lh = size * C.LINE, n = Math.floor((r.h - BAND - 4) / lh);
        let used = 0;
        const left = [];
        // Each note is one "cell" across the box and the continuation: the fit test checks it is placed exactly.
        s.notes.forEach((text, k) => {
          const id = `strip${i}.${k}`;
          ctx.cells[id] = text;
          if (left.length) { left.push({ t: text, id }); return; }
          const ln = wrap(text, size, w, 400), take = Math.min(ln.length, n - used);
          if (take > 0) leaf("P", {}, () => ln.slice(0, take).forEach((t, j) => draw(t, x, r.y + BAND + 2 + (used + j) * lh, size, 400, { x, y: r.y + BAND + 2, w, h: n * lh }, "text", id)));
          used += take;
          if (take < ln.length) left.push({ t: restAfter(text, ln.slice(0, take)), id });
        });
        if (left.length) rest.push(...left.map(t => [s.name, t]));
      });
    });
  });
  return rest.length ? [["Notes (continued)", rest, [0.25, 0.75], ["Name", "Notes"]]] : [];
}
