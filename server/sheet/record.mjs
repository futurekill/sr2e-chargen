/**
 * The Record Sheet style (docs/PLAN-record-sheet.md): the core book's Character Record Sheet (SR2 p.285–286) — the same
 * boxes in the same places, filled with the character, blank ruled lines left for pencil. Fixed boxes take WHOLE rows
 * only; a row that doesn't fit (and every row after it) continues on the pages after page 2, so nothing is cut off.
 * `drawRecord(ctx)` draws page 1 and page 2 (or the card's compact page) with the renderer's own helpers and returns
 * what is left for the continuation flow.
 */
import { readFileSync } from "node:fs";

/** The logo: the Foundry system's assets/sr2e-logo.png (WebP despite its name), converted once to a real PNG. */
const LOGO = readFileSync(new URL("./assets/sr2e-logo.png", import.meta.url));
const LP = 15, BAND = 16, HEADS = 14;   // ruled-line pitch; the title band; the column-head row
/** Every box in points from the top-left margin corner (docs/PLAN-record-sheet.md "Coordinates"; the bottom 14 pt of
 *  the content area is the page footer's, so the boxes end 14 pt higher than the plan's first table). */
export const RECORD_GRID = {
  letter: {
    logo: [0, 0, 215, 70], title: [0, 74, 215, 34], name: [225, 0, 240, 34], race: [471, 0, 69, 34],
    sex: [225, 38, 60, 32], age: [291, 38, 60, 32], description: [357, 38, 183, 32], notes: [225, 74, 315, 34],
    attributes: [0, 114, 175, 106], monitor: [181, 114, 269, 106], karma: [456, 114, 84, 106],
    skills: [0, 226, 155, 368], pools: [161, 226, 110, 100], armor: [161, 332, 110, 100], spells: [277, 226, 263, 214],
    cyber: [161, 444, 379, 150], weapons: [0, 598, 540, 108],
    sketch: [0, 0, 215, 440], charNotes: [225, 0, 315, 272], contacts: [225, 280, 315, 160],
    gameNotes: [0, 448, 215, 258], vehicle: [225, 448, 152, 258], deck: [385, 448, 155, 258]
  },
  a4: {
    logo: [0, 0, 208, 70], title: [0, 74, 208, 34], name: [218, 0, 232, 34], race: [456, 0, 67, 34],
    sex: [218, 38, 58, 32], age: [282, 38, 58, 32], description: [346, 38, 177, 32], notes: [218, 74, 305, 34],
    attributes: [0, 119, 169, 106], monitor: [175, 119, 262, 106], karma: [443, 119, 80, 106],
    skills: [0, 231, 150, 398], pools: [156, 231, 107, 100], armor: [156, 337, 107, 100], spells: [268, 231, 255, 229],
    cyber: [156, 464, 367, 150], weapons: [0, 633, 523, 122],
    sketch: [0, 0, 208, 490], charNotes: [218, 0, 305, 297], contacts: [218, 305, 305, 185],
    gameNotes: [0, 498, 208, 257], vehicle: [218, 498, 147, 257], deck: [373, 498, 150, 257]
  }
};
export const PAGE1 = ["logo", "title", "name", "race", "sex", "age", "description", "notes", "attributes", "monitor", "karma", "skills", "pools", "armor", "spells", "cyber", "weapons"];
export const PAGE2 = ["sketch", "charNotes", "contacts", "gameNotes", "vehicle", "deck"];
/** Lines a ruled box holds: below its band and (when it has them) its column heads. */
export const linesOf = (h, heads = true) => Math.floor((h - BAND - (heads ? HEADS : 2)) / LP);

const COLS = {
  skills: [0.78, 0.22], armor: [0.66, 0.34], spells: [0.32, 0.09, 0.15, 0.16, 0.13, 0.15], cyber: [0.33, 0.17, 0.33, 0.17],
  weapons: [0.17, 0.07, 0.1, 0.06, 0.08, 0.06, 0.07, 0.06, 0.07, 0.09, 0.07, 0.1], gameNotes: [0.6, 0.4], contacts: [1]
};
const WEAPON_HEADS = ["NAME", "TYPE", "CONCEALABILITY", "REACH", "MODE", "SHORT", "MEDIUM", "LONG", "EXTREME", "AMMO", "DAMAGE", "MODIFIERS"];
const SHORT_HEADS = { CONCEALABILITY: "CONCEAL.", DURATION: "DUR.", MODIFIERS: "MODS", EXTREME: "EXTR." };
const SPELL_HEADS = ["NAME", "TYPE", "RANGE", "TARGET", "DURATION", "DRAIN"];
const W_KEYS = ["type", "conceal", "reach", "mode", "short", "medium", "long", "extreme", "ammo", "damage", "mods"];

/** The book's drawing helpers, shared by the Record Sheet and the NPC strips (docs/PLAN-strip-sheet.md 3). `where` ends
 *  the refusal message: "<what> doesn't fit <where>." */
