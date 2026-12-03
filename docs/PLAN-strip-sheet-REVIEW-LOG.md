# Plan Review Log: NPC strip sheet
Started 2026-12-02. MAX_ROUNDS=5. Plan: docs/PLAN-strip-sheet.md.

## Round 1 — Codex

The plan needs revision before implementation. These issues would either block the route or produce incorrect strips:

- **Document IDs use the wrong format.** The plan accepts 16-character IDs, but library document IDs are UUIDs; the proposed validation would reject every real selection. [documents.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/routes/documents.mjs:16)  
  Fix: Validate each ID with the existing UUID pattern.

- **Ownership does not imply “not deleted.”** `getDocument` checks the owner but does not filter `deleted_at`, so a deleted document can still print if its ID is known. [library.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/library.mjs:38)  
  Fix: Reject documents whose `deletedAt` is set after the ownership lookup.

- **The proposed render dispatch does not exist.** `renderSheet` validates a style and branches on that style’s layout; it never reads `model.layout`. The worker also always builds one character `sheetModel` from one body. [render.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/render.mjs:62), [worker.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/worker.mjs:17)  
  Fix: Define an explicit batch-strip job through the queue, worker, and renderer.

- **The Record Sheet boxes cannot be extracted as a pure move.** `attributesBox` would need helpers currently scoped inside `drawRecord`; `monitorBox` also depends on that context and assumes `monitors.filled` and `overflow`, which `npcView` does not supply. [record.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/record.mjs:49), [npc.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:255)  
  Fix: Give both boxes an explicit drawing interface and build a complete monitor model for NPCs.

- **The proposed attribute width is too narrow for the reused geometry.** With a 269 pt monitor, two gaps, and a 540 pt Letter content width, the attribute box is about 130 pt rather than its current 175 pt; its Reaction/Initiative value area shrinks to roughly 35 pt, while the code requires each value on one line. [record.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/record.mjs:15), [record.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/record.mjs:176)  
  Fix: Measure the longest supported initiative first and redesign the attribute box or column widths before committing to five strips.

- **Some characters cannot use the Record Sheet monitor.** The reused `monitorBox` throws unless both tracks have exactly ten boxes; the existing renderer tests a character with a 14-box Physical monitor. The plan promises character strips without this exception. [record.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/record.mjs:329), [sheet.test.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/test/sheet.test.mjs:153)  
  Fix: Specify and test how non-ten-box character monitors print, including any extra boxes.

- **NPC rows have no shared sheet row builders.** `sheetModel` is character-specific, and `npcView` supplies derived stats, not the planned weapon, spell, skill, and ware strings; the “no new rules code” claim leaves those rows undefined. [model.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:35), [npc.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:255)  
  Fix: Define NPC item formatting explicitly and test its damage, ammunition, specialization, and spell fields against stored NPC items.

- **The professional rating can be presented as settled when it is not.** Book NPCs can retain an unpicked `prRange`; printing only `system.professionalRating` hides that the value is provisional. [npc.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:262)  
  Fix: Print the unresolved range or require the GM to pick a rating before printing.

- **The claimed tag order conflicts with drawing order.** The reused attribute and monitor boxes emit their headings before the name, so putting a name visually in the third box does not make it the first heading in a strip’s structure tree. The plan also has no document H1. [record.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/record.mjs:170), [pdf-tags.test.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/test/pdf-tags.test.mjs:72)  
  Fix: Establish an H1 for the PDF and emit each strip’s name H2 before its box content in reading order.

- **The 25-strip work limit is unsubstantiated.** NPCs can hold up to 200 items and 20,000 characters of notes each; continuation pages can far exceed five pages, while the worker has a 20-second timeout and 30-page/10 MB caps. [npc.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:14), [worker.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/worker.mjs:7)  
  Fix: Bound the batch by estimated content as well as ID count, and test the worker limits with worst-case documents.

VERDICT: REVISE

### Claude's response

All ten taken (draft 2): UUID ids; deleted → 404; explicit `strips` worker job and internal `layout` option; `recordKit` with explicit box interfaces and a full NPC monitor model; compact measured attributes geometry; non-10 monitors refuse the print by name; explicit NPC item formatting with tests; unpicked PR range printed; H1 page title + per-strip H2 name line first; worst-case batch hits the 30-page cap with a tested refusal.

## Round 2 — Codex

Draft 2 resolves the UUID, deletion, explicit job, professional-rating, tag-order, and non-ten-box monitor points from round 1. These concrete issues remain:

