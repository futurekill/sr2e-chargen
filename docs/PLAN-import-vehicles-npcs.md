# Plan: import vehicles and NPCs from Foundry
_Round 4 — final (2026-12-21)_

## Goal
User: "Do you want me to add a vehicle import to the chargen, so that a Foundry vehicle file like Berserker can go
straight into your garage?" → "Yes. Should probably add NPC import as well I guess."

Today the Library's **Import a character from Foundry…** takes only a character actor JSON (PLAN-M7,
`fromFoundryActor`). Add the other two library kinds: a Foundry **vehicle** actor JSON becomes a Garage vehicle, a
Foundry **NPC** actor JSON becomes an NPC document. One button, the file's `type` picks the route.

## Approach

### 1. Shared checks (shared/foundry.mjs)
Factor the envelope checks `fromFoundryActor` already makes into one `checkEnvelope(json, type, pinnedVersion)`:
object, no `__proto__`/`constructor`/`prototype` keys at any depth (≤ 40), `type` as expected, `_stats.systemId`
"sr2e" when present, `_stats.systemVersion` present and not newer than the pin. Character import keeps its messages.

### 2. Vehicle import: `vehicleFromFoundry(json, { lookup, tables, pinnedVersion })` (shared/vehicle.mjs)
**Rebuilt, never copied (trust boundary):** a garage vehicle can be bought for a character at creation, and its
price is `vehiclePrice(body)`, computed from the items' systems. A file's `system.cost`, mod DP or weapon prices
can be edited, so the import REPLAYS the vehicle through the app's own operations from catalog entries; nothing in
the file's item `system` reaches the body. Three cases:
- **Designed** (`system.design.version === 2` with `choices`): `newDesignedVehicle(tables, name)` →
  `setDesign(choices)` (checkChoices and the gmDP refusal apply) → for each item with `flags.sr2e.designMod` and a
  `flags.sr2e.catalogId`, except conversion kits (`flags.sr2e.kitFor`: re-added by their weapon), in file order:
  `addDesignMod(catalogId, rating = system.rating)` — a rating that is not a whole number 1–20 refuses the import, never clamped (r2 #3), recording old item id → new item id → for each
  weapon with `flags.sr2e.mountId`: `mountDesignWeapon(catalogId, mountId = the mapped new id)`. Cargo
  (`flags.sr2e.cargo`) → `addGear(catalogId, quantity)`.
  - **Order-free (r1 #3):** `setDesign` first WITHOUT `dbwSplit`; then the mods in passes: each pass tries every mod
    not yet added, and the passes repeat while one succeeds (a mod needing Sensors or a remote interface lands in a
    later pass); then the weapons; then `setDesign` with the full choices.
  - **Ids (r1 #9):** every item `_id` must be a unique Foundry id (16 letters/digits) and every weapon's `mountId` must
    name a design mod in the file, else the import is refused ("…its mount links are broken").
- **Catalog** (no design; `flags.sr2e.catalogId` names a catalog vehicle, else `_stats.compendiumSource` matches a
  catalog vehicle's uuid): `newVehicle(entry, name)` → `mountWeapon(catalogId, kind = flags.sr2e.mount)` for mounted
  weapons → `addGear` for cargo.
- **Neither**: refused — "This vehicle isn't from the app's catalog or the Rigger 2 Workshop, so its price can't be
  checked. Build it in the Workshop."
- **Left out = only what the app can't name (r1 #4):** an item with no `flags.sr2e.catalogId`, or one this catalog
  doesn't hold (e.g. Berserker's five after-build customizations), is left out, never copied. Its name goes in
  `dropped` and in the notes, first paragraph: "Not imported from Foundry: …. The app has no after-build
  customizations; add them in Foundry." (the vehicle page shows the notes, so the warning is on the destination page
  for as long as the user keeps it). An item the catalog DOES hold whose op still refuses after the passes refuses
  the whole import with that op's message, so the app never silently stores a different, cheaper vehicle. The
  final `designResult(b).valid` must be true, else refused with its first problem.
  **Before buying (r3 #1):** the body also keeps `importDropped: [names]` (optional; no schema bump, read as empty
  when missing). The library summary of a vehicle carries it, and both garage purchase places on the character page
  (Buy at creation, and buying in play) show "Left out when imported from Foundry: …" under the vehicle's name,
  before its Buy button. Editing the vehicle never clears it; the user can delete the note paragraph only.
- **Name and notes:** name from the file (cleanName, 1–120); notes = `htmlText` of `system.notes`, ≤ 20,000 chars.
  A catalog vehicle's actor starts with the catalog's own `system.notes` and the export appends the user's after it
  (vehicleActor), so when the file's notes start with the catalog source's notes, that prefix is removed first (r1 #5);
  a designed vehicle's rebuilt actor has no notes of its own.
- **Export side (r1 #6):** `vehicleToFoundry(source, version, catalogId)` writes `flags.sr2e.catalogId` on the actor
  whenever a catalog id is known: the garage export (body.catalogId) AND a character's bought vehicle. A garage
  purchase snapshot doesn't carry it today (r2 #2, r3 #2): `garageOf` passes the body's `catalogId`, and BOTH snapshot
  paths store it (`buyGarageVehicle` at creation and `buyVehicle` with a `garageId` in play:
  `{ garageId, catalogId, source, cost }`), so the character's vehicle export writes it too. Foundry keeps actor flags, so a re-import finds the catalog entry without `compendiumSource`.
- Item cap: the file may hold at most `MAX_VEHICLE_ITEMS` × 2 items (a guard before replay); the replay's own caps
  apply.

### 3. NPC import: `npcFromFoundry(json, { pinnedVersion })` (shared/npc.mjs)
NPCs carry no money (no purchase reads them), so the file's data is kept, bounded like the NPC ops and like the
character import's items:
- `type === "npc"`; `blankBody(name)`; `actor.system = filled(system)` with every field npcView/npcDerived reads
  bounded as the reducer bounds it (r1 #1, #8): attribute `base` integer 1–99 and `mod` integer −99…99; reaction and
  initiative `mod` −99…99, initiative `dice` 0–10; armor ballistic/impact 0–99; combatPoolBonus −99…99; essence
  value/max and bodyIndex value numbers 0–99; magic value/max 0–99, type from MAGIC_TYPES, tradition from TRADITIONS,
  totem a string ≤ 60; `dicePools.*.value/max` integers 0–99; race from `RACE_KEYS`; professionalRating and
  threatRating in the ops' bounds; nuyen 0–1e9; biography a string ≤ 100,000. Other system fields are kept as Foundry
  stored them (nothing in the app reads them). Then `npcView(body)` and the strip model run once; a throw refuses,
  and so does (r2 #4, r3 #3) any attribute, reaction or armor value AFTER the items' transfer effects outside the
  operations' limits (attributes 1–99 base+mod, reaction −99…198, armor 0–99, initiative dice 0–10 and initiative mod −99…99, checked before npcDerived clamps the dice; r4 #1), or any derived
  number (pools, initiative, threat) that isn't a finite number. Derived totals themselves aren't capped: a valid NPC
  with Quickness, Intelligence and Willpower 99 has Combat Pool 148 and must re-import.
- Items: ≤ `MAX_NPC_ITEMS`; each well-formed (type, name ≤ 200, system object), ratings whole 0–99 where present,
  armor items' ballistic/impact 0–99 (worn armor feeds npcDerived). **Ids kept** (r1 #2), as the character import
  keeps them: each must be a unique Foundry id, so item references (a focus's bound spell) still resolve; `nextItem`
  starts past the highest `gn…` id in the file so later `addItem` never collides. **Effects kept** (r1 #2): npcView
  applies items' transfer effects; each effect must be an object whose `changes` is an array of
  `{ key: string ≤ 200, mode: integer 0–5, value: string|number ≤ 200 chars }` (no bad keys), ≤ 20 effects an item.
  **Actor-level effects (r2 #5):** the NPC body keeps none and npcView reads only item effects, so an actor effect
  with any `changes` refuses the import ("… has an effect on the actor itself; move it to an item or remove it in
  Foundry"); actor effects with no changes (status markers) are dropped.
- `source = null` (an imported NPC is the GM's own, like a blank one); `notes = ""` (the biography already holds the
  text npcActor appended), so a round trip export → import → export gives the same biography.
- `img` and `prototypeToken` (r1 #7, partly): kept only as `{ name, texture: { src }, width, height, lockRotation,
  actorLink }`; every image path a string ≤ 500 that is a relative path or an `https:` URL (no `javascript:`/`data:`),
  else the default image. Biography HTML is kept as Foundry stored it: the app never renders it as HTML (sheets and
  strips flatten it with htmlText; the client escapes everything), and it goes back only to the Foundry it came from.

### 4. Routes, storage, client
- `POST /documents/vehicles/import` and `POST /documents/npcs/import`, built like `/characters/import`: same BIG body
  limit, idempotency key, fingerprint by the file's sha256, quota `charge(docs: 1)`, `MAX_BODY_BYTES`, the stored
  revision "imported from Foundry". The vehicle answer carries `dropped`.
- Library: the button becomes **Import from Foundry…** (character, vehicle or NPC); the client reads the file's
  `type` and posts to the matching route; any other type: "Only a character, a vehicle or an NPC actor can be
  imported." It then opens the new document, as today; a vehicle's left-out parts are in its notes (r1 #4).
- No schema version change: the bodies are the ordinary garage/NPC bodies.

### 5. Tests
- Berserker fixture (`test/fixtures/foundry-vehicle-berserker.json`, the real file): imports as a designed vehicle;
  `designResult` stats and `vehiclePrice` equal the original rig's (1,657,150¥); the 5 customizations are `dropped`
  and named in the notes; the conversion kit appears once; mount links point at the new ids.
- Tampering: Berserker with every item `system.cost`/`dp` set to 0 and `system.cost` 0 → the same price.
- Order: Berserker with its items reversed → the same body (mods and mounts land in later passes).
- Broken links: a duplicate item id, a weapon `mountId` naming nothing → refused. A catalogued mod that can't go on
  the design → refused with the op's message (never dropped).
- Notes: a catalog vehicle with notes, exported then imported twice → the catalog notes appear once.
- A catalog vehicle exported by the app re-imports to the same body price and mounts; one with only
  `compendiumSource` too; an unknown vehicle is refused; a design with gmDP is refused; a newer system version
  refused; a 61-item file refused.
- NPC: an app NPC exported (npcActor) and re-imported gives the same `npcView` numbers and biography (no doubled
  notes); an NPC with an item transfer effect keeps its effect numbers; a focus's bound-spell id still resolves;
  each bound refused with its message (incl. a negative attribute mod accepted); bad keys refused; a `javascript:`
  image replaced by the default; a later addItem gets a fresh id.
- Routes (library.test.mjs): both imports store a document of the right kind, are idempotent per key, charge the
  quota, refuse another type ("Only a vehicle…"), and the vehicle answer carries `dropped`.
- `npm run a11y` (the Library button changes).

### 6. Docs
CHANGELOG (Unreleased, Added), README (Library import), QA-PLAN section, in-app help (Library), RULINGS? none
(no rule decided). Release chargen 1.19.0.

## Key decisions & tradeoffs
1. **Vehicles rebuilt from the catalog** (not copied): an edited file can't make a cheap vehicle to buy at
   creation. Cost: anything the app can't build (customizations, sourcebook-only parts the catalog lacks) is left out
   and listed. Alternative (copy and mark "imported, can't be bought") keeps everything but adds a new body state
   every buy/link path must check.
2. **NPCs copied** (bounded): no money depends on them, and the NPC body is the Foundry actor already.
3. **One button** keyed on the file's `type`, not three buttons.
4. **Dropped parts reported, not refused**: Berserker's goal is to land in the garage; its customizations can't
   exist in the app anyway.

## Risks / open questions
- A design saved by a newer Foundry Workshop with choice keys the app doesn't know: checkChoices refuses it (fine:
  "newer than this app" message covers the version; same version = same keys).
- Mod ratings: an unrated mod's rating is ignored by addDesignMod (it uses the printed one).
- Replay cost: passes are at most (mods count) rounds of ≤ 30 mods, each op rebuilding the design: well under a
  second for 30 items (measured in the tests).

## Out of scope
- After-build customizations in the app (Workshop has none).
- Importing a character actor as an NPC, or an NPC as a character.
- Sourcebook catalog vehicles (newVehicle is core-only today): such a file is refused unless it is a design.
