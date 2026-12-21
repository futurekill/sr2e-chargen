# Plan: a printable vehicle sheet
_Round 2 — revised after Codex plan review r2 (2026-12-21)_

## Goal
A garage vehicle (catalog or Workshop design) prints a PDF sheet from its page, as a character prints its sheet: the
stats as they are in play (mods applied), a damage monitor to pencil in, the weapons on their mounts, the mods, the
cargo, the price and the notes. Today a vehicle prints only as one stat row on its owner's character sheet.

## Approach
1. **Route.** `GET /api/documents/:id/sheet.pdf` also takes a `vehicle` document (today: 409 "Only a character has a
   sheet"). Same rate limit, same render queue, same query (`paper`, `font`, `style`, `t`). The vehicle branch:
   - reads the document with `getDocument(…, { usedBy: false })` (a new option: the print needs no scan of the
     owner's characters; r1 #4);
   - does NOT read a portrait, linked vehicles or book texts;
   - a designed vehicle with no design tables loaded → 503 `{ code: "no-tables" }`, "The design tables aren't loaded:
     try again later." (r1 #3), never a generic failure;
   - computes ONE design result, on the main thread: `const r = designed ? designResult(body, tables) : null`, and
     `vehiclePrice(body, tables, r)` (a new optional 3rd argument: reuse `r`, no second engine run; r1 #2). The
     chassis and power plant NAMES are resolved here from `tables` (r1 #1). All of it goes in
     `body._sheet = { price, design: r && { stats, budgets, problems, valid }, chassis, plant }` (read now, never
     stored, like `_linked` and `_texts`).
   - Rejected from r1 #2: running the engine inside the worker. The worker has no catalog, the design tables are
     large to send per print, and the main thread already runs `designResult` on every vehicle op (bounded by
     `MAX_VEHICLE_ITEMS` = 30), so one more run per print is the same cost as one edit.
   NPCs still get 409.
2. **Worker.** `renderSheetPdf` passes `kind`; the worker builds `vehicleSheetModel(body)` instead of `sheetModel` and
   renders with `layout: "vehicle"`. Page cap, byte cap and errors exactly as the character sheet.
3. **Model** (`server/sheet/vehicle-model.mjs`, pure; every string through `plain()`):
   - `title`: name. `subtitle`: "Workshop design · <chassis> · <power plant>" or "Garage vehicle · <book cite>".
     Chassis and plant names come from `_sheet.design` / the stored design choices, not from tables in the worker.
   - `stats` rows `[stat, value]`, EFFECTIVE values (`effectiveOf`, the function the character sheet already uses —
     moved to a shared spot in model.mjs and exported): Handling (on/off road when both), Speed (stall/speed when a
     stall speed), Acceleration, Body, Armor, Signature (the effective value only: `effectiveOf` already adds the missile-mount signature, so nothing is added again; r1 #5),
     Autonav, Pilot, Sensor, Cargo (designed: "used of total CF" from `design.budgets`), Load (same), Seating,
     Entry points, Fuel (type, size unit), Economy. A stat is printed only when its STORED field exists on
     `actor.system` (before `effectiveOf`): a blank design stores none, so it prints no stat rows, never an invented
     Body 0 (r2 #1).
   - `monitor`: `{ boxes: system.conditionMonitor?.max || 10, filled: clamp(value, 0, boxes) }`; the levels marked at
     1/3/6/10 (L/M/S/D), the core book's "standard Condition Monitor" (SR2 p.109, PDF 110).
   - `damageMods`: the p.109 VEHICLE DAMAGE MODIFIERS table, verified on the page render: Light +1 TN, −1 Init, no
     speed change; Moderate +2, −2, 75%; Serious +3, −3, 50%. The book's table has no Destroyed row; the text names
     Destroyed as the fourth Condition Level, so the sheet adds one line under the table, "D = Destroyed (p.109)",
     and prints no invented modifiers for it (r1 #8, partly: the Foundry config's "speed 0" row is the system's
     reading, not the book's table).
   - `weapons` rows `[weapon, mount, damage · mode · ammo, source]`: designed → the mount is the mod the weapon's
     `mountId` names; catalog → `flags.sr2e.mount` ("hardpoint"/"firmpoint"). Damage etc. via the existing
     `weaponFields`. A conversion kit (`kitFor`) prints in its weapon's mount cell ("… + Firearm Conversion Kit"),
     not as a mod row.
   - `mods` rows `[mod, rating, choice, source]` (designed only): design mods without `kitFor`.
   - `cargo` rows `[item, quantity, cost, source]`.
   - `price` rows: as the Vehicle page's Price box (same labels and the same `vehiclePrice` numbers); "Unfinished" for
     an invalid design, "Restricted" for a catalog vehicle with no price.
   - `problems`: an unfinished design's problem list (`design.problems`, msg + page), so a print never looks finished.
   - `notes`: the catalog's own text first, `htmlText(actor.system.notes)` (a catalog vehicle keeps its book notes
     there, e.g. the Citymaster's "Speed 30/120 m/CT (cruising/maximum…)"; r2 #2), then `plain(body.notes)` (keeps
     the import's "Not imported from Foundry: …" line), joined by a blank line.
   - `legend`: `legendOf` over the rows' last cells (the existing function takes the model's row arrays; the vehicle
     model passes its weapons, mods and cargo in the `gear`/`cyberware`-style slots it reads — or `legendOf` gets a
     generic `rows` list; the smaller diff wins).
4. **Renderer.** `layout: "vehicle"` in `renderSheet`, beside `"strips"`, drawn before any character setup (as
   strips are). Fixed top, measured before drawing (r1 #7): H1 title (18 pt, shrinks to 11 toward 2 lines, then wraps; code r1 #3),
   subtitle, then the Damage monitor (ONE row of 10 pencil boxes with L/M/S/D marks, the character monitor's box
   drawing extracted into a helper both call) beside the damage-modifier table (4 short fixed rows). The top's height
   is computed exactly (title lines + subtitle lines + monitor + table); if it passes BOTTOM the print is refused
   with "This vehicle's name is too long to print. Shorten it." (the character sheet's header rule). EVERYTHING else
   flows through the existing `finish()`, which already continues every table's `rest` onto new pages: "Not
   finished" (the problems, first, so a print never looks finished), Stats, Weapons, Mods, Cargo, Price, Notes,
   footer + legend. `bar()`/`table()` draw every style's bars and faces. For the Record style the vehicle layout
   uses only its bar look: `drawRecord` is not called and the footer's Record pages 1–2 legend placement is gated
   on the character layout (r1 #6).
5. **Client.** `Vehicle.svelte` Export box: "Print sheet" link (`/api/documents/:id/sheet.pdf?style=…&paper=…&font=…`)
   using the SAME localStorage prefs the character page sets (`sheet.styleChoice`, `sheet.paper`, `sheet.fontChoice`),
   `onclick={fresh}`, `target="_blank" rel="noopener"`. No pickers on the vehicle page (they live on the character page).
6. **Tests** (`test/vehicle-sheet.test.mjs`).
   - Model: the Berserker fixture (imported via `vehicleFromFoundry`): effective stats, 13 mod rows, 2 weapons with
     their mounts, the kit in the LMG's mount cell, price 1,657,150¥, monitor 10/0; a catalog vehicle (hardpoint /
     firmpoint mounts, cargo, missing optional fields left out); a blank Workshop design (no chassis: ZERO stat rows, the
     problems printed, "Unfinished"); the Citymaster's notes carry "30/120"; a designed vehicle with no tables → the route's 503.
   - Fit, for every style × paper × font (as test/sheet.test.mjs does for characters): Berserker; the catalog
     vehicle; the blank design; a valid maximum vehicle (30 items: mods + weapons + cargo, long names, 20,000
     characters of notes, Greek/Cyrillic text). Each: every model string placed exactly (cells), nothing outside the
     safe area or past BOTTOM, nothing overlapping. A synthetic model with 80 cargo rows (renderer only, beyond the
     app's 30-item limit; r1 #9) continues onto later pages with every row placed.
   - Route: vehicle → 200 PDF; NPC → 409; another user's vehicle → 404; designed vehicle without tables → 503.
7. **Docs.** CHANGELOG Unreleased (Added), README (Printing), help `sections.js` (garage/workshop step), QA-PLAN
   ("Vehicle sheet"), a11y run.

## Key decisions & tradeoffs
- **Same URL, not a new route.** `sheet.pdf` already has the limit, queue, query schema and headers; a kind branch is
  less code than a second route. Cost: the route handler grows a branch.
- **Design result computed on the main thread**, passed into the worker. The worker has no catalog; the design tables
  are large. `designResult` already runs on every vehicle op on the main thread, so it is cheap and bounded
  (`MAX_VEHICLE_ITEMS`).
- **One vehicle layout**, styled by the chosen style's bars; no Fohawk header band or Record fixed grid for vehicles.
- **No Design Points line list** on the sheet: it is for building, not for play (it stays on the Workshop page).
- **No vehicle art.** Catalog/chassis art is a Foundry path, not a stored upload; the sheet prints no image.
- **Monitor boxes = `conditionMonitor.max` or 10.** The core book gives vehicles the standard 10-box monitor; Rigger 2
  damage rules don't change the box count.

## Risks / open questions
- A catalog vehicle body may lack fields (no `conditionMonitor`, no `sensor`): every stat is optional.
- `legendOf` reads fixed model keys; feeding it vehicle rows must not print a wrong code.
- The vehicle body is user-editable only through ops, but an imported vehicle's names come from the catalog and the
  file's notes: all through `plain()`; the fonts' missing-glyph error applies (an emoji in notes refuses the print,
  as for characters — acceptable? the character sheet does the same).

## Out of scope
- Printing a vehicle from the Library's strip print or with a character.
- A vehicle "card" (one-page fit check).
- Design Points breakdown, vehicle art, per-weapon range tables beyond `weaponFields`.
- Foundry-side vehicle sheet changes.
