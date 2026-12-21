# Plan: book legend in the sheet footer + cyberware/bioware descriptions
_Round 3 — revised after Codex r3 (2026-12-20)_

## Goal
User request: "In the footer of each sheet can we get a legend for each of the book abbreviations? Also, might be
good to have a short description of each piece of cyberware/bodyware like we did for spells. Would cut down on
having to flip through books."

Two additions to the printed sheet (every style that prints these things), no stored-data change:
1. **Book legend:** every page's footer names the books the sheet's citations use
   ("SR2 Shadowrun, Second Edition · CT Cybertechnology"), the same legend on each page.
2. **Ware descriptions:** the existing "Spells and powers" description pages (1.12.0) also list every cyberware
   and bioware item with its catalog text, the same way spells get theirs.

Part 2 (separate, later): 101 of 213 Cybertechnology catalog entries carry only a table citation
("(Cybertechnology, table p.98.)"): items the book lists in its master table but describes in other books. Their
real text is content work in the sr2e-cybertechnology module (page renders, per item). Not in this plan; this
plan must print those entries sensibly until then.### 1. Book legend (model.mjs → render.mjs)
- **Which codes (model, before layout; r1 #3):** the footer's height must be known before layout (BOTTOM), so the
  codes come from the model, not from drawn runs. `cite()` is the only writer of codes; `sheetModel` returns
  `books: [key…]`: every distinct `citation.book` that a `cite()` call in the model turned into a non-empty cite
  (rows of cyberware, gear, spells, bioware, qualities, foci, vehicles, powers, and reference entries), in BOOKS
  order (core first). Two additions (r2): (a) the reference entries' text and stats lines are also scanned for a
  known code followed by a page (`/\b(SR2|SSC|CT|…) p\.\s?\d/`, the alternation built from BOOKS via bookCode),
  so a description that keeps "SSC p.86" adds SSC; (b) an unknown key that cite() prints (an imported Foundry
  item's citation) is listed after the known ones as `XYZ (book not in this app's list)`, so no printed code is
  ever unexplained. Bounds (r3 #2): `bookCode` of an unknown key keeps only `[A-Z0-9]`, at most 8 characters
  (cite() prints that same bounded code; an empty result prints the cite as `p.N` with no code and no legend entry);
  at most 3 unknown codes are listed by name, any more as one entry `+N other codes not in this app's list`. So the
  legend's length is bounded: 17 known titles + 3 × 8-character codes + one count — the height guard is tested at
  exactly that worst case. One helper `citeOf(system, books)` both returns the string and records
  the key, so the legend can never list a code cite() didn't write, nor miss one. `cardModel` recomputes it from
  its kept rows. Strips: no `books` → no legend. A superset on the Record Sheet (its fixed boxes print no Source
  column, but the continuation rows do) is accepted: the legend then explains a code of the character's items.
- **The text:** `CODE Title` from BOOKS (`SR2 Shadowrun, Second Edition · CT Cybertechnology · GRIM The Grimoire
  (2nd Edition)`), full titles always, never cut or abbreviated (r1 #2). The code→title table comes from BOOKS
  re-exported through shared/rules.mjs; the code rule (`sr2`→`SR2`, else upper-case key) is one exported
  `bookCode(key)` used by cite() and the legend.
- **Space (r1 #2):** wrap the legend at `LABEL_FLOOR` (6.5 pt) in the footer's text width (CW minus the page-number
  width minus 12 pt, measured with the sheet's font and "Page 99 of 99"). Footer height = max(14, lines × 6.5 ×
  LINE + 4). Flow layouts (Classic, Fohawk, card, continuation and reference pages): `BOTTOM = H − MARGIN −
  footerH`, computed once before page 1. Record Sheet: its fixed pages 1–2 keep the book's grid (which reserves the
  14 pt line); legend lines beyond that one are drawn in the bottom margin below it, so the boxes never move. The
  margin is 36 pt; one extra line uses 8 pt. A legend needing more than 3 lines (only with ~12+ books on one sheet)
  still prints in full, keeping at least 12 pt of margin — a guard, tested with all 17 books.
- **Drawing:** page number left as now; the legend right-aligned block, MUTED, on the same baseline as the page
  number, extra lines below it (Record) or the block starts higher (flow pages, inside the reserved height).
- **Tagging (r1 #4, #5):** the full legend on every page is drawn as an artifact, like the page number, EXCEPT the
  last page's, which is one real `P` ("Books: SR2 Shadowrun, Second Edition; …"). The footer pass runs after all
  content and appends to the structure root, so that `P` is the last element in reading order, and it lies on the
  last page: document order and page order agree. The legend is the same on every page, so one tagged copy is
  complete. Verified in pdf-tags.test.mjs (exactly one legend P, last child of the root, on the last page).

### 2. Ware descriptions (server/catalog.mjs `bookTexts`, server/sheet/model.mjs `reference`, render.mjs)
- `bookTexts`: also `cyberware` and `bioware` (same lookup by `_stats.compendiumSource`).
- `refText` stays the source of text (catalog first, else the item's own notes/description, flattened).
  For ware only, remove ONE known redundant tail: exactly `(Cybertechnology, table p.N.)` at the end — that
  module's table-only citation, which repeats the `CT p.N` cite line. Any other parenthesis (e.g. `(Cybertechnology,
  table p.52, SSC p.86.)`, rule text) stays as printed (r1 #6).
- `reference` gains, after spells and powers, one entry per cyberware item then per bioware item, in sheet order,
  **only when its text is non-empty after that** (r1 #1): a table-only entry adds nothing the Cyberware table
  doesn't show, so it is left out (until part 2 gives it text). The section's existing gate (some entry has text)
  is then right as it is.
  - name: `oneLine(item name + modules in parentheses + " (spare, not installed)", 200)` — bounded like every
    reference heading (r1 #8); the Cyberware table keeps the full module list.
  - line: cyberware `Rating R · Essence x` (+ grade when not standard; same essenceOf as the table); bioware
    `Rating R · grade · Body Cost x`.
  - cite: the same citeOf as the table.
  - Every item prints; no deduplication (r1 #7).
- Section title: "Spells and powers" when only those (unchanged for existing sheets), else the present kinds
  joined: "Spells, cyberware and bioware", "Cyberware and bioware", … (from: spells, adept powers, cyberware,
  bioware).
- Still not on the table card.
- Cyberware modules (cybereye options) get no separate description (no own catalog uuid on the character). Out of
  scope; their names are in the heading.

### 3. Tests
- spell-reference.test.mjs: bookTexts returns ware texts; ware entries (line, cite, the exact CT tail removed, a
  different parenthesis kept, a table-only entry left out, every duplicate printed, spare marker, 300-module
  heading bounded); the card still has none; title variants.
- New legend tests (sheet-legend.test.mjs): `model.books` = the keys cite() wrote plus known codes found in
  reference text/lines (a description keeping "SSC p.86" adds SSC), known ones in BOOKS order, then unknown ones
  (bounded code, `(book not in this app's list)`, at most 3 then `+N other codes…`); an item with a book but no page
  → no cite → not listed; a 200-character imported key prints and lists as its first 8 code characters; render Classic, Fohawk and Record on
  letter and A4 with SR2 + CT + ST items: every page has a footer run holding the full legend; nothing drawn
  overlaps the footer block or lies below `H − 12`; all 17 books + 3 unknown 8-character codes + the count (the bounded worst case) prints in full on every
  style and paper, the flow pages' content still above the footer, the Record margin ≥ 12 pt.
- sheet.test.mjs: add `m.bioware` to the non-Record completeness strings (r1 #9); the huge-row fixture gets
  ware with catalog-like text, so its reference entries go through the fit matrix (all styles × papers × fonts).
- pdf-tags.test.mjs: exactly one legend `P`, the root's last child, on the last page; other legends artifacts.
- `npm run a11y` before tagging (rule).

in the suite.

### 4. Docs and release
CHANGELOG (Unreleased → chargen 1.18.0), docs/QA-PLAN.md (sheet section), in-app help (help/sections.js: the
sheet's description pages and the legend), wiki How-To if it describes the sheet pages. No rulings needed.

## Key decisions & tradeoffs
1. **Legend from the model, recorded by the one cite writer** (r1 #3): known before layout, so the footer's
   height can be reserved; can't drift from the printed codes.
2. **One sheet-wide legend on every page** (not per page): per-page codes are only known after layout, and one
   legend makes a single tagged copy complete.
3. **Keep the printed codes as they are** (CT, ST, GRIM…) instead of switching cite() to BOOKS abbr
   ("Cybertech p.36"): wider columns would change every existing sheet's layout; the legend explains the codes.
4. **Full catalog text, not a one-sentence summary.** Ware text is short (median 106 chars, max 718); a cut
   summary could drop the rule that matters. Spells already print in full.
5. **Ware on the same description pages** as spells (one flow, one heading), not a new section/page type.

## Risks / open questions
- A long legend shortens the flow pages by its extra lines (8 pt each): a typical sheet (3–5 books) is 1–2 lines.
- Record Sheet's extra legend lines use the bottom margin (36 pt → 28 pt with one extra line). Home printers'
  unprintable edge is about 0.17–0.25 in (12–18 pt); 3 lines keep 20 pt.
- Book codes written in prose inside descriptions ("Shadowtech p.35") aren't codes from cite(); most prose spells
  book names out, so they need no legend.
- Readable/mono font sets: width measured with the actual font (the existing `width()` helper).

## Out of scope
- Part 2: real descriptions for the 101 table-only Cybertechnology entries (module content work, next).
- Descriptions for gear, weapons, foci, qualities, vehicles.
- Changing the citation codes themselves.
