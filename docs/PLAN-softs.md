# Plan: several soft chips in one shop row (1.17.0)

## Goal
A player buys several skillsoft chips of one kind and one rating in ONE shop row ("ActiveSoft R3: Pistols, Stealth,
Athletics"), and the PDF sheet prints them on one line. Foundry still gets ONE item per chip, each granting ONE skill,
because that is the rule (core p.243: a chip holds one skill; each slotted ActiveSoft's rating counts against the
Skillwires) and that is what the system reads (`actor-data.mjs:921–950`, one `grantedSkill` per item).

Table report (Discord, 2026-12-18): the dropdown (1.16.4) lost the old text box's habit of typing several skills on
one row, and a row with quantity 3 and one skill printed "ActiveSoft ×3" with no names. Quantity 3 with one skill is
three copies of the SAME chip; Foundry grants that skill once. So today's quantity field on a soft is a trap.

## Approach
1. **Choice shape (shared/purchase.mjs).** At creation a skillsoft record takes `{ rating, skills }`, `skills` a list
   of 1–20 strings (each ≤ 60 chars, may be "" until named). `quantity` and `skill` go away at creation. In play
   (`inPlay: true`, the money buy dialog) it stays `{ quantity: 1 fixed → removed, rating, skill }`: one chip per
   purchase, unchanged otherwise. New spec kind `texts` in `checkChoices`: an array, length lo..hi, each element
   normalised like `text`.
2. **Legacy records.** One shared helper `softSkills(choices)` = `choices.skills ??
   [choices.skill ?? "", ...Array(min(quantity, 20) − 1).fill("")]`. The UI,
   `project`/`rebuildItems` and `validate` all read through it, so an unmigrated body (as the server returns it) shows
   right before any operation. `fillLegacyRecords` (runs at the top of every `applyOp`, client and server) then writes
   `skills` and deletes `quantity`/`skill` on UNFINISHED bodies only. Same chip count and cost; unnamed copies get
   the existing "name the skill" to-do. **Hard cap 20 chips a row, everywhere** (r2). A legacy row above 20
   (quantity allowed 1,000) becomes 20 chips: the character is unfinished, so nothing was paid; the Resources total
   just drops and the player buys another row if they really meant more. CHANGELOG says so.
   **Finished characters are not migrated** (r1): their items are the play state, the ledger keys on item ids, and
   finished operations never rebuild items. Their stacked soft item keeps printing "ActiveSoft: Pistols / R3 ×3"
   (1.16.5's row). Changing a finished character's items silently is the bigger risk.
3. **Items (shared/creation.mjs `rebuildItems`).** A skillsoft record emits one item per entry of `skills`:
   chip 0 keeps the record id (so every existing `items.find(i => i._id === recordId)` keeps working); chip k ≥ 1
   gets `chipId(recordId, k) = "s" + k.toString(36) + recordId.slice(2)` (16 chars, alphanumeric, can't equal a
   `cg…` record id; k ≤ 20 < 36) and `flags.sr2e.chipOf = recordId`. Each chip: `quantity 1`, the record's rating,
   `grantedSkill = skills[k]`.
4. **Foreign filter.** `rebuildItems` keeps "foreign" items (no record). Items carrying `flags.sr2e.chipOf` are
   always ours: drop them all and re-emit from the records. So a rebuild never duplicates chips, and `removeItem`
   (which rebuilds) takes a row's chips with it.
4a. **Id collisions (r1).** If `chipId(recordId, k)` is held by a foreign item, step the prefix letter
   (s, t, u, …) until free; deterministic for the same foreign set, and asserted unique before the items are written.
4b. **Item cap (r1–r3).** `rebuildItems` refuses (Refusal) when the projected `actor.items` exceeds
   `MAX_ITEMS − 1` (499: the Foundry export adds Unarmed Strike, `shared/foundry.mjs:24`) AND is larger than the count
   before the operation — so an over-cap draft can still remove things until it fits, so every creation op that rebuilds (addItem, addSkill, setItem…) is covered and Foundry import (500 items)
   never refuses a finished character.
4c. **API schema (r1).** `server/routes/documents.mjs` `FIELD.choices` gains an array alternative: ≤ 20 strings of
   ≤ 60 chars. `defaultChoices` gives a `texts` spec `[""]`.
5. **Validation (`validate`).** The "name the skill on the chip" to-do reads `i.system.grantedSkill` (per item), not
   the record's choices, so chip k ≥ 1 (no record) is checked too. One to-do per unnamed chip.
6. **Shop row (Character.svelte).** The `skills` choice renders a list: per chip, the control we have now (dropdown
   for ActiveSoft, text input for KnowSoft/LinguaSoft), a ✕ (disabled when only one chip is left), and
   "+ Add chip". Each edit sends `setItem { skills: [...] }`. The row price = one chip's price × `skills.length`
   (today `price()` gets chip 0's projection; r2: always price a quantity-1 projection of the record, so a
   legacy stacked item isn't counted twice). Accessible names: "ActiveSoft 1: chip 2 skill", "Remove chip 2".
7. **PDF sheet (server/sheet/model.mjs).** Soft rows with the same name and rating merge into one row:
   `["ActiveSoft: Pistols, Stealth", "R3"]`, unnamed chips as "—". The merged row has `id` = first item id and
   `ids` = all its items; the partition test counts `ids`. A legacy stacked item (quantity > 1, finished
   characters) keeps its count: each name carries its own count: "Pistols ×3, Stealth ×2" (r3, r4). (Replaces 1.16.5's per-item soft row.) The same grouping
   applies to `model.gear` (Classic, Fohawk and Markdown use it, r1) and the character strip's gear
   (`server/sheet/strip.mjs`, r2), via one helper.
8. **Tests.** checkChoices `texts` bounds; legacy migration (quantity 3 + skill → 3 chips, cost unchanged); rebuild
   twice → same items, no duplicates; budget equals N × chip price; validate to-do per unnamed chip; sheet merge +
   partition; client headless check of add/remove chip.
9. **Docs.** CHANGELOG 1.17.0, QA-PLAN, in-app help / README if they describe softs.

## Key decisions & tradeoffs
- **One record, N items** (vs. N records grouped in the UI). Chosen so the row IS the unit the player edits (one
  rating, one ✕ removes all). Cost: derived item ids and the foreign-filter fix.
- **Chip 0 keeps the record id.** Every lookup by record id still finds an item; only chips ≥ 1 are new.
- **Same rating for every chip in a row.** Different ratings = another row. Keeps the shop simple; RAW allows any mix.
- **In-play buying stays one chip per purchase.** The ledger records one item per buy; out of scope.
- **Deterministic chip ids**, so a rebuild never changes ids (the Foundry export and card selection key on ids).

## Risks / open questions
- Any other code that maps item → record by `_id` and expects every chargen item to have a record (grep found
  `validate` lines 1159/1185/1204/1225 and the client's `choicesOf`). Chip k ≥ 1 falls back to `{}` there.
- A foreign item whose random id happens to equal a chip id: ignore (1 in 36^14).
- Removing a chip in the middle shifts later chips' ids (chip 3 becomes chip 2). Harmless at creation (nothing
  references a soft by id), but the card selection keyed by id could drop/keep the wrong one.
- Undo / ledger at creation? (none for setItem, believed.)

## Review log
- r1 (Codex, REVISE, 8): API schema, texts default, removeItem leftovers, legacy > 20, finished bodies, model.gear,
  item cap, id collisions. All taken except "expand finished characters' items": rejected, see step 2.
- r2 (Codex, REVISE, 5): legacy price counted twice, cap on every rebuild, legacy > 500, API array vs legacy length,
  strip gear. All taken; legacy over 20 now clamps to 20 (unfinished bodies only, nothing paid).
- r3 (Codex, REVISE, 3): over-cap draft locked, export adds Unarmed Strike, grouped row lost legacy quantity. All
  taken (step 4b, step 7).
- r4 (Codex, REVISE, 3, delta): per-name legacy counts (taken). Two are PRE-EXISTING and out of scope: a 500-record
  draft already exports 501 items (Unarmed Strike), and a full Foundry import can't take the strike. Not made worse
  by this plan (4b only tightens it); reported to the user. Plan closed at r4 (the user asked to build now).

## Out of scope
In-play multi-chip purchase; DataSoft (no fixed price, refused); mixed ratings in one row; Foundry system changes.

## Code review log
- code r1 (Codex, REVISE, 5): finished legacy rows shown as empty chips (fixed: a finished row shows its items);
  200-char cut on grouped names (removed); one citation for mixed books (fixed: a row per book); identical chip button
  names across two rows (fixed: ctlName ordinal). Not taken: "migrate on setName" — the UI and sheet read legacy rows
  through softSkills/withSofts, and the next rebuilding operation migrates; only the unnamed-chip to-do waits for it.
- a11y scan: the row ✕'s Undo focus went to the (disabled) chip ✕ — the selector now takes the last cell's button;
  fieldset min-content width broke 320px reflow — min-inline-size 0.
- code r2 (Codex, REVISE, 1): group by the citation's book too (taken; trivial, no further round).