export function recordKit(ctx, where, { heading = "H2" } = {}) {
  const { doc, wrap, width, draw, leaf, art, shapes, rule, pageNo, SheetError, C } = ctx;
  const frame = (r, kind = "frame") => {
    shapes.push({ kind, page: pageNo(), x: r.x, y: r.y, w: r.w, h: r.h });
    art(() => doc.save().lineWidth(1.2).rect(r.x + 0.6, r.y + 0.6, r.w - 1.2, r.h - 1.2).stroke(C.INK).restore());
  };
  /** The largest size from `size` down to `floor` at which `text` fits w × h (wrapping); null when nothing fits. */
  const fit = (text, w, h, { size = 9, floor = C.FLOOR, weight = 400, lines = Infinity } = {}) => {
    for (let s = size; s >= floor - 1e-9; s -= 0.5) {
      const ln = wrap(text, s, w, weight);
      if (ln.length <= lines && ln.length * s * C.LINE <= h + 0.01) return { s, ln };
    }
    return null;
  };
  /** A fit that must succeed: a layout limit says so (print in Classic), never a crash. */
  const must = (f, what) => { if (!f) throw new SheetError(`${what} doesn't fit ${where}.`); return f; };
  ctx.must = must; ctx.fitText = fit;
  const put = ({ s, ln }, x, y, w, opts = {}) => ln.forEach((t, i) => draw(t, x, y + i * s * C.LINE, s, opts.weight ?? 400, opts.box ?? { x, y, w, h: ln.length * s * C.LINE }, opts.kind ?? "text", null, opts.color ?? "#000"));
  ctx.put = put;
  /** Centred one-line text (a band title or a label): shrinks toward the label floor; null when even that won't fit. */
  const centred = (text, r, { size = 9, weight = 700, color = "#000", kind = "text" } = {}) => {
    const f = fit(text, r.w - 4, r.h, { size, floor: C.LABEL_FLOOR, weight, lines: 1 });
    if (!f) throw new SheetError(`"${text}" doesn't fit ${where}.`);
    const tw = width(f.ln[0], f.s, weight);
    draw(f.ln[0], r.x + (r.w - tw) / 2, r.y + (r.h - f.s * C.LINE) / 2 + 0.5, f.s, weight, r, kind, null, color);
  };
  /** A box as the book draws it: a black band with its white title (the section's H2), then the frame. */
  const box = (title, r) => {
    shapes.push({ kind: "band", page: pageNo(), x: r.x, y: r.y, w: r.w, h: BAND });
    art(() => doc.save().rect(r.x, r.y, r.w, BAND).fill(C.INK).restore());
    leaf(heading, {}, () => centred(title, { x: r.x, y: r.y, w: r.w, h: BAND }, { color: "#fff", kind: "title" }));
    frame(r);
  };
  const hline = (x, y, w, h = 0.4, color = "#777") => { rule(x, y, w, h); art(() => doc.save().lineWidth(h).moveTo(x, y).lineTo(x + w, y).stroke(color).restore()); };
  ctx.fail = (what) => { throw new SheetError(`${what} doesn't fit ${where}.`); };
  return { fit, must, put, centred, box, frame, hline };
}