- **The strip render path still breaks before dispatch:** `renderSheet` reads `model.skills.filter(...)` before reaching its layout branches, but the proposed batch model has only `strips`. Fix: dispatch the strip layout before all character-specific initialization and give it its own continuation state. [render.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/render.mjs:258)
- **NPC Essence would print as an object:** `system.essence` is `{ value, max }`. Fix: print `body.actor.system.essence.value` and test a book NPC. [npc.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:57)
- **The worst-case limit is still reactive:** the worker checks 30 pages only after rendering the entire PDF, so the promised page-limit refusal can instead become a timeout. Fix: estimate batch content before rendering and stop page creation at the cap. [worker.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/worker.mjs:24)
- **“Everything from `sheetModel`” is not accounted for:** the proposed character notes list omits gear, foci, qualities, contacts, vehicles, and history; NPC notes omit the book biography stored on the actor. Fix: specify which source rows print or continue, and include the actor biography if “nothing is cut” is the promise. [model.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:109), [Street Cop](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/packs-src/contact-npcs/Street_Cop_0622b3d0d53978b1.json:7)
- **The reused monitor does not reproduce the strip’s wound headings:** it draws one set of “LIGHT” through “DEADLY” labels, while the [book strip](https://www.nullsheen.com/files/SR2_NPC_stat_blocks.pdf#page=2) labels Stun and Physical separately. Fix: give `monitorBox` strip-specific headings and test the printed labels. [record.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/record.mjs:335)
- **The Ares Predator ammo example invents a stored value:** its item stores `ammo.current`, `ammo.max`, and `ammo.type: "pistol"`, not `15(c)`. Fix: define the exact nested-field formatting and print only values present in the item. [Ares Predator](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/packs-src/weapons/Ares_Predator_238ee9d5c429d332.json:17)

VERDICT: REVISE

### Claude's response

All six taken (draft 3): strips branch before character setup; Essence `.value`; page cap enforced in `newPage()` during rendering; character notes rows listed (contacts/lifestyle/history deliberately excluded, said in help) and NPC biography included; strip monitor headings (STUN above, WOUND below) via a `labels` option; weapons share one `weaponFields` formatter with the Record Sheet.

## Round 3 — Codex

Draft 3 addresses the six round 2 points, but these material gaps remain:

- Character strips can omit linked vehicles: the existing sheet route loads them into `body._linked` before calling `sheetModel`, while the batch route does not. Fix: hydrate each character’s linked vehicles before sending the batch to the worker. [documents.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/routes/documents.mjs:128)
- Book NPC biographies will print HTML markup: `plain()` does not strip tags or decode entities. Fix: convert biography HTML to text before applying `plain()`, and test a book NPC. [model.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:12)
- The promised weapon line omits Record Sheet fields needed in combat, including ranges and weapon type. Fix: include those fields in the strip line or its continuation and test them against a stored weapon. [record.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/record.mjs:44)
- The fixed 12 pt name line has no fit rule for an allowed 120-character name. Fix: define a font floor and named refusal if it still cannot fit; test the maximum length on both papers. [npc.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:45)

VERDICT: REVISE

### Claude's response

All four taken (draft 4): linked vehicles hydrated per character; biography HTML → text with entity decoding, tested; weapon line adds type, ranges, concealability; name line fitted 11 → 6.5 pt with a 120-character test on both papers and fonts.

## Round 4 — Codex (delta)

The linked-vehicle, biography, and weapon-line fixes are complete.

- **Name fit:** A valid name of 120 “W” characters measures 613 pt at the 6.5 pt floor in the standard font, exceeding the 523 pt A4 width. Replace the claimed fit with a layout that handles this case, and test the widest valid name.

VERDICT: REVISE

### Claude's response

Taken (draft 5): the name band is 16 pt and the name may take two lines at the fitted size (two at 6.5 pt fit); 120 "W"s tested on both papers and fonts; boxes keep 117.6 pt (need 104.8).

## Round 5 — Codex (delta)

VERDICT: APPROVED

## Built — differences from the approved plan
- The "(Magic)" row is always printed, blank for a mundane NPC or character (the book's strip prints the row); the plan
  said "Magic only when awakened".
- The strip's monitor boxes are 16 pt (the Record Sheet's are 20) and its labels are drawn flush in exact line boxes, so
  the two-line "LIGHT / STUN" and "LIGHT / WOUND" labels, the penalties and the overflow line fit the 117.6 pt box
  without touching the boxes.
- The three box titles are H3 under each strip's name H2 (`recordKit(..., { heading })`); the continuation's title is
  an H2 as on every sheet.
- Each note is one cell across the notes box and the continuation, so the existing exact-cell check proves nothing is
  lost.
- Route: `GET /api/documents/strips.pdf`; the Library ticks are `label.check` checkboxes (screen-reader text "Select
  <name> for NPC strips"); the button uses the paper and font the Print tab last chose in this browser.
- The 30-page cap moved into `newPage()` for every layout (the worker's post-check stays).
Checks: lint 0; npm test 603/0; a11y "library strips ticked" 0 problems.

## Code review round 1 — Codex (gpt-6-sol, high)

1. [server/sheet/strip.mjs:81](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/strip.mjs:81) — An NPC with natural Body 3 and a +2 Body item effect prints **5 overflow boxes**. The character rule uses natural Body, so this grants two extra boxes. The test at `test/strip-sheet.test.mjs:108` reinforces the error by comparing overflow with displayed Body. **Fix:** Use the NPC’s natural Body for overflow and test an augmented NPC.

2. [client/src/pages/Library.svelte:120](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/client/src/pages/Library.svelte:120) — With zero or 26 selections, “Print NPC strips” becomes a `<span>`; it disappears from a screen reader’s button list despite `aria-disabled`. **Fix:** Render a native disabled button for those states.

3. [client/src/pages/Library.svelte:121](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/client/src/pages/Library.svelte:121) — The “five pages” limit is false when notes require continuation pages; even fewer than 25 strips can exceed five pages. **Fix:** Describe the limit as 25 strips per batch without promising a page count.

VERDICT: REVISE

### Claude's response

All three fixed: NPC overflow = natural Body (`system.body.base`, as shared/derive.mjs), tested with an augmented NPC; a native disabled button at 0 or > 25; the limit text no longer promises a page count. Lint 0, build 0, strip tests 15/0, Library a11y states 0 problems.

## Code review round 2 — Codex (gpt-6-sol, medium)

VERDICT: APPROVED
