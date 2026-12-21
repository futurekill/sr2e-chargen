# Plan Review Log: import vehicles and NPCs
Started 2026-12-21. MAX_ROUNDS=5. Model gpt-6-sol high.

## Round 1 — Codex
The Berserker fixture does replay successfully with the current catalog: the result is **¥1,657,150**, and the conversion kit is added once. That does not cover these gaps in the plan:

- **NPC data crosses the trust boundary largely unchecked.** `filled()` preserves unknown fields, while `npcView()` reads fields such as `system.dicePools.magic.max`; the proposed checks allow an imported NPC to display an arbitrary Magic Pool. Item ratings alone also do not validate equipped armor values. [NPC reducer](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:53), [derived rules](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/npc-rules.mjs:90)  
  Fix: Allowlist and bound every system and item field used by NPC preparation, then run `npcView()` before storing.

- **Dropping NPC item effects changes stats.** `npcView()` applies transferred effects from items, so an export containing them will not retain its numbers after the proposed import drops them. Reassigning item IDs can also break retained item links that refer to old IDs. [NPC reducer](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:71), [effect rules](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/npc-rules.mjs:65)  
  Fix: Preserve validated effects and remap supported item references, or refuse affected NPCs with a specific explanation.

- **Vehicle mod replay is order dependent.** The plan handles `dbwSplit`, but other mods require Sensors, a remote interface, or both; a valid file with those mods in a different order would drop them. [Workshop rules](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/vehicle-design.mjs:320)  
  Fix: Replay prerequisite mods first or retry deferred mods until no further operation succeeds.

- **A refused replay operation can silently change a purchasable vehicle.** The plan treats any mod or weapon operation refusal as a dropped part, potentially producing a cheaper vehicle; it does not require a final valid design. Its proposed Library status line would disappear because the current import flow immediately navigates to the document. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:22), [Library](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/client/src/pages/Library.svelte:80)  
  Fix: Check the final `designResult` and price, and show the complete dropped-part warning on the destination vehicle page before it can be bought.

- **Catalog vehicle notes will double on a round trip.** `newVehicle()` starts with the catalog actor’s notes, and `vehicleActor()` appends `body.notes`; importing all exported `system.notes` into `body.notes` appends the catalog text again. The current catalog contains core vehicles with notes. [Vehicle constructor](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/vehicle.mjs:47), [export](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/vehicle.mjs:284)  
  Fix: For catalog vehicles, extract only notes added beyond the catalog baseline.

- **The proposed provenance flag misses character-owned vehicle exports.** The separate vehicle export route passes a purchase snapshot, and `vehicleToFoundry()` replaces `_stats`, including any `compendiumSource`; adding a flag only to Garage exports does not make those files reimportable. [Routes](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/routes/documents.mjs:238), [export helper](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/foundry.mjs:36)  
  Fix: Pass the snapshot’s `catalogId` into every vehicle export and write it to the actor flag.

- **The NPC export can carry hostile markup.** The plan retains raw biography HTML, arbitrary unknown system fields, token data, and image strings for later Foundry import; the proposed name and length checks do not address active markup or unsafe URLs. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:45), [NPC export](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:276)  
  Fix: Sanitize biography HTML with a strict allowlist and validate image and token URL fields before storing or exporting.

- **The NPC bounds contradict the existing operations.** The plan says attribute `base` and `mod` use 0–99 and Essence and Body Index use 0–20; the reducer permits base 1–99, Essence and Body Index 0–99, and modifiers can legitimately be negative. [NPC operations](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:153)  
  Fix: Define import bounds per field from the reducer and Foundry schema, including signed modifiers.

- **Vehicle mount links need ID validation.** The replay maps old item IDs to new IDs, but the plan does not require old IDs to be present and unique; duplicate IDs can redirect a weapon to the wrong compatible mount. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:22)  
  Fix: Reject duplicate or malformed item IDs and any unresolved or ambiguous `mountId` before replay.

VERDICT: REVISE
### Claude's response (round 1)
Accepted #1 (bounded fields npcView reads + npcView run before storing; not a full allowlist: nothing else reads the rest), #2 (effects kept and bounded; ids kept unique, nextItem past them), #3 (mods in passes), #4 (only unnamed items dropped; catalogued refusals refuse the import; final design must be valid; warning in notes), #5 (catalog notes prefix removed), #6 (catalogId flag on every vehicle export), #8 (bounds from the reducer), #9 (ids and mount links checked). #7 partly: image/token fields validated; biography HTML kept — the app never renders HTML (htmlText / Svelte escaping), and the text only goes back to the Foundry it came from, as character imports already do.