export function drawRecord(ctx) {
  const { doc, model, paper, L, T, wrap, width, draw, leaf, group, art, shapes, portrait, newPage, pageNo, SheetError, C } = ctx;
  const G = RECORD_GRID[paper];
  // Every run drawn for a box carries the box's key (`sect`), so the tests check it lies inside its OWN box (r1 #6).
  let cur = null, from = 0;
  const closeBox = () => { for (const run of ctx.runs.slice(from)) run.sect ??= cur; from = ctx.runs.length; };
  const R = (k) => { closeBox(); cur = k; const [x, y, w, h] = G[k]; return { x: L + x, y: T + y, w, h }; };
  const flow = [];
  const kit = recordKit(ctx, "the Record Sheet: print it in the Classic style"), { fit, must, put, centred, box, frame, hline } = kit;

  /**
   * A ruled table in a fixed box (r1 #1, r2 #2): its lines are drawn whether filled or not; rows are placed WHOLE, in
   * order — a row needing more lines than are left goes, with every row after it, to `rest`. Never draws below the box.
   * `rows`: [{ cells: [...strings] }]; `heads`: the book's column labels (TH Column) or null.
   */
  const ruled = (rows, cols, r, heads) => {
    const x = r.x + 4, w = r.w - 8, colW = cols.map(c => w * c);
    let y = r.y + BAND + 2;
    const table = doc.struct("Table");
    ctx.top().add(table); ctx.stack.push(table);
    const rest = [];
    try {
      if (heads) {
        group("TR", {}, () => { let cx = x; heads.forEach((t, i) => {
          let f = fit(t, colW[i] - 3, 11, { size: C.LABEL, floor: C.LABEL_FLOOR, weight: 700, lines: 1 });
          let alt = null;
          // A head too wide for its column on this paper/font prints shortened; the tag keeps the whole word.
          if (!f && SHORT_HEADS[t]) { alt = t[0] + t.slice(1).toLowerCase(); t = SHORT_HEADS[t]; f = fit(t, colW[i] - 3, 11, { size: C.LABEL, floor: C.LABEL_FLOOR, weight: 700, lines: 1 }); }
          if (!f) throw new SheetError(`The Record Sheet's "${t}" column is too narrow on ${paper} paper.`);   // a layout bug, caught by the tests
          leaf("TH", alt ? { scope: "Column", alt } : { scope: "Column" }, () => put(f, cx, y, colW[i] - 3, { weight: 700, color: C.MUTED, kind: "colhead" }));
          cx += colW[i];
        }); });
        y = r.y + BAND + HEADS;
      }
      const n = linesOf(r.h, !!heads);
      let used = 0;
      for (let i = 0; i < rows.length; i++) {
        // Each cell: one line at 9 → 8 pt if it can, else wrapped at 8 pt; the row takes ceil(height / LP) lines.
        const fits = rows[i].cells.map((t, c) => (t ? fit(t, colW[c] - 3, 9 * C.LINE, { size: 9, lines: 1 }) ?? { s: C.FLOOR, ln: wrap(t, C.FLOOR, colW[c] - 3, 400) } : null));
        const k = Math.max(1, Math.ceil((Math.max(0, ...fits.map(f => (f ? f.ln.length * f.s * C.LINE : 0))) + 2) / LP));
        if (used + k > n) { rest.push(...rows.slice(i)); break; }
        const top = y + used * LP;
        group("TR", {}, () => { let cx = x; fits.forEach((f, c) => {
          leaf(c === 0 ? "TH" : "TD", c === 0 ? { scope: "Row" } : {}, () => { if (f) put(f, cx, top + 1, colW[c] - 3, { box: { x: cx, y: top, w: colW[c] - 3, h: k * LP } }); });
          cx += colW[c];
        }); });
        used += k;
        hline(x, top + k * LP - 1.5, w);
      }
      for (let l = used; l < n; l++) hline(x, y + l * LP + LP - 1.5, w);   // the blank lines, for pencil
    } finally { ctx.stack.pop(); table.end(); }
    return rest;
  };
  /** A section that a ruled box holds: band, table; what didn't fit continues under its title. */
  const section = (title, rows, cols, k, heads, contTitle = title, contCols = cols) => group("Sect", {}, () => {
    const r = R(k);
    box(title, r);
    const rest = ruled(rows, cols, r, heads);
    if (rest.length) flow.push([`${contTitle} (continued)`, rest.map(row => row.cells), contCols, heads?.map(h => h[0] + h.slice(1).toLowerCase()) ?? null]);
  });

  // ── Header ──────────────────────────────────────────────────────────────────────────────────────────────────
  /** A header field: the value above a black label tab, as the book. */
  const field = (labelText, k, value, { h1 = false } = {}) => {
    const r = R(k), tabW = width(labelText, C.LABEL_FLOOR, 700) + 8, tab = { x: r.x, y: r.y + r.h - 10, w: tabW, h: 10 };
    const drawTab = () => { shapes.push({ kind: "band", page: pageNo(), ...tab }); art(() => doc.save().rect(tab.x, tab.y, tab.w, tab.h).fill(C.INK).restore()); };
    const f = value ? fit(value, r.w - 8, r.h - 14, { size: h1 ? 12 : 10, floor: C.FLOOR, weight: h1 ? 700 : 400 }) : null;
    if (value && !f) return false;
    if (h1) {   // the name is the H1 and the first thing read; its label tab is decoration (r2 #6)
      leaf("H1", {}, () => put(f, r.x + 4, r.y + 3, r.w - 8, { weight: 700, kind: "head" }));
      frame(r); drawTab();
      art(() => centred(labelText, tab, { size: C.LABEL_FLOOR, color: "#fff", kind: "label" }), "Layout");
    } else {
      frame(r); drawTab();
      leaf("P", {}, () => { centred(labelText, tab, { size: C.LABEL_FLOOR, color: "#fff", kind: "label" }); if (f) put(f, r.x + 4, r.y + 3, r.w - 8); });
    }
    return true;
  };
  if (!field("NAME", "name", model.title, { h1: true })) throw new SheetError("This character's name is too long for the Record Sheet style: print it in the Classic style.");
  // The logo is decoration (an artifact); the visible title a P.
  const lg = R("logo");
  art(() => doc.image(LOGO, lg.x, lg.y, { fit: [lg.w, lg.h], align: "left", valign: "center" }));
  shapes.push({ kind: "logo", page: pageNo(), ...lg });
  const tr = R("title");
  leaf("P", {}, () => put(must(fit("CHARACTER RECORD SHEET", tr.w, tr.h - 4, { size: 20, floor: 11, weight: 700 }), "The title"), tr.x, tr.y + 4, tr.w, { weight: 700 }));
  if (!field("RACE", "race", model.bio.race)) throw new SheetError("This character's metatype is too long for the Record Sheet style: print it in the Classic style.");
  field("SEX", "sex", ""); field("AGE", "age", ""); field("DESCRIPTION", "description", "");
  // NOTES: the draft line and the header's other entries, whole entries while they fit; the rest continues (r1 #4).
  const notes = [...(model.draft ? [["Draft", "character creation not finished"]] : []), ...model.header.filter(([k]) => !["Metatype", "Karma Pool", "Good Karma", "Total Karma"].includes(k))];
  const nr = R("notes");
  let shown = notes.length;
  while (shown > 0 && !fit(notes.slice(0, shown).map(([k, v]) => `${k}: ${v}`).join("; "), nr.w - 8, nr.h - 14, { size: 8.5 })) shown--;
  field("NOTES", "notes", notes.slice(0, shown).map(([k, v]) => `${k}: ${v}`).join("; "));
  if (shown < notes.length) flow.push(["Notes (header, continued)", notes.slice(shown).map(([k, v]) => [`${k}: ${v}`]), [1], null]);

  // ── Attributes | Condition Monitor | Karma ──────────────────────────────────────────────────────────────────
  attributesBox(ctx, kit, R("attributes"), (n) => model.attributes.find(([k]) => k === n)?.[1] ?? "");
  monitorBox(ctx, kit, R("monitor"), model.monitors);
  group("Sect", {}, () => {
    const r = R("karma"), stat = (k) => model.stats.find(([n]) => n === k)?.[1] ?? "";
    box("KARMA", r);
    const total = stat("Total Karma");
    for (const [lab, val, y] of [["KARMA POOL", stat("Karma pool"), r.y + BAND + 2], ["GOOD KARMA", stat("Good Karma"), r.y + BAND + 40]]) {
      const vb = { x: r.x + 10, y: y + 11, w: r.w - 20, h: 24 };
      leaf("P", {}, () => {
        centred(lab, { x: r.x + 2, y, w: r.w - 4, h: 10 }, { size: 8, kind: "label" });
        if (val) { const f = must(fit(val, vb.w - 6, 20, { size: 12, floor: C.LABEL_FLOOR, weight: 700, lines: 1 }), lab); draw(f.ln[0], vb.x + (vb.w - width(f.ln[0], f.s, 700)) / 2, vb.y + (vb.h - f.s * C.LINE) / 2 + 0.5, f.s, 700, vb); }
      });
      frame(vb, "valuebox");
    }
    if (total) leaf("P", {}, () => centred(`Total Karma ${total}`, { x: r.x + 2, y: r.y + BAND + 77, w: r.w - 4, h: 10 }, { size: 7.5, weight: 400 }));
  });
  if (model.card) { closeBox(); return cardRest(ctx, flow, model, T + G.skills[1]); }

  // ── Skills, Dice Pools, Armor/Gear, Spells, Cyberware, Weapons ──────────────────────────────────────────────
  const ids = model.rowIds;
  const skillRows = model.skills.map((s, i) => ({ s, i })).sort((a, b) => (a.s[3] === "active" ? 0 : 1) - (b.s[3] === "active" ? 0 : 1) || a.i - b.i)
    .map(({ s }) => ({ cells: [s[2] ? `${s[0]} (${s[2]})` : s[0], s[1]] }));
  section("SKILLS", skillRows, COLS.skills, "skills", ["NAME", "RATING"]);
  group("Sect", {}, () => {
    const r = R("pools");
    box("DICE POOLS", r);
    const rows = model.pools.map(([k, v]) => [k === "Combat" ? "COMBAT POOL" : /pool|dice|\(/i.test(k) ? k : `${k} pool`, v]);
    const lw = r.w * 0.62, rest = [];
    let placed = 0;
    group("Table", {}, () => { for (let i = 0; i < rows.length; i++) {
      const y = r.y + BAND + 3 + i * 20, vb = { x: r.x + lw + 4, y, w: r.w - lw - 8, h: 17 };
      const lf = i < 4 && fit(rows[i][0], lw - 2, 18, { size: 7.5, floor: C.LABEL_FLOOR, weight: 700 }), vf = i < 4 && fit(rows[i][1], vb.w - 4, 15, { size: 10, floor: C.LABEL_FLOOR, weight: 700, lines: 1 });
      if (!lf || !vf) { rest.push(...rows.slice(i)); break; }   // whole rows, in order
      group("TR", {}, () => {
        leaf("TH", { scope: "Row" }, () => put(lf, r.x + 4, y + (17 - lf.ln.length * lf.s * C.LINE) / 2, lw - 2, { weight: 700 }));
        leaf("TD", {}, () => draw(vf.ln[0], vb.x + (vb.w - width(vf.ln[0], vf.s, 700)) / 2, vb.y + (vb.h - vf.s * C.LINE) / 2 + 0.5, vf.s, 700, vb));
      });
      frame(vb, "valuebox");
      placed++;
    } });
    for (let j = placed; j < 4; j++) { const y = r.y + BAND + 3 + j * 20; frame({ x: r.x + lw + 4, y, w: r.w - lw - 8, h: 17 }, "valuebox"); hline(r.x + 4, y + 16, lw - 6); }   // "____ POOL", for pencil
    if (rest.length) flow.push(["Dice pools (continued)", rest, [0.6, 0.4], null]);
  });
  // Armor/Gear: what doesn't fit goes to page 2's Game Notes/Gear, not to a continuation (r2 #3).
  const armorRest = (() => { const r = R("armor"); let rest; group("Sect", {}, () => { box("ARMOR/GEAR", r); rest = ruled(model.record.armorGear, COLS.armor, r, ["TYPE", "RATING"]); }); return rest; })();
  const d = model.detail;
  const spellRows = model.spells.map((row, i) => { const s = d.spells[ids.spells[i]] ?? {}; return { cells: [`${row[0]} (${s.force ?? row[1]})`, s.type, s.range, s.target, s.duration, s.drain].map(x => x ?? "") }; });
  section("SPELLS", spellRows, COLS.spells, "spells", SPELL_HEADS);
  // Cyberware and bioware: two TYPE/RATING slots a line (the book's 4 × 4, r4 #1).
  const ware = [...model.cyberware.map(c => [c[0], [c[1], c[2]].filter(Boolean).join(" · ")]), ...(model.bioware ?? []).map(b => [b[0], [b[1], b[2]].filter(Boolean).join(" · ")])];
  const pairs = [];
  for (let i = 0; i < ware.length; i += 2) pairs.push({ cells: [...ware[i], ...(ware[i + 1] ?? ["", ""])], items: ware.slice(i, i + 2) });
  group("Sect", {}, () => {
    const r = R("cyber");
    box("CYBERWARE", r);
    const rest = ruled(pairs, COLS.cyber, r, ["TYPE", "RATING", "TYPE", "RATING"]);
    // The continuation lists items, not pairs.
    if (rest.length) flow.push(["Cyberware and bioware (continued)", rest.flatMap(p => p.items), [0.7, 0.3], ["Type", "Rating"]]);
  });
  const weaponRows = model.attacks.map((a, i) => { const w = d.weapons[ids.attacks[i]] ?? {}; return { cells: [w.ref ? `${a[0]} (cyberware)` : a[0], ...W_KEYS.map(k => (k === "damage" ? w.damage || a[1] : w[k] ?? ""))] }; });
  section("WEAPONS", weaponRows, COLS.weapons, "weapons", WEAPON_HEADS);

  // ── Page 2 ──────────────────────────────────────────────────────────────────────────────────────────────────
  newPage();
  group("Sect", {}, () => {
    const r = R("sketch");
    box("CHARACTER SKETCH", r);
    if (model.portrait) { const side = Math.min(r.w - 12, r.h - BAND - 12); portrait(r.x + (r.w - side) / 2, r.y + BAND + 6, side); }
  });
  // Character Notes: the notes on the ruled lines, paragraph by paragraph; what's left continues as Notes (r1 #4).
  let notesRest = "";
  group("Sect", {}, () => {
    const r = R("charNotes"), x = r.x + 4, w = r.w - 8, n = linesOf(r.h, false);
    box("CHARACTER NOTES", r);
    const paras = String(model.notes ?? "").split("\n");
    let line = 0, p = 0;
    const placed = [];
    for (; p < paras.length; p++) {
      const ln = wrap(paras[p], 9, w, 400);
      if (line + ln.length > n) {
        const take = n - line;
        if (take > 0 && paras[p]) {   // split this paragraph exactly where the printed lines end (r1 #1)
          const first = ln.slice(0, take);
          placed.push(...first.map(t => [t, line++]));
          paras[p] = restAfter(paras[p], first);
        }
        break;
      }
      placed.push(...ln.map(t => [t, line++]));
    }
    // One "cell" across pages: the fit test checks the notes are placed exactly, here and on the continuation pages.
    if (model.notes) ctx.cells.notes = model.notes;
    if (placed.some(([t]) => t)) leaf("P", {}, () => placed.forEach(([t, l]) => { if (t) draw(t, x, r.y + BAND + 2 + l * LP + 1, 9, 400, { x, y: r.y + BAND + 2, w, h: n * LP }, "text", "notes"); }));
    for (let l = 0; l < n; l++) hline(x, r.y + BAND + 2 + l * LP + LP - 1.5, w);
    notesRest = paras.slice(p).join("\n").replace(/^[ \n]+|[ \n]+$/g, "");   // ASCII only: a no-break space is text
  });
  section("CONTACTS AND INFORMATION", (model.contacts ?? []).map(c => ({ cells: [c.text] })), COLS.contacts, "contacts", null, "Contacts");
  const gameRows = [...armorRest, ...model.record.gameNotes, ...(model.history ?? []).map(h => ({ cells: [[h[0], h[1]].filter(Boolean).join(" "), [h[2], h[3]].filter(Boolean).join(" · ")] }))];
  section("GAME NOTES/GEAR", gameRows, COLS.gameNotes, "gameNotes", null, "Game notes and gear");
  vehicleBox(ctx, R("vehicle"), model.vehicleStats?.[0] ?? null, box, frame, fit, put, centred, hline, flow);
  if ((model.vehicleStats ?? []).length > 1) flow.push(["Vehicles (continued)", model.vehicles.slice(1).map((row, i) => { const v = model.vehicleStats[i + 1]; return [[v.name, v.notes].filter(Boolean).join(" — "), ...row.slice(1)]; }), [0.3, 0.25, 0.3, 0.15], ["Vehicle", "Handling · Speed", "Body · Armor · Sig · Pilot", "Source"]]);
  deckBox(ctx, R("deck"), model.record.deck, model.record.slots, box, frame, fit, centred, hline);
  const sized = Object.values(model.record.slots ?? {}).flat().filter(p => p.full !== String(p.core));
  if (sized.length) flow.push(["Persona program sizes by Foundry setting", sized.map(p => [p.name, `${p.full} Mp`]), [0.5, 0.5], ["Program", "Size"]]);
  closeBox();
  return { flow, fy: null, notesRest };
}

/** The card's compact page (r1 #5): the header and the attribute band as page 1, then the chosen sections stacked
 *  below as record bands; the card's own refusal decides what doesn't fit. */
function cardRest(ctx, flow, model, top) {
  const d = model.detail, ids = model.rowIds;
  const pools = model.pools.map(([k, v]) => [k, v]);
  const weapons = model.attacks.map((a, i) => { const w = d.weapons[ids.attacks[i]] ?? {}; return [w.ref ? `${a[0]} (cyberware)` : a[0], ...W_KEYS.map(k => (k === "damage" ? w.damage || a[1] : w[k] ?? ""))]; });
  const spells = model.spells.map((row, i) => { const s = d.spells[ids.spells[i]] ?? {}; return [`${row[0]} (${s.force ?? row[1]})`, s.type ?? "", s.range ?? "", s.target ?? "", s.duration ?? "", s.drain ?? ""]; });
  const title = (h) => h[0] + h.slice(1).toLowerCase();
  const list = [["Dice pools", pools, [0.6, 0.4], null], ["Weapons", weapons, COLS.weapons, WEAPON_HEADS.map(title)],
    ["Skills", model.skills.map(s => [s[2] ? `${s[0]} (${s[2]})` : s[0], s[1]]), [0.8, 0.2], ["Name", "Rating"]],
    ["Spells", spells, COLS.spells, SPELL_HEADS.map(title)], ["Cyberware", model.cyberware.map(c => [c[0], [c[1], c[2]].filter(Boolean).join(" · ")]), [0.7, 0.3], ["Type", "Rating"]],
    ["Adept powers", model.powers.map(p => [p[0], [p[1], p[2]].filter(Boolean).join(" · ")]), [0.7, 0.3], ["Power", "Level"]]];
  return { flow: [...flow, ...list.filter(([, rows]) => rows.length)], fy: top, notesRest: "" };
}

/** The condition monitor as the book draws it (p.285; p.112): Stun above Physical, ten boxes each, the wound levels at
 *  boxes 1, 3, 6 and 10 with their penalties, Stun past 10 carrying into Physical, then the overflow box. */
/** The ATTRIBUTES box: the eight rows, REACTION and INITIATIVE in framed boxes. `attr(name)` → the printed value. */
export function attributesBox(ctx, kit, r, attr, { compact = false } = {}) {
  const { draw, leaf, group, width, C } = ctx, { fit, must, centred, box, frame, hline } = kit;
  group("Sect", {}, () => {
    box("ATTRIBUTES", r);
    const names = ["Body", "Quickness", "Strength", "Charisma", "Intelligence", "Willpower", "Essence", "Magic"];
    // Compact (the strips, PLAN-strip-sheet 4): the label column as wide as "Intelligence", a 16 pt value line.
    const nameW = compact ? width("Intelligence", 8.5, 700) + 8 : r.w * 0.44, valW = compact ? 16 : r.w * 0.2;
    const rx = r.x + nameW + valW + 8, rw = r.x + r.w - 4 - rx;
    group("Table", {}, () => names.forEach((n, i) => {
      const y = r.y + BAND + 1 + i * 10.6, label = n === "Magic" ? "(Magic)" : n, v = attr(n);
      const lf = must(fit(label, nameW - 4, 10.6, { size: 8.5, floor: C.LABEL_FLOOR, weight: 700, lines: 1 }), label);
      const vf = v ? fit(v, valW, 10.6, { size: 8.5, floor: C.LABEL_FLOOR, lines: 1 }) : null;
      if (v && !vf) ctx.fail(`${n} ${v}`);
      group("TR", {}, () => {
        leaf("TH", { scope: "Row" }, () => draw(lf.ln[0], r.x + 4 + nameW - 4 - width(lf.ln[0], lf.s, 700), y, lf.s, 700, { x: r.x + 4, y, w: nameW - 4, h: 11 }));
        leaf("TD", {}, () => { if (vf) draw(vf.ln[0], r.x + nameW + 4, y, vf.s, 400, { x: r.x + nameW + 4, y, w: valW, h: 11 }); });
      });
      hline(r.x + nameW + 4, y + 10.4, valW);
    }));
    // REACTION and INITIATIVE: a label and a framed value each.
    for (const [lab, val, y] of [["REACTION", attr("Reaction"), r.y + BAND + 3], ["INITIATIVE", attr("Initiative"), r.y + BAND + 45]]) {
      const vb = { x: rx, y: y + 11, w: rw, h: 26 };
      leaf("P", {}, () => {
        centred(lab, { x: rx, y, w: rw, h: 10 }, { size: 7.5, kind: "label" });
        const f = fit(val, rw - 6, 22, { size: 11, floor: C.LABEL_FLOOR, weight: 700, lines: 1 });
        if (!f) ctx.fail(`${lab} ${val}`);
        draw(f.ln[0], vb.x + (vb.w - width(f.ln[0], f.s, 700)) / 2, vb.y + (vb.h - f.s * C.LINE) / 2 + 0.5, f.s, 700, vb);
      });
      frame(vb, "valuebox");
    }
  });
}

/** The CONDITION MONITOR box: Stun and Physical, ten boxes each, the penalties between, the overflow line. `strip`: the
 *  NPC strip's look (PLAN-strip-sheet 4) — smaller boxes, "… STUN" above the Stun track and "… WOUND" below Physical. */
export function monitorBox(ctx, kit, r, m, { strip = false, who = "This character" } = {}) {
  const { doc, draw, group, art, shapes, pageNo, SheetError, C } = ctx, { fit, centred, box } = kit;
  if (m.physical !== 10 || m.stun !== 10) throw new SheetError(strip
    ? `${who} has a ${m.physical !== 10 ? `${m.physical}-box Physical` : `${m.stun}-box Stun`} monitor; print it with its own sheet in the Classic style.`
    : "This character's condition monitor isn't ten boxes: print it in the Classic style.");
  group("Sect", {}, () => {
    box("CONDITION MONITOR", r);
    const B = strip ? 16 : 20, gap = 1, trackW = 10 * B + 9 * gap, bx = r.x + r.w - 4 - trackW, lx = r.x + 4, lw = bx - lx - 3;
    const y0 = r.y + BAND + 2, levels = { 0: "LIGHT", 2: "MODERATE", 5: "SERIOUS", 9: "DEADLY" };
    const LH = C.LABEL_FLOOR * C.LINE;   // one label line
    // The strip's labels sit flush in exact line boxes, kept inside the frame (centred's +0.5 pt would leave them).
    const flush = (l, mid, y, weight = 700, color = C.MUTED) => {
      const lw = ctx.width(l, C.LABEL_FLOOR, weight), bw = Math.max(lw, 32), bx0 = Math.min(mid - bw / 2, r.x + r.w - 4 - bw);
      draw(l, bx0 + (bw - lw) / 2, y, C.LABEL_FLOOR, weight, { x: bx0, y, w: bw, h: LH }, "label", null, color);
    };
    const pen = { 0: ["+1 TN", "−1 Init."], 2: ["+2 TN", "−2 Init."], 5: ["+3 TN", "−3 Init."], 9: ["Unc.", ""] };
    const cx = (i) => bx + i * (B + gap) + B / 2;
    // The wound levels: once above (the Record Sheet), or "LIGHT / STUN" above and "LIGHT / WOUND" below (the strip).
    const levelLabels = (y, word) => art(() => Object.entries(levels).forEach(([i, t]) => {
      if (!word) return centred(t, { x: cx(+i) - 20, y, w: 40, h: 9 }, { size: C.LABEL_FLOOR, color: C.MUTED, kind: "label" });
      flush(t, cx(+i), y); flush(word, cx(+i), y + LH);
    }));
    levelLabels(y0, strip ? "STUN" : null);
    const track = (name, y, hurt, alt) => {
      const fig = doc.struct("Figure", { alt });
      ctx.top().add(fig);
      fig.add(() => {
        const f = ctx.must(fit(name, lw, B, { size: 8, floor: C.LABEL_FLOOR, weight: 700, lines: 1 }), name);
        draw(f.ln[0], lx, y + (B - f.s * C.LINE) / 2 + 0.5, f.s, 700, { x: lx, y, w: lw, h: B });
        for (let i = 0; i < 10; i++) {
          const x = bx + i * (B + gap);
          shapes.push({ kind: "box", page: pageNo(), x, y, w: B, h: B });
          doc.save().lineWidth(levels[i] ? 1.6 : 0.8).rect(x, y, B, B).stroke("#000").restore();
          if (i < hurt) doc.save().lineWidth(1.2).moveTo(x + 2, y + 2).lineTo(x + B - 2, y + B - 2).moveTo(x + B - 2, y + 2).lineTo(x + 2, y + B - 2).stroke("#000").restore();
        }
      });
      fig.end();
    };
    const sy = y0 + (strip ? 2 * LH + 0.4 : 10), py = sy + B + 17;
    track("STUN", sy, m.filled.stun, `Stun condition monitor, 10 boxes: Light at 1 (+1 TN, −1 Initiative), Moderate at 3 (+2 TN, −2 Initiative), Serious at 6 (+3 TN, −3 Initiative), Deadly at 10 (unconscious); Stun past 10 carries into Physical. ${m.filled.stun} of 10 marked.`);
    // The penalties between the tracks (they are the same for both), and the carry-over line from Stun 10 down.
    art(() => {
      if (strip) Object.entries(pen).forEach(([i, [a, b]]) => { flush(a, cx(+i), sy + B + 0.2, 400, "#000"); if (b) flush(b, cx(+i), sy + B + 0.2 + LH, 400, "#000"); });
      else Object.entries(pen).forEach(([i, [a, b]]) => { centred(a, { x: cx(+i) - 16, y: sy + B + 1, w: 32, h: 8 }, { size: C.LABEL_FLOOR, weight: 400, kind: "label" }); if (b) centred(b, { x: cx(+i) - 16, y: sy + B + 8.5, w: 32, h: 8 }, { size: C.LABEL_FLOOR, weight: 400, kind: "label" }); });
      doc.save().lineWidth(1).moveTo(bx + trackW + 2, sy + B / 2).lineTo(bx + trackW + 3, sy + B / 2).lineTo(bx + trackW + 3, py + B / 2).lineTo(bx + trackW + 2, py + B / 2).stroke("#000").restore();
    });
    track("PHYSICAL", py, m.filled.physical, `Physical condition monitor, 10 boxes: Light at 1 (+1 TN, −1 Initiative), Moderate at 3 (+2 TN, −2 Initiative), Serious at 6 (+3 TN, −3 Initiative), Deadly at 10 (unconscious, maybe dead); past 10, Physical Damage Overflow up to ${m.overflow} boxes (Body). ${m.filled.physical} of 10 marked.`);
    if (strip) levelLabels(py + B + 0.5, "WOUND");
    // Overflow: the label and a box with the boxes carried (if any).
    const oy = py + B + (strip ? 2 * LH + 0.9 : 3), ob = { x: r.x + r.w - 4 - 30, y: oy, w: 30, h: 12 };
    const text = `PHYSICAL DAMAGE OVERFLOW (up to ${m.overflow})`;
    ctx.leaf("P", {}, () => {
      const f = fit(text, ob.x - lx - 4, 12, { size: 7.5, floor: C.LABEL_FLOOR, weight: 700, lines: 1 });
      if (!f) throw new SheetError("The overflow line doesn't fit the Record Sheet: print it in the Classic style.");
      draw(f.ln[0], lx, oy + 1, f.s, 700, { x: lx, y: oy, w: ob.x - lx - 4, h: 12 });
      if (m.filled.overflow) draw(String(m.filled.overflow), ob.x + 4, oy + 1, 8, 700, ob);
    });
    shapes.push({ kind: "valuebox", page: pageNo(), ...ob });
    art(() => doc.save().lineWidth(1).rect(ob.x, ob.y, ob.w, ob.h).stroke("#000").restore());
  });
}

/** A ten-box column monitor (vehicle, deck), labelled at boxes 1, 3, 6, 10 from the bottom; blank, for pencil. */
function columnMonitor(ctx, r, top, labels, alt) {
  const { doc, shapes, pageNo, C } = ctx;
  const B = 20, x = r.x + r.w - 4 - B;   // the labels take the 42 pt left of the boxes
  // A Figure whose alt text says what the drawing does (r1 #4): read, not skipped as decoration.
  const fig = doc.struct("Figure", { alt });
  ctx.top().add(fig);
  fig.add(() => {
    for (let i = 0; i < 10; i++) {
      const y = top + i * (B + 1);
      shapes.push({ kind: "box", page: pageNo(), x, y, w: B, h: B });
      doc.save().lineWidth(0.8).rect(x, y, B, B).stroke("#000").restore();
    }
    // Each label right of nothing, left of its box: one or two lines ("DECK / CRASH"), centred on the box.
    for (const [i, t] of labels) {
      const f = ctx.must(ctx.fitText(t, 38, 18, { size: C.LABEL_FLOOR, floor: C.LABEL_FLOOR, weight: 700 }), t), by = top + i * (B + 1);
      f.ln.forEach((ln, j) => ctx.draw(ln, x - 40 + (38 - ctx.width(ln, f.s, 700)) / 2, by + (B - f.ln.length * f.s * C.LINE) / 2 + j * f.s * C.LINE, f.s, 700, { x: x - 40, y: by, w: 38, h: B }, "label", null, C.MUTED));
    }
  });
  fig.end();
  return x - 43;   // the stat column ends here
}

function statRows(ctx, rows, x, y, w, fit, hline) {
  const { group, leaf, draw, width, SheetError, C } = ctx;
  const lw = w * 0.6;
  group("Table", {}, () => rows.forEach(([k, v], i) => {
    const ry = y + i * 13;
    const lf = fit(k, lw, 12, { size: 7.5, floor: C.LABEL_FLOOR, weight: 700, lines: 1 });
    const vf = v ? fit(v, w - lw - 2, 12, { size: 9, floor: C.LABEL_FLOOR, lines: 1 }) : null;
    if (!lf || (v && !vf)) throw new SheetError(`${k} doesn't fit the Record Sheet: print it in the Classic style.`);
    group("TR", {}, () => {
      leaf("TH", { scope: "Row" }, () => draw(lf.ln[0], x + lw - width(lf.ln[0], lf.s, 700), ry, lf.s, 700, { x, y: ry, w: lw, h: 12 }));
      leaf("TD", {}, () => { if (vf) draw(vf.ln[0], x + lw + 3, ry, vf.s, 400, { x: x + lw + 3, y: ry, w: w - lw - 3, h: 12 }); });
    });
    hline(x + lw + 3, ry + 11.6, w - lw - 3);
  }));
}

function vehicleBox(ctx, r, v, box, frame, fit, put, centred, hline, flow) {
  const { group, leaf, draw, C } = ctx;
  group("Sect", {}, () => {
    box("VEHICLE", r);
    const top = r.y + BAND + 4, x = r.x + 4;
    const end = columnMonitor(ctx, r, top, [[0, "DESTROYED"], [4, "SERIOUS"], [7, "MODERATE"], [9, "LIGHT"]],
      "Vehicle condition monitor, 10 boxes, blank for pencil: Light damage at 1, Moderate at 3, Serious at 6, Destroyed at 10.");
    const w = end - x;
    // TYPE: the vehicle's name, up to three lines; longer continues (the whole vehicle) with the other vehicles.
    const tf = v ? fit(v.name, w, 3 * 9 * C.LINE, { size: 9, floor: C.FLOOR }) : null;
    leaf("P", {}, () => { draw("TYPE", x, top, 7.5, 700, { x, y: top, w, h: 10 }); if (tf) put(tf, x, top + 10, w); });
    hline(x, top + 10 + 3 * 9 * C.LINE + 1, w);
    const sy = top + 14 + 3 * 9 * C.LINE;
    statRows(ctx, [["HANDLING", v?.handling], ["SPEED", v?.speed], ["BODY", v?.body], ["ARMOR", v?.armor], ["SIGNATURE", v?.signature], ["PILOT", v?.pilot], ["FIRMPOINTS", ""], ["HARDPOINTS", ""]], x, sy, w, fit, hline);
    // NOTES: the mounted weapons, as many whole lines as fit; the rest continues.
    const ny = sy + 8 * 13 + 4, nh = r.y + r.h - 4 - ny;
    leaf("P", {}, () => {
      draw("NOTES", x, ny, 7.5, 700, { x, y: ny, w, h: 10 });
      if (v?.notes) {
        const ln = ctx.wrap(v.notes, 8, w, 400), fitN = Math.max(0, Math.floor((nh - 11) / (8 * C.LINE)));
        ln.slice(0, fitN).forEach((t, i) => draw(t, x, ny + 11 + i * 8 * C.LINE, 8, 400, { x, y: ny + 11, w, h: nh - 11 }));
        if (ln.length > fitN) flow.push(["Vehicle notes (continued)", [[restAfter(v.notes, ln.slice(0, fitN))]], [1], null]);
      }
    });
    if (v && !tf) flow.push(["Vehicle (continued)", [[v.name]], [1], null]);
  });
}

/** The source text after the printed lines, from the exact character offset (a word broken across lines has no space). */
export function restAfter(text, lines) {
  let pos = 0;
  for (const t of lines) { while (pos < text.length && !text.startsWith(t, pos)) pos++; pos += t.length; }   // skip only the breaks wrap dropped
  return text.slice(pos).replace(/^[ \n]+/, "");   // only the break wrap drops; a no-break space is text
}

function deckBox(ctx, r, deck, slots, box, frame, fit, centred, hline) {
  const { group, leaf, draw, width, C } = ctx, put = ctx.put;
  group("Sect", {}, () => {
    box("CYBERDECK", r);
    const top = r.y + BAND + 4, x = r.x + 4;
    const end = columnMonitor(ctx, r, top, [[0, "DECK CRASH"], [4, "SERIOUS"], [7, "MODERATE"], [9, "LIGHT"]],
      "Cyberdeck condition monitor, 10 boxes, blank for pencil: Light damage at 1, Moderate at 3, Serious at 6, deck crash at 10.");
    const w = end - x;
    const tf = deck?.name ? fit(deck.name, w, 2 * 9 * C.LINE, { size: 9, floor: C.FLOOR }) : null;
    leaf("P", {}, () => { draw("TYPE", x, top, 7.5, 700, { x, y: top, w, h: 10 }); if (tf) tf.ln.forEach((t, i) => draw(t, x, top + 10 + i * tf.s * C.LINE, tf.s, 400, { x, y: top + 10, w, h: 2 * 9 * C.LINE })); });
    if (deck?.name && !tf) throw new ctx.SheetError("This deck's name is too long for the Record Sheet: print it in the Classic style.");
    const sy = top + 14 + 2 * 9 * C.LINE, s = (v) => (deck ? String(v) : "");
    statRows(ctx, [["PERSONA", s(deck?.mpcp)], ["HARDENING", s(deck?.hardening)], ["MEMORY", s(deck?.memory)], ["STORAGE", s(deck?.storage)], ["LOAD", s(deck?.load)], ["I/O", s(deck?.io)], ["RESPONSE", s(deck?.response)]], x, sy, w, fit, hline);
    // The persona programs: two RATING/SIZE slots per attribute, as the book (the loaded programs, r1 #9).
    const py = sy + 7 * 13 + 4, lw = w * 0.47, sw = (w - lw) / 2;
    group("Table", {}, () => {
      // The book's one RATING/SIZE label over both slots; the row-label column has none (as the book).
      group("TR", {}, () => {
        leaf("TH", { scope: "Column", alt: "Program" }, () => {});
        leaf("TH", { scope: "Column" }, () => { const f = ctx.must(fit("RATING/ SIZE", 2 * sw - 2, 16, { size: C.LABEL_FLOOR, floor: C.LABEL_FLOOR, weight: 700, lines: 2 }), "RATING/SIZE"); put(f, x + lw, py + 16 - f.ln.length * f.s * C.LINE, 2 * sw - 2, { weight: 700, color: C.MUTED, kind: "colhead", box: { x: x + lw, y: py, w: 2 * sw - 2, h: 16 } }); });
        leaf("TH", { scope: "Column", alt: "Rating/size, second copy" }, () => {});
      });
      [["BOD", "bod"], ["EVASION", "evasion"], ["MASKING", "masking"], ["SENSORS", "sensor"]].forEach(([lab, k], i) => {
        const ry = py + 17 + i * 12, list = slots?.[k] ?? [];
        group("TR", {}, () => {
          leaf("TH", { scope: "Row" }, () => { const f = ctx.must(fit(lab, lw - 3, 11, { size: C.LABEL_FLOOR, floor: C.LABEL_FLOOR, weight: 700, lines: 1 }), lab); draw(lab, x + lw - 3 - width(lab, f.s, 700), ry, f.s, 700, { x, y: ry, w: lw - 3, h: 11 }); });
          // The slot holds rating/core size; a size that differs under a Foundry setting is listed after page 2.
          for (const j of [0, 1]) leaf("TD", {}, () => { const p = list[j]; if (p) { const t = `${p.rating}/${p.core}`, f = fit(t, sw - 2, 11, { size: 8, floor: C.LABEL_FLOOR, lines: 1 }); if (!f) throw new ctx.SheetError(`A program's "${t}" doesn't fit the Record Sheet: print it in the Classic style.`); draw(f.ln[0], x + lw + j * sw, ry, f.s, 400, { x: x + lw + j * sw, y: ry, w: sw - 2, h: 11 }); } });
        });
        for (const j of [0, 1]) hline(x + lw + j * sw, ry + 10.6, sw - 4);
      });
    });
  });
}
