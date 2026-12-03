# Plan: the Record Sheet style (the core book's Character Record Sheet)
_Round 4 — 2026-12-02, revised after Codex plan r1–r4 (docs/PLAN-record-sheet-REVIEW-LOG.md)._

## Goal
A new printable sheet style, **Record Sheet**, laid out like the official SR2 Character Record Sheet (core book
p.285–286, PDF pages 310–311): the same boxes in the same places, filled with the character's values, with blank ruled
lines left for pencil. User decisions (2026-12-02): it is a chargen sheet style (not a Foundry sheet); the header logo
is the system's Shadowrun logo (`sr2e-foundryvtt/assets/sr2e-logo.png`, the same art the Foundry system ships). The NPC
strip sheet (p.287) is out of scope.

Every existing rule still holds (docs/PLAN.md "Exports", docs/PLAN-sheet.md, docs/PLAN-a11y.md): nothing is cut off,
a row that doesn't fit a box continues on a later page, the PDF is tagged, both papers (Letter, A4) and both font
sets (standard, readable) work, the table card works in the style.

## The page (what the book prints, and what fills it)
Page 1 (book p.285), top to bottom:
1. **Header**: the logo (top left, ~40% width), "CHARACTER RECORD SHEET" under it (heavy). Right: boxed fields with a black label tab at the bottom-left of each box: NAME, RACE / SEX, AGE,
   DESCRIPTION / NOTES. Filled: Name = `model.title`; Race = the metatype (and variant); Notes = the header's other
   lines (Magic, Priorities or Creation, Body Index, Resources left — the short `header` entries) shrunk to fit, the
   rest moved to the continuation "Header" table. Reading order (r1 #13, r2 #6): the NAME value is the H1 and the
   FIRST structure element (as every style; pdf-tags' first-content assertion holds unchanged); the NAME label tab is
   an artifact (the H1 needs no label); then "CHARACTER RECORD SHEET" (P), Race, Sex, Age, Description, Notes; the
   logo an artifact. The drawing order follows the structure order. Sex, Age, Description: the chargen holds no such fields (Foundry's
   actor has only `biography`/`notes` HTML) → left BLANK for pencil. "DRAFT — character creation not finished" goes in
   the Notes box first when `model.draft`.
2. **Attributes** box: Body, Quickness, Strength, Charisma, Intelligence, Willpower, Essence, (Magic) with values on
   rules (augmented as "natural (augmented)", as `model.attributes`); REACTION and INITIATIVE boxes at the right.
   (Magic) blank when mundane (the book's parenthesis = "if any").
3. **Condition Monitor**: the book's two 10-box tracks, Stun above Physical, with the book's labels: LIGHT / MODERATE /
   SERIOUS / DEADLY STUN over boxes 1, 3, 6, 10 and … WOUND under the physical ones; the annotations in the boxes
   ("+1 TN# −1 Init." in box 1, "+2 TN# −2 Init." box 3, "+3 TN# −3 Init." box 6, "Unc." stun 10, "Unc. maybe dead"
   physical 10 — p.112); the connector from Stun box 10 down to the Physical track (stun overflow carries into
   physical, p.112) drawn as an artifact; PHYSICAL DAMAGE OVERFLOW with a box holding the overflow count, and the
   carried wounds marked with an X as today. If a monitor isn't 10 boxes (`model.monitors.*`), the track draws that
   many boxes and the labels sit on the wound-level boxes the model gives — never a hard-coded 10. Verify the
   annotations against a 300 dpi render of p.285 before coding (`÷`/`S` text-layer trap does not apply: they are
   words, but the render is the source).
4. **Karma**: KARMA POOL and GOOD KARMA boxes (from `stats`; Total Karma, when the model has it, goes under Good Karma).
5. **Skills** (the book prints 18 ruled rows; Letter has 22, A4 24 — see Coordinates: NAME, RATING): active skills first, then knowledge/language/other (the book has one
   list). Concentration · Specialization follow the name in the NAME cell (it wraps within the row; a wrapped row uses
   two of the 18 lines). Rows past the box → continuation "Skills (continued)".
6. **Dice Pools**: COMBAT POOL, then three "____ POOL" rows filled with the other pools the model holds, in model
   order (Magic, Astral, Hacking, Control, Task, Active skill dice). More than three → continuation "Dice pools".
   Blank rows stay blank ruled.
7. **Armor/Gear** (4 rows: TYPE, RATING): armor items first ("B/I"), then gear items, by the item partition
   (Approach 2); what doesn't fit goes to page 2's Game Notes/Gear (not to a continuation), so nothing prints twice.
8. **Spells** (12 rows on Letter, 13 on A4: NAME, TYPE, RANGE, TARGET, DURATION, DRAIN): NAME = "Manabolt (F4)" — the Force stays
   visible (r1 #7), also on continuation rows; type/range/duration from the spell item's choice labels, target as
   authored, drain as today. Rest → continuation "Spells".
9. **Cyberware** (16 TYPE / RATING slots: the book's 4 × 4, laid out as 2 pairs × 8 lines for width): rating cell = "R3 · Ess 0.5" (essence is what the player
   needs; the book's single column says "RATING"). Bioware joins after cyberware (the book predates it). Rest →
   continuation.
10. **Weapons** (5 rows on Letter, 6 on A4: NAME, TYPE, CONCEALABILITY, REACH, MODE, SHORT, MEDIUM, LONG, EXTREME, AMMO, DAMAGE,
    MODIFIERS): needs new model fields from the weapon item — weaponType, concealability, reach, firing modes
    (SS/SA/BF/FA), the four range bands (the weapon's own `ranges`, else blank: the chargen does not compute range
    tables; melee shows its reach and blank bands), ammo "current/max type", damage (as today, incl. Strength-min
    and unarmed rules from derive), modifiers (smartgun/recoil comp/notes the item has; blank otherwise). Rest →
    continuation "Weapons".
Footer line "Permission given to photocopy…" is NOT copied (FASA's notice); the page footer stays ours.

Page 2 (book p.286):
11. **Character Sketch** (left, tall box): the portrait, fitted, if any; else an empty box.
12. **Character Notes** (ruled lines): `model.notes`, wrapped on the lines; the rest → continuation "Notes".
13. **Contacts and Information** (ruled lines): NEW `model.contacts`, formatted per `contactType` (r1 #11): contact /
    buddy / friend → "Name — archetype · Buddy · Loyalty n"; gang → "Name — gang, n members · Loyalty n"; follower →
    "Name — followers: a, b, c, d, e"; enemy → "Name — enemy · Animosity n". Rest → continuation "Contacts".
14. **Game Notes/Gear** (ruled lines): the item partition's page-2 list (Approach 2): gear the Armor/Gear box didn't
    take, ammo, unarmed weapon items, foci ("Focus F3 (spell)"), adept powers ("Power L2 (choice)"), edges and flaws
    ("Name +2"), the History lines last. Each list keeps its own continuation table if it overflows.
15. **Vehicle**: the FIRST vehicle (model.vehicles[0]): TYPE (name), HANDLING, SPEED, BODY, ARMOR, SIGNATURE, PILOT;
    FIRMPOINTS and HARDPOINTS always blank (no source field, r1 #10); its 10-box condition monitor (Light/Moderate/Serious/
    Destroyed labels, blank), NOTES (mounted weapons). Needs the vehicle stats as separate values (today one joined
    string) → new model field `vehicleStats`. Other vehicles → continuation "Vehicles".
16. **Cyberdeck** (r1 #8–#9): a resolver `deckOf(actor)` in model.mjs mirrors Foundry's `_snapshotActiveDeck`
    (actor-data.mjs): the active gear deck, else an active cranial deck (cyberware `cranialDeck`, installed and
    working: installed and not `secondhandDead`), else the actor's authored `system.cyberdeck`
    values when MPCP > 0; none → all blank. The sheet is a SNAPSHOT of stored data (r2 #4): Foundry's actor-wide
    implant suppression (drugs.mjs `workingImplant`) is transient play state the chargen does not hold or print; the
    help text says the deck box shows the deck as stored. TYPE (item name or "—"), PERSONA (MPCP), HARDENING, MEMORY (active),
    STORAGE, LOAD, I/O, RESPONSE; the condition monitor blank (Light/Moderate/Serious/Deck crash). BOD / EVASION /
    MASKING / SENSORS "RATING/SIZE" is the book's per-PROGRAM column: the highest-rated LOADED persona program of
    each type, its raw rating and its size from FOUNDRY's `deriveProgram` (vr2-options.mjs), re-exported through
    shared/rules.mjs — never re-implemented (r2 #5, r3 #3). VR2.0 and its Utility Options are Foundry WORLD settings
    the chargen doesn't hold, so the sheet computes all four `{ vr2, optionsOn }` combinations and prints the core size
    (`false, false`) followed by each OTHER combination whose size differs, labelled: "48 (VR2.0: 60; Utility
    Options: 52; both: 64)" — identical sizes collapse (r4 #3); the convention the sheet already uses for the Rigger
    2 Control Pool (PLAN-M5i Draft 3); two
    slots per line as the book (a second loaded copy in the second slot); the effective persona attribute (capped at
    MPCP) is NOT printed here — the book's box doesn't hold it.
Then the continuation pages, starting on page 3 (classic tables with the record band as their bar) for everything
that didn't fit.


## Rules every fixed box follows (r1 #1–#5, #12)
- **A box is a number of ruled lines** of fixed pitch `LP` (15 pt; ≥ 9 pt text × LINE + 3). A box's line count comes
  from its measured height on that paper (below), not from the book's count: the book's counts (18 skills, 12 spells,
  5 weapons, 4 armor) are the Letter MINIMUM; a taller paper gives more lines, never fewer.
- **Whole rows only.** Each row is measured at its column widths (one-line cells shrink toward FLOOR 8 pt, then wrap);
  it needs `k = ceil(height / LP)` lines. If `k` exceeds the lines left in the box, that row AND every later row of
  the section go to the continuation table, in order. A row is never split across a fixed box and a continuation
  page; a row taller than a whole continuation page is split by the existing table code as today.
- **Every cell's runs carry the SECTION box** (`box` = the fixed box rectangle) and the fit test checks each run lies
  inside its section box (new check, below), so a wrap can't cross into the next box.
- **Geometry per paper** (r1 #2): one layout table `RECORD_GRID[paper]` with every box's x, y, w, h in points inside
  the margins, written for Letter (540 × 720 content) and for A4 (523 × 770): A4 keeps Letter's column widths scaled
  to 523/540 (≈ −3%) and gives its extra 50 pt of height as the coordinate table below (Skills +2 lines, Spells +1,
  Weapons +1 — Skills spans the Spells and Cyberware heights, so 50 pt is enough). Column fractions are the same on
  both; each table lists a MINIMUM column width that the test checks against the widest
  column head at LABEL_FLOOR (a head wider than its column fails the test, not the print).
- **Weapons (12 columns)** use the same whole-row rule (r1 #3): every cell shrinks to FLOOR then wraps; a row of 2
  lines takes 2 ruled lines. Column heads are the book's (CONCEALABILITY abbreviated "CONCEAL." only if the test shows
  it can't fit at LABEL_FLOOR on A4; the a11y tag keeps the full word via `/Alt` on the TH).
- **Continuation pages start on a fresh page after page 2** (r1 #4): both fixed pages are drawn first; the flow then
  begins with `fy = null` (a new page), never at a y on a fixed page.
- **One source of rows per section** (r1 #6, #12): the record renderer iterates the EXISTING model lists and their
  `rowIds` (attacks, spells, skills, cyberware, powers), and looks up the book's extra columns in new id-keyed maps
  `model.detail.weapons[id]` / `model.detail.spells[id]`. `cardModel()`'s filtering therefore applies unchanged. The
  weapon detail map is built in `d.weapons` order, joining the raw item by id: a weapon item → its fields; an
  installed cyber weapon (cyberware `isWeapon`) → its concealability/reach/damage, blank bands; the synthetic Unarmed
  Strike (no raw item, or an item without ranges) → reach, damage, blank bands/ammo/mode.

## Coordinates (r2 #2, r3 #1, r4 #1) — points, origin at the top-left margin corner; LP = 15; band 16 + heads 14
lines = floor((h − 30) / 15) for a box with column heads (Dice Pools: no heads, (h − 16) / 15 rounded down, 4 used).
| Box | Letter x, y, w, h (content 540 × 720) | A4 x, y, w, h (content 523 × 770) |
|---|---|---|
| Logo | 0, 0, 215, 70 | 0, 0, 208, 70 |
| Title | 0, 74, 215, 40 | 0, 74, 208, 40 |
| NAME | 225, 0, 240, 34 | 218, 0, 232, 34 |
| RACE | 471, 0, 69, 34 | 456, 0, 67, 34 |
| SEX | 225, 40, 60, 34 | 218, 40, 58, 34 |
| AGE | 291, 40, 60, 34 | 282, 40, 58, 34 |
| DESCRIPTION | 357, 40, 183, 34 | 346, 40, 177, 34 |
| NOTES | 225, 80, 315, 38 | 218, 80, 305, 38 |
| Attributes | 0, 124, 175, 110 | 0, 129, 169, 110 |
| Condition Monitor | 181, 124, 255, 110 | 175, 129, 247, 110 |
| Karma | 442, 124, 98, 110 | 428, 129, 95, 110 |
| Skills | 0, 240, 155, 364 → 22 lines | 0, 245, 150, 394 → 24 |
| Dice Pools | 161, 240, 110, 100 | 156, 245, 107, 100 |
| Armor/Gear | 161, 346, 110, 100 → 4 | 156, 351, 107, 100 → 4 |
| Spells | 277, 240, 263, 214 → 12 | 268, 245, 255, 229 → 13 |
| Cyberware (2 TYPE/RATING pairs per line) | 161, 458, 379, 150 → 8 × 2 = 16 | 156, 478, 367, 150 → 16 |
| Weapons | 0, 612, 540, 108 → 5 | 0, 647, 523, 123 → 6 |
| p.2 Character Sketch | 0, 0, 215, 440 | 0, 0, 208, 490 |
| p.2 Character Notes | 225, 0, 315, 272 | 218, 0, 305, 297 |
| p.2 Contacts | 225, 280, 315, 160 | 218, 305, 305, 185 |
| p.2 Game Notes/Gear | 0, 448, 215, 272 | 0, 498, 208, 272 |
| p.2 Vehicle | 225, 448, 152, 272 | 218, 498, 147, 272 |
| p.2 Cyberdeck | 385, 448, 155, 272 | 373, 498, 150, 272 |
Gaps between neighbours ≥ 4 pt on both papers. These numbers live in `RECORD_GRID` verbatim; a test asserts on both
papers: every box inside the content area, no two boxes overlap, Letter line counts ≥ the book's (Skills 18, Spells
12, Armor/Gear 4, Weapons 5, Cyberware 16 slots).

## Approach
1. `shared/sheet-styles.mjs`: add `{ key: "record", name: "Record Sheet (core book)", layout: "record", head: null,
   ink: false }` after Classic. Every list (routes, Print tab, help) already reads it.
2. `server/sheet/model.mjs` (r2 #1): no parallel row lists. Add beside the existing fields (no existing field
   changes, so the other styles and the Markdown don't move): `detail.weapons[id]` and `detail.spells[id]` (the
   book's extra columns, id-keyed), `contacts`, `vehicleStats` (per vehicle, separate values), `deck`, `bio` ({ race }),
   and `itemsBy` (the item partition below). `cardModel()` filters every `rowIds.<k>` list TOGETHER with its rows
   (today it filters only the rows), so a filtered row's index still finds its own id; a test checks it. The record
   renderer reads row i's id from `rowIds.<k>[i]`, never by original index.
   **Item partition** (r2 #3, r3 #2) — every item is exactly one ROW on the record sheet (the Cyberdeck box is a stat
   block, not a row): skills → Skills; spells → Spells; cyberware (a cranial deck included: it costs Essence) and
   bioware → Cyberware (an `isWeapon` cyberware's OWNING row is here, r4 #2); `attacks` (d.weapons) → Weapons, where
   a cyber weapon's line is a REFERENCE (its name followed by "(cyberware)"; the partition test counts attack lines
   of cyberware ids as references, not rows); armor, then gear (not ammo, not a gear deck) → Armor/Gear;
   contacts → Contacts; a GEAR deck → its Cyberdeck box TYPE line (its only row); persona programs shown in the deck
   box's slots → there only; every other item type (ammo, other programs "Name R4 (size)", lifestyle, weapon items NOT
   in d.weapons, foci, adept powers, edges and flaws, anything a future type adds) → Game Notes/Gear, so no type can
   vanish; then History. Vehicles are body data, not items: Vehicle box (first) and its continuation. Each list's overflow continues under its own title. A test asserts every item id
   lands in exactly one place.
3. `server/sheet/render.mjs`: a third branch `layout === "record"` for page 1 and page 2, with:
   - `RECORD_GRID = { letter: {...}, a4: {...} }` (r2 #2): every box's x, y, w, h in POINTS inside the margins,
     written out for both papers (no fractional scaling) — the table "Coordinates" below.
   - `box(title, rect)` — black title band with white text and a 1.2 pt frame, as the book; returns the inner rect.
   - `ruled(rows, cols, rect, heads)` — the contract: lines = floor((rect.h − headH) / LP); draws every line (blank
     ones too, as artifacts); places rows in order by the whole-row rule; returns `{ placed, rest }` where `rest` is
     the first row that didn't fit and every row after it. Never draws below rect.y + rect.h.
   - the monitor track helper (book layout).
   Everything not placed joins the existing `flow` list → the continuation pages (from page 3), bars drawn as the
   record box band. The fit test's rules (runs inside their box, no text on a rule or over a shape, pdf.js text check)
   apply.
4. **Logo**: `server/sheet/assets/sr2e-logo.png` — converted ONCE from the Foundry system's `assets/sr2e-logo.png`
   (which is WebP despite its name) to a real PNG at ~600 px wide with sharp (already a dependency), committed with a
   README line naming its source. Drawn as an artifact (decoration; the H1 is the character name). pdfkit embeds PNG
   with alpha. The Docker image copies `server/` already (verify the Dockerfile).
5. **Table card** in the record style (r1 #5): a compact one-page record layout, not page 1's fixed boxes: the
   header strip (logo, NAME, RACE), Attributes | Condition Monitor | Karma in one band as page 1, the Dice Pools box,
   then each chosen section (Weapons with the book's columns, Skills, Spells, Cyberware, Powers) as a full-width
   record box sized to its rows, stacked down the page. A section that doesn't fit the page that's left is reported
   by the card's existing refusal (by section, "Untick something") — refused only when the page is really full.
6. **Accessibility** (r1 #13): tagged structure in reading order (Header → Attributes → Condition Monitor → Karma → Skills →
   Dice Pools → Armor/Gear → Spells → Cyberware → Weapons; page 2 Sketch → Notes → Contacts → Game Notes → Vehicle →
   Cyberdeck); tables with TH Column heads (the book's column labels); blank ruled rows, frames, bands, the logo and
   the monitor connector are artifacts; each monitor is a Figure whose alt text carries what the drawing shows:
   "Stun condition monitor, 10 boxes: Light at 1 (+1 TN, −1 Initiative), Moderate at 3 (+2, −2), Serious at 6 (+3,
   −3), Deadly at 10 (unconscious); stun past 10 carries into Physical. 2 marked." (Physical: "Deadly at 10
   (unconscious, maybe dead); past 10, Physical Damage Overflow up to Body"). The pdf-tags test gets a record branch
   (its heading expectations today assume Classic for every non-Fohawk style). `test/pdf-tags.test.mjs`
   loops every style already.
7. **Tests** (r1 #14; `test/sheet.test.mjs`, `test/pdf-tags.test.mjs`): the fit matrix picks the style up (STYLES ×
   PAPER × FONT_SETS × fixtures); `strings()` gets a record branch (every model string incl. the new detail/contacts/
   deck strings is placed somewhere). New, for both papers × both fonts:
   (a) **box containment**: every run of a fixed section lies inside its section box, and no two fixed boxes overlap;
   (b) **boundary fixtures**: a section filled to exactly its line count, one more row, and a long cell (a 2-line skill
   name with concentration and specialization; a weapon with every column long) as the LAST row of Skills, Spells,
   Weapons, Armor/Gear, Cyberware → it goes whole to "(continued)", nothing overlaps;
   (c) ≥ 2 pages; page 2 holds the Vehicle and Cyberdeck boxes even when empty; continuation text never on pages 1–2
   below a fixed box (its first run is on page ≥ 3);
   (d) the rendered PDF's text (pdf.js) contains every placed string (catches clipping), as the fit test does today;
   (e) a 6-pool character → 3 in the box + continuation;
   (f) the logo image shape is inside the page and under no text; the visible title is P, the H1 the name;
   (g) the tag order is the record reading order (record branch in pdf-tags): first content the name (H1), then the
   P "CHARACTER RECORD SHEET", then the H2 sections in the order of Approach 6;
   (k) item partition: every item id appears in exactly one section; `cardModel` keeps `rowIds` aligned with rows;
   (l) program size equals Foundry's for a program with VR2 options.
   (h) card: fits on one page with a normal selection, refuses an overfull one by section, and an UNTICKED weapon and
   spell never appear on it (filter test through the detail maps);
   (i) the column-head minimum-width check (geometry table) on both papers;
   (j) deck resolver: gear deck, cranial deck, authored fallback, none; contacts: each contactType's wording.
8. **Docs**: README Print section, help `sections.js` style list, CHANGELOG Unreleased, docs/QA-PLAN.md (print a
   record sheet on Letter and A4, check against the book page), ROADMAP note; screenshot of the PDF for the README.

## Key decisions & tradeoffs
- **A third layout, not a style on Classic**: the book's page is a fixed grid of boxes; Classic flows. This adds a
  layout's worth of fit risk; mitigated by reusing `block`/`wrap`/`table` and the continuation flow, and by the
  existing fit test running on it.
- **Blank fields stay blank** (Sex, Age, Description, unused rows, vehicle/deck monitors): the paper sheet's purpose is
  pencil play; no new chargen fields now. Adding Sex/Age/Description to the character page is a separate change.
- **Id-keyed detail maps, not parallel row lists** (r1 #6, #12, and the review's simpler alternative): one list per
  section, so the card filter and the other styles can't drift from the record sheet.
- **One skill list** as the book, active first; Concentration/Specialization in the name cell.
- **First vehicle / active deck only** on page 2, as the book has one box each; the rest continue.
- **Logo in colour** (user choice) on an otherwise black-and-white sheet; ~60–150 KB per PDF.
- **No range table computation**: the chargen doesn't hold the p.94 range tables; bands come from the item when it has
  them, else blank (pencil).

## Risks / open questions
- A4 is 18 pt narrower: the Weapons table's 12 columns are tight at 9 pt; cells shrink toward FLOOR (8 pt) and wrap.
  The fit test proves it; if it fails, MODIFIERS wraps to a second line of the row.
- Logo licensing: the user chose it; it is the same image the Foundry system already ships publicly.
- Weapon fields (verified in Foundry's WeaponData): `weaponType`, `concealability`, `reach`, `firingModes`
  {ss,sa,bf,fa}, `ranges`, `ammo` {current,max,type}, `recoilComp`, `smartgunCompatible`. Modifiers = "RC n",
  "Smartgun" when the character has a working smartlink; nothing else is invented. Missing → blank.
- Monitor annotations: confirm from the 300 dpi render.

## Out of scope
The NPC strip sheet (p.287); new character fields (sex, age, description); range-table computation; a record-style
ink saver; the Markdown stat block.