## Round 2 — Codex
The revision addresses round 1 findings #1–3, #5, and #7–9 without a new reason to re-raise them. Two fixes remain incomplete, and three new flaws need changes:

- **Round 1 #4 — the dropped-part warning can be bypassed.** The plan puts it in vehicle notes, but the character page offers “Buy at creation” from a name-only garage list and does not show those notes before purchase. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:40), [purchase UI](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/client/src/pages/Character.svelte:1123)  
  Fix: Show the dropped-part warning in both garage purchase flows before the Buy action.

- **Round 1 #6 — garage purchases still lose catalog provenance.** The proposed export reads a bought snapshot’s `catalogId`, but garage purchase snapshots contain only `garageId` and a source actor; `garageOf` does not pass the body’s `catalogId` into either. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:51), [garage source](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/library.mjs:139), [snapshot](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/creation.mjs:384)  
  Fix: Carry the garage body’s `catalogId` into purchase snapshots and pass it to every vehicle export.

- **New — clamping mod ratings can silently lower a vehicle’s price.** The plan clamps an imported rating to 1–20 before `addDesignMod`, which prices the clamped rating; a file rated above 20 could become a cheaper vehicle without a refusal or dropped-part warning. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:27), [operation](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/vehicle.mjs:197)  
  Fix: Refuse out-of-range or invalid imported mod ratings instead of clamping them.

- **New — effect values bypass NPC stat bounds.** The revision limits an effect value’s length but not its magnitude; an allowed ADD change of `"1000000000"` makes `npcView` derive Body 1,000,000,003 despite the attribute bounds. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:70), [effect rules](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/npc-rules.mjs:65)  
  Fix: Bound the effective values after applying supported transfer effects and refuse values outside the import limits.

- **New — actor-level NPC effects are omitted.** The plan preserves item effects only, while `blankBody` has no actor effects and `npcView` reads effects only from items; a Foundry NPC with an actor-level effect would import with changed stats. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:67), [NPC body and view](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:69)  
  Fix: Preserve and account for validated actor-level effects, or refuse NPCs that contain them.

VERDICT: REVISE
### Claude's response (round 2)
Accepted #2 (catalogId carried into garage purchase snapshots), #3 (out-of-range ratings refuse), #4 (prepared numbers bounded after effects), #5 (actor effects with changes refuse; statuses dropped). Rejected #1: a vehicle with left-out parts holds none of them and is priced for exactly what it holds, so buying it is correct, not a bypass; the note only says what to add in Foundry.

## Round 3 — Codex
Round 2’s #3 and #5 are fixed: invalid mod ratings now refuse import, and NPCs with actor-level effects that change values also refuse import. Three flaws remain:

1. **The rejection of #1 is unsound.** The [plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:40) drops unnamed parts and puts the warning in vehicle notes, but [Buy at creation](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/client/src/pages/Character.svelte:1123) is available from a name-only list. Correct pricing does not tell the buyer which parts were omitted. **Fix:** Show the dropped-part warning before both garage Buy actions.

2. **#2 is only partly fixed.** The [plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:51) adds `catalogId` to `buyGarageVehicle` snapshots, but the separate [play purchase path](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/creation.mjs:697) uses `buyVehicle` and also creates a snapshot without it. **Fix:** Carry `catalogId` into both garage purchase snapshot paths and pass it to vehicle export.

3. **The #4 edit adds an overstrict bound.** The [plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:67) refuses any derived pool above 99. Yet the [NPC operations](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:155) allow Quickness, Intelligence, and Willpower of 99; [derivation](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/npc-rules.mjs:90) then gives that valid NPC a Combat Pool of 148, so its own export cannot reimport. **Fix:** Bound post-effect source fields to their operation limits and check derived values for finiteness, without capping legitimate derived totals at 99.

VERDICT: REVISE
### Claude's response (round 3)
All 3 accepted: #1 importDropped kept on the body and shown beside both garage Buy places; #2 catalogId in both snapshot paths; #3 post-effect source values bounded by the op limits, derived totals only checked for finiteness.

## Round 4 — Codex
Round 3 #1 is fixed: the plan carries `importDropped` into the library summary and places the warning before both garage Buy actions in [Character.svelte](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/client/src/pages/Character.svelte:611). #2 is fixed: it names `garageOf` and both snapshot operations, including the separate in-play `buyVehicle` path in [creation.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/creation.mjs:697). #3 removes the invalid cap on derived pools, but its post-effect check is still incomplete.

