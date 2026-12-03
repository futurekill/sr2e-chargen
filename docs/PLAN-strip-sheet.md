# Plan: NPC strip sheet (core book PDF p.312)
_Draft 5 — Claude, after Codex round 4_

## Goal
The core book's NPC strip page, filled: in the Library the GM ticks NPCs and characters and prints one strip for each,
five to a page (user, 2026-12-02: "Pick NPCs, print strips"). A strip is the book's three boxes side by side:
ATTRIBUTES (with REACTION and INITIATIVE), CONDITION MONITOR (Stun and Physical, ten boxes each, the wound labels and
penalties, PHYSICAL DAMAGE OVERFLOW) and WEAPONS / SPELLS / NOTES. Nothing is cut: notes that don't fit continue in a
list after the strips.

## Approach
1. **Strip model** — `server/sheet/strip.mjs` `stripModel({ kind, body })` →
   `{ name, attributes: [[label, value]], reaction, initiative, monitors, notes: string[] }`, where `monitors` has the
   shape `monitorBox` reads: `{ physical, stun, overflow, filled: { physical, stun, overflow } }`.
   - **Character** (`kind: "character"`): the route hydrates `body._linked = await L.linkedVehicles(...)` for each
     character before the batch goes to the worker, as the sheet route does (r3 #1); numbers from `sheetModel(body)` — attributes (the six, Essence, Magic only
     when awakened, as the book's "(Magic)"), Reaction, Initiative, monitors with their marked boxes (as the Record Sheet
     prints them). Notes lines (r2 #4), in this order, from the sheet model's rows: pools; armor; skills; one line per
     attack (the weapon line below, from `detail.weapons`); spells; foci; adept powers; cyberware; bioware; Edges and
     Flaws; gear names with quantity/rating; vehicle names; then the document's notes. Contacts, lifestyle and the money
     history are NOT on a strip (a strip is the book's combat summary; the character's own sheet has them) — stated in
     the help. A character still in creation prints with "(in creation)" after its name, as its sheet does.
   - **NPC** (`kind: "npc"`): numbers from `npcView(body)` (the system's `npcDerived`, as Foundry imports it);
     Essence `system.essence.value` (r2 #2), Magic `system.magic.value` when awakened (`npcView().awakened`); monitors
     `{ physical: 10, stun: 10, overflow: Body (core p.112), filled: all 0 }`. Notes lines are formatted here,
     explicitly, from `body.actor.items` (no rules computed, the stored values printed as Foundry stores them):
     - pools: "Threat Rating n (p.187)" in threat mode, else "Combat Pool n" (+ " · Magic Pool n" when > 0, + " · Astral
       Combat Pool n" when > 0);
     - armor: "Armor B/I" (`npcView().armor`);
     - skills: "Skills: Firearms 5 (Pistols 7), Etiquette 3" — `system.rating`, `system.specialization.{name,rating}`,
       concentration likewise; knowledge and language skills after active;
     - weapons: one line each, the same fields the Record Sheet's weapon row prints, from one shared formatter
       `weaponFields(system)` factored out of `weaponDetails` (r2 #6, r3 #3): "Ares Predator (Firearm): 9M, SA, ranges
       5/20/40/60, ammo 15/15 pistol, Conceal 5" — type, `damageCode`, the enabled `firingModes`, the four ranges when
       any is set, `ammo.current/max type` only when `ammo.max > 0`, `recoilComp` as "RC n", Reach for melee,
       Concealability; each part only when stored. A test checks each part against the stored Ares Predator and a melee
       weapon;
     - spells "Stunbolt F4" (`system.force`); adept powers "Killing Hands L2" (`system.level`); cyberware and bioware
       names with ratings;
     - "Professional Rating n", or "Professional Rating 2–4 (not picked)" while a book NPC's `prRange` is unpicked;
     - then the actor's biography (`system.biography`; book NPCs carry their description there, r2 #4) as text
       (r3 #2): `</p>`/`<br>` → line breaks, every other tag removed, the named entities `&amp; &lt; &gt; &quot; &#39;
       &nbsp;` and numeric `&#n;`/`&#xh;` decoded, THEN `plain()`. Tested on the Street Cop's biography (no `<` or `&`
       left), then the document's notes.
   - A character or NPC whose monitor is not 10/10 boxes: the whole print is refused with a SheetError naming it
     ("Name has a 14-box Physical monitor; print it with its own sheet in Classic") — the book's strip has ten boxes,
     as the Record Sheet's monitor does.
2. **Render path** (an explicit batch job, Codex r1 #3)
   - `index.mjs` `renderStripsPdf(items, { paper, font })` → `runQueued({ job: "strips", items, paper, font })` (the
     same queue: one render at a time server-wide, the same `LIMITS`).
   - `worker.mjs`: `job === "strips"` → `models = items.map(stripModel)` → `renderSheet({ strips: models }, { paper,
     font, layout: "strips" })` → the same `MAX_PAGES` (30) and `MAX_BYTES` checks, SheetError → user message.
   - `renderSheet` gains an internal `layout` option (not a style: not in `SHEET_STYLES`, not in the sheet routes'
     enum). With `layout: "strips"` it branches right after the document, fonts and drawing helpers are set up —
     BEFORE any character-specific setup (r2 #1: `model.skills`, attack rows, the header) — calls
     `drawStrips(ctx, model.strips)`, then renders the returned continuation list with the existing flow-table
     renderer. The footer, tagging and the fit test's run/shape bookkeeping are the existing ones.
   - **Page cap during rendering** (r2 #3): `newPage()` throws the SheetError "… would be more than 30 pages …" when it
     would start page 31, for every layout, so a huge batch stops at the cap instead of rendering everything first.
     `MAX_PAGES` moves from worker.mjs to render.mjs (the worker keeps its byte check).
3. **Shared boxes** (Codex r1 #4) — `record.mjs` gains `recordKit(ctx)`, the helpers now closed over inside
   `drawRecord` (`fit`, `must`, `put`, `centred`, `box`, `frame`, `hline`), returned as an object; `drawRecord` calls it
   (pure move). `attributesBox(kit, r, attrs, { reaction, initiative })` and `monitorBox(kit, r, monitors)` take
   explicit arguments; the Record Sheet calls them with what it passes now. The Record Sheet tests must pass unchanged.
4. **Layout** — `drawStrips`:
   - Each page: a 14 pt title line "NPC STRIPS" (page 1: the document H1; later pages "NPC STRIPS (continued)" as an
     artifact), then five strips, gap 6 pt. A strip is a 16 pt NAME band (the H2; the book's strip has no name field and
     a GM must know which strip is whom), then the three boxes in the remaining height. The name is fitted across the full strip width from 11 pt down to the
     label floor (6.5 pt) on one line, else on two lines at the size that fits (two lines at 6.5 pt = 15.6 pt, inside the
     16 pt band) (r3 #4, r4 #1: 120 "W"s are 613 pt at 6.5 pt — two lines of A4's 523 pt hold it). A test prints a
     120-"W" name on both papers in both fonts; if it ever needs a third line the print is refused naming the strip
     (never cut). Letter: (706 − 14 − 4 × 6) ÷ 5 =
     133.6 pt per strip, 117.6 pt for the boxes (the attributes box needs 16 band + 8 rows × 10.6 + 4 = 104.8).
   - Widths (measured, Codex r1 #5): the monitor at the Record Sheet's measured width (269 Letter, 262 A4). Attributes
     box: a compact geometry — label column sized to "Intelligence" at the label size, a 16 pt value column, then the
     REACTION and INITIATIVE value boxes sized to the widest value at the label floor ("20 + 5D6" ≈ 38 pt at 9 pt) →
     about 130 pt. Notes: the rest (≈ 129 pt Letter, ≈ 120 pt A4). The fit test enforces it; any change is logged as a
     difference from the plan.
   - Notes box: band "WEAPONS / SPELLS / NOTES", then the notes lines, whole lines only. What doesn't fit goes to the
     flow table "Notes (continued)", rows `[name, text]`, resumed at the exact character offset (`restAfter`).
   - Monitor headings (r2 #5): the book's strip labels the tracks separately — LIGHT/MODERATE/SERIOUS/DEADLY STUN above
     the Stun track, LIGHT/MODERATE/SERIOUS/DEADLY WOUND below the Physical track. `monitorBox` takes a `labels: "strip"`
     option that draws them so; the Record Sheet keeps its own. A test checks the eight label texts on a strip.
   - Tag order per strip: Sect → H2 name → attributes → monitor Figures (alt as on the Record Sheet) → notes.
   - The last page holds fewer strips; the rest of it stays empty (no blank strips — not chosen).
5. **Route** — `GET /api/documents/strips.pdf?ids=<uuid>,<uuid>&paper=&font=`:
   - `ids`: a string of 1 to 25 UUIDs (the existing `UUID` pattern), comma-separated; duplicates dropped, order kept.
   - Each id through `L.getDocument(ctx, me, id)` (the owner check every route uses); a document with `deletedAt` set
     → 404, like a missing one (Codex r1 #2); a vehicle or a draft → 409 "Only characters and NPCs print as strips."
   - The `sheet:<user>` rate limit (6/min) and the queue above. Font defaults to the user's readable-font preference,
     paper to letter.
   - Worst case (Codex r1 #10): 25 NPCs at 200 items and 20,000 characters of notes each → the page cap stops the
     render at page 31: "These strips would be more than 30 pages — print fewer at a time." A test renders that case and
     checks the refusal arrives well inside the worker's 20 s timeout.
6. **Library** — a checkbox on each character and NPC row ("Select <name> for strips"), a "Print strips (n)" button
   (disabled at 0 or > 25, the reason beside it), opening the PDF in a new tab as the character print does. Selection
   is page state only.
7. **Tests**
   - Fit test: strips for every pregen and every book NPC (catalog `npcs`, built into NPC documents as the Library
     does), Letter and A4, standard and readable fonts — the existing checks (all placed, own box, no overlap, pdf.js
     text equals runs).
   - Six strips: page 2 holds one; request order kept.
   - Overflow: an NPC with 40 skills and long notes: whole lines in the box, the rest in "Notes (continued)", nothing
     lost.
   - NPC formatting: damage code, mode, ammo, specialization, concentration, spell Force, power level, unpicked PR
     range — each against the stored item.
   - Model: a mundane NPC has no Magic row; threat mode prints Threat instead of pools; a character strip's numbers
     equal its `sheetModel`; a 14-box monitor refuses the print by name.
   - Route: 0 or 26 ids, a non-UUID → 400; another user's or a deleted id → 404; a vehicle → 409; duplicates printed
     once; the worst case is refused within the timeout.
   - pdf-tags: H1 "NPC STRIPS" first; each strip Sect starts with its name H2; monitor Figures have alt.
   - Record Sheet tests unchanged after the `recordKit` move.
8. **Docs** — CHANGELOG Unreleased, README Print section, help (Library: printing strips), QA-PLAN (strip check),
   RULINGS: the name line and title line the book's strip doesn't have.

## Key decisions & tradeoffs
- **Reuse the renderer and the Record Sheet boxes** through an explicit kit, not a second PDF pipeline.
- **A name line and a page title** the book doesn't print: needed for a GM to read the page and for the tag tree (H1,
  H2 per strip). Cost: 26 pt of the page.
- **NPC notes formatted from stored item fields**, not derived: an NPC's stats are what the GM typed or the book
  printed; melee damage stays "(Str+3)M" as the character sheet already prints it.
- **Monitor not 10/10 → refuse**, as the Record Sheet does; strips in a batch are refused together, by name.
- **No blank strips, no style choice.**

## Risks / open questions
- The compact attributes geometry is new drawing code inside `attributesBox` (an option), so the Record Sheet's look
  must not change: its tests and a visual check of glitch.pdf.

## Out of scope
- Vehicles, drafts, blank strips, grunt-group counts (the NPC builder has no group size), Unarmed Strike lines for NPCs
  (Foundry adds none to NPC actors).
- Printing strips from Foundry.