1. **A large negative initiative effect can pass the proposed bounds.** The [plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-import-vehicles-npcs.md:73) bounds post-effect initiative dice but omits `initiative.mod`. An item ADD effect of `-1000000000` changes that modifier in [npcWithEffects](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/npc-rules.mjs:71), while [npcDerived](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/npc-rules.mjs:98) clamps the displayed dice to 1, which is finite and within 0–10. **Fix:** Bound the post-effect `initiative.mod` and check `dice + mod` before the derivation clamps it.

VERDICT: REVISE
### Claude's response (round 4) — final
Accepted: post-effect initiative.mod bounded −99…99, checked before npcDerived clamps. All other findings fixed (Codex confirmed r3 #1-#3). Plan accepted by Claude as arbiter; the code review follows.

# Code review

## Code round 1 — Codex
**Revision needed.** The new import tests pass, but these inputs still produce results that conflict with the approved plan:

- **A catalogued vehicle part can be omitted and the vehicle becomes cheaper.** Remove `flags.sr2e.designMod` from Berserker’s “Standard Vehicle Armor” item. [vehicleFromFoundry](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/vehicle.mjs:319) accepts the file, lists the armor as dropped, and produces a buyable vehicle priced at **1,432,150¥ instead of 1,657,150¥**. The plan permits dropping parts the catalog cannot name; this part has a catalog ID.

- **NPC attribute totals can exceed the stated bound.** Set `system.body.base = 99` and `system.body.mod = 99` in an otherwise valid NPC export. [checkSystem](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:294) accepts both fields separately and the import succeeds, although the resulting Body is 198. The plan requires the combined value, including after effects, to be 1–99.

- **A malformed effect produces a server error instead of a refusal.** Give an NPC item an effect with no `changes` field and `system.changes` set to an object. [checkItem](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:327) accepts it; `npcWithEffects` then throws `TypeError: object is not iterable`. [importActor](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/library.mjs:236) converts only `Refusal` into a 422 response.

- **NPC item ratings and image paths bypass the planned checks.** An item with `system.rating: "999"` is stored unchanged because [checkItem](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:325) checks ratings only when they are numbers. An actor image of `" javascript:alert(1)"` is also retained by [safeImg](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/npc.mjs:321), despite the plan’s scheme restriction. I did not establish script execution from that image path.

- **Library listing reads full vehicle bodies.** [listDocuments](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/library.mjs:341) fetches and decodes every vehicle body on a page just to return `importDropped`. At the allowed 100 documents and 2 MiB per body, one list request can transfer and parse roughly 200 MiB.

VERDICT: REVISE
### Claude's response (code round 1)
Fixed #1 (a catalogued item with no place now refuses, never dropped), #2 (attribute base+mod 1–99, before and after effects), #3 (effect changes read where npcWithEffects reads them, e.system.changes too), #4 (any non-null rating must be a whole number 0–99; image paths with surrounding spaces or control characters refused). Each has a test. Rejected #5: a vehicle body is bounded by 30 catalog items (largest item ~2 KB; Berserker's whole body is 22 KB) plus 20,000 characters of notes, so a 100-vehicle page is a few MB at most, not 200 MiB; a separate column would need a migration for one warning line.

## Code round 2 — Codex
Round 1 findings #2–#4 are fixed: attribute totals are checked before and after item effects; malformed effect changes receive a refusal; and non-null ratings and image paths receive the stated checks. The import tests pass. The rejection of #5 is sound for vehicle bodies built through these operations: the 2 MiB document limit is broader than the vehicle’s item and notes limits.

1. **#1 remains:** In the Berserker fixture, remove `catalogId` from “Remote Turret (Small)” but leave the mounted “Ares Vanquisher Minigun” catalogued. [vehicleFromFoundry](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/vehicle.mjs:344) accepts the file, drops both parts, and produces a vehicle priced at **1,424,650¥**. **Fix:** Refuse a catalogued mounted weapon when its referenced mount was dropped.

VERDICT: REVISE
### Claude's response (code round 2)
Fixed: a mounted weapon whose mount was left out now goes through leave(), so a catalogued weapon refuses (test added). An uncatalogued weapon on an uncatalogued mount is still listed as left out.

## Code round 3 — Codex
None. Removing the Remote Turret’s `catalogId` while leaving the Ares Vanquisher Minigun catalogued now makes the weapon reach `leave()`, which refuses the import. An uncatalogued weapon is listed as dropped, and the later item pass excludes mounted weapons, so the change does not drop it twice. Both new test cases pass; I found no bug introduced by this fix.

VERDICT: APPROVED