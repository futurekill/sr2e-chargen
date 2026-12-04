# Plan: other books' weapons and missile mounts on a design (Vehicle Workshop part 3b)
_Round 3 — revised after Codex r3; APPROVED by Codex r4 (2026-12-03)_

## Goal
Finish the two items part 3 (docs/PLAN-workshop-mounts.md) left out:
1. Weapons from the other sourcebooks (Street Samurai Catalog, Fields of Fire, Corporate Security Handbook,
   Cyberpirates, Neo-Anarchists' Guide) go on a design's Rigger 2 mounts by the same rules as core weapons.
2. A design can install External and Internal Missile/Rocket Mounts (R2 p.133) and load missiles and rockets on them,
   priced, counted against Load / CF / capacity, and exported so Foundry can launch them.
And fix one gap in the shipped part 3 that p.131 prints: a design with weapon mounts takes the security- or
military-grade Mark-Up multiplier. (External fixed mounts' −1 Signature each is ALREADY modelled: the two pack mods
carry `effects.signature: "-1"`, applied per item like every mod effect — Codex r2 #1.)

## Rules (rendered R2 pages 131–135 at 110 dpi, read 2026-12-03)
- p.131 Vehicle Weapon Mounts: "If players or gamemasters incorporate weapon mounts during vehicle design, the vehicle
  receives the additional Mark-Up Factor multiplier for security- or military-grade vehicles."
- p.131 kits: "required for mounting any personal firearm, from pistols to man-portable heavy weapons, to fixed mounts
  or turrets"; NOT for "weapons specifically designed to be mounted on vehicles, such as the water cannon from SRII,
  the Ares Firelance vehicle laser from Fields of Fire, or any of the vehicle weapons from this sourcebook".
- p.131 Fixed Mounts: "External fixed mounts are easily seen … Consequently, external mounts decrease a vehicle's
  Signature by 1." Design cost External Firmpoint 10, Internal Firmpoint 20 (p.131); CF External Firmpoint 0.5,
  Internal Firmpoint 3; Load "10 kg, plus weapon's weight (all cases)" (p.132).
- p.133 External Missile and Rocket Mounts: "missiles and rockets use slightly different rules for fixed weapon
  mounts. Though every missile and rocket firing system takes up one firmpoint, the number and types … vary". Ground
  vehicles: roof racks; "Civilian vehicles armed in this manner must also have roll bars"; the vehicle "may carry a
  number of missiles or rockets equal to its Body Rating in this manner"; no armor; "reduce the Signature of the vehicle
  by 1, regardless of the number of missiles or rockets mounted". Aircraft and helicopters: "a number of external
  mounts equal to its Body Rating. Every two external mounts installed on an aircraft reduce its Signature by 1. Each
  aircraft mount may carry up to 300 kilograms of missiles or rockets." All cases: no more than Load allows.
- p.133 Internal Missile and Rocket Mounts: no Signature decrease, armor protects; "takes up one firmpoint"; "For every
  3 CF, a vehicle can carry 2 missiles or rockets. The mounting actuators consume an additional 2 CF." Arming/stowing
  (play). "An aircraft or helicopter can carry a number of internal mounts equal to half its Body Rating."
- The missile-mount sections print NO Design or Customization Specifications of their own.
- p.135 Weapon Values Table rows that name other books' weapons: Vindicator Minigun 2 (SSC), Vehicle Laser 3 (the FF
  FireLance), Ballista Missile System 4 (FF), Mortar 4 (FF M-12). Outlaw Missile System 5 and Microwave Designator 1
  have no launcher/designator item in any pack (nothing to class).

## Approach

### 0. System (sr2e-foundryvtt, one minor release) — `module/rules/vehicle-mounts-r2.mjs`
1. New classes in `WEAPON_CLASSES` (pinned to p.131/p.135 in the vitest):
   - `vindicator` { hardpoint, wv 2, kit heavy, mph true } — a personal heavy weapon (SSC p.58), table row 2.
   - `vehicleLaser` { hardpoint, wv 3, kit null, mph false } — the FireLance, named by p.131 as needing no kit.
   - `manPortableLaser` { hardpoint, wv null, kit heavy, mph true } — Ares MP Laser (SSC p.54), MP Laser III (FF p.49):
     man-portable heavy weapons; not on the Weapon Values Table → no turret (same rule as pistols/shotguns).
   - `ballista` { hardpoint, wv 4, kit heavy, mph true } — FF p.42 shoulder/balanced launcher.
   - `mortar` { hardpoint, wv 4, kit heavy, mph true } — FF p.44 M-12 man-portable mortar.
   - `grenadeLauncher` { firmpoint, wv null, kit by size (see 2) } — FF MGL-12 / Mini-6: small arms (Firearms skill).
2. `WEAPON_CLASS` rows for every firearm / heavy weapon in ssc-weapons, ff-weapons, csh-weapons, cp-weapons,
   na-weapons (full source keys `sr2e-street-samurai-catalog.ssc-weapons.<id>` etc.), classed from each entry's book
   section and notes (listed in the vitest with the page):
   - pistol: every hold-out / light / heavy pistol, machine pistols printed in the SSC pistol pages (Crusader MP p.16,
     Black Scorpion p.21), tasers (Yamaha Pulsar), needlers, the Gyrojet Pistol, Narcoject Pistol, SuperSquirt II
     ("light pistol"), Hatamoto II (a pistol firing shotgun rounds), Bracer, Gun Cane; the Mini-6 grenade launcher
     ("pistol-style") takes the Pistol kit as class `grenadeLauncher` with kit pistol.
   - smg: SSC/FF SMGs, Steyr AUG-CSL SMG, Colt M24A3 Water Carbine ("SMG").
   - rifle: assault / sport / sniper rifles (incl. Barret 121, Walther MA-2100, Alpha Combat Gun, HV Assault Rifle,
     Steyr AUG-CSL Assault Rifle and Carbine, Ares Cascade Rifle, ELD-AR, Narcoject Rifle). MGL-12 (bull-pup) =
     `grenadeLauncher` with the Rifle/Shotgun/LMG kit.
   - shotgun: SPAS-22, Remington 990, Mossberg CMDT / SM-CMDT.
   - lmg: Ares MP-LMG, Ares HV MP-LMG ("works as a personal or mounted weapon"), Steyr AUG-CSL LMG.
   - mmg: FN MAG-5. hmg: Stoner-Ares M107. assaultCannon: the SSC Panther.
   - missileLauncher (AVM/AVR, wv 2): FF Great Dragon ATGM (tripod-mounted reusable anti-tank launcher).
   - Net guns (SSC Large/Medium, CSH FAB-NG Large/Standard): personal firearms with no class printed anywhere →
     RULING: shotgun-class (Rifle/Shotgun/LMG kit, no turret value), the nearest printed category for a shoulder-fired
     non-rifle; listed on the wiki Rulings page.
   Two pack sets beside it, so the vitest can demand every firearm/heavy weapon of those five packs is in exactly one:
   - `NOT_MOUNTABLE` gains: disposable launchers (FF M79B1 LAW, Arbelast II MAW — single-shot, thrown away), the SSC SAM
     (a missile: launcher ammunition; it goes on a missile mount instead, step 3), every melee / projectile / grenade
     item is outside the test's scope (not firearm/heavy) — the Cyberpirates Harpoon Gun (projectile; "the cost
     includes a basic pintle mount") stays a cargo item, out of scope.
3. Missile/rocket mounts:
   - `R2_MOUNTS` gains the two pack mods as `kind: "missile"`, `{ external: bool, point: "firmpoint", kit: false }`.
   - `MISSILE_PAYLOADS`: the missile and rocket items by source key — core Anti-Personnel / Anti-Vehicle / High-Explosive
     Missile and Rocket (6), SSC SAM, R2 AIM-11R, Jabberwocky Jammer Missile and Rocket, the three Outlaw missiles,
     Silencer AARM, Vogeljäger, Zapper. NOT the R2 mines (RASCAM, Trapdoor: not "missiles or rockets") and NOT launchers.
     A vitest pins it by explicit identity (each key → its pack name), and checks every pack weapon with `ammo.type`
     "missile"/"rocket" is in exactly one of MISSILE_PAYLOADS / WEAPON_CLASS (the launchers: core Missile/Rocket
     Launcher, Vehicle Launcher, R2 Man-Portable Missile Launcher) / an explicit exclusion (mines) — Codex r1 #4.
   - `fitProblem(mount, cls, others)` gets a payload argument path: a missile mount takes ONLY a payload (a gun → "a
     missile mount carries missiles and rockets, not guns"); a payload goes ONLY on a missile mount.
   - Capacity, in `mountProblems(items, { category, body, cf })` (new optional context; omitted → capacity checks are
     skipped, so existing callers don't break):
     - Aircraft vs ground comes from the vehicle TYPE (`vehicleTypeFor(chassis)` in design, `system.vehicleType` on an
       actor): aircraft = `aircraft`, `rotor`, `vectored_thrust` (zeppelins and blimps are `aircraft` there); every
       other type (ground, drone, boat, hovercraft) is ground — RULING for boats and hovercraft (p.133 names only
       ground vehicles and aircraft). Flying drones keep rotor/aircraft/vectored_thrust there (only ground chassis and
       walkers become "drone"), so they follow the aircraft rule.
     - ground:
       payloads on ALL external missile mounts together ≤ Body; a civilian design (no security/military multiplier)
       with an external missile mount needs a Roll Bars mod (`sr2e-rigger-2.r2-vehicle-mods.c43f2e1a876b6c1a`).
     - aircraft (fixedWing, rotor, vector): each external missile mount's payload weight ≤ 300 kg; internal missile
       mounts ≤ floor(Body / 2). (External mounts ≤ Body is already the engine's mount-points check: 1 point each.)
     - internal: the payload count sets the CF (below); no extra cap.
     - payload weight with no finite non-negative number → a problem (as fixed mounts today).
     - LIVE rounds only (Codex r1 #3): Foundry's launch spends `system.ammo.current` to 0 and keeps the item. A payload
       with `ammo.current` ≤ 0 is spent: it counts for nothing (capacity, Load, CF) and is never a problem; the owner
       may delete it or load a replacement item. In a design every payload is a fresh snapshot (current 1).
   - `mountUse(items, { category })` REPLACES `mountedWeaponLoad` as the one transient reading; its four callers
     (actor-data capacity, vehicle-workshop `result()`, the app's `designResult`, one Quench test) all move to it:
     `{ load, cf, signature }` —
     - load: weapon weights on fixed mounts (as now) + payload weights on missile mounts (p.133 "cannot carry more …
       than its Load Rating allows").
     - cf: "For every 3 CF, a VEHICLE can carry 2" (Codex r1 #2): `3 × ceil(N/2)` with N = live payloads on ALL
       internal missile mounts together; each mount's own CF is the 2 CF of its actuators (data, step 4).
     - signature: external MISSILE mounts only — −1 once on a ground vehicle, −floor(n/2) on an aircraft (p.133). Not
       expressible as a per-item effect, so the two missile-mount mods keep `effects: {}`; fixed mounts keep their
       existing per-item −1 effect and are NOT counted here. FACTORY mounts (`custom.state` "factory") and removed ones are
       excluded: a catalog vehicle's printed Signature already includes them (Codex r1 #7; same filter as
       `vehicleCapacity`).
     - It takes `{ vehicleType }` for the aircraft split.
4. Data (sr2e-rigger-2, hand-edited JSON + the generator's table edited to match, NOT re-run — the generator wipes art):
   - External Missile/Rocket Mount: designable, DP 10, CF 0.5, Load 10 kg (an external firmpoint's figures, p.131–132:
     RULING — "slightly different rules for fixed weapon mounts" + "takes up one firmpoint", and no specs of its own).
   - Internal Missile/Rocket Mount: designable, DP 20, CF 2 (actuators; the payload CF comes from `mountUse`), Load 10 kg.
   - Customization specs stay absent (out of scope: Foundry customization of these two is unchanged).
5. Engine `designVehicle(design, tables, { mods, weaponLoad, weaponCf = 0 })`: CF used + weaponCf, validated like
   `weaponLoad` (finite, ≥ 0). Default 0, so designs without missile mounts are unchanged.
   Missile-mount Signature is NOT an engine input (Codex r1 #1: `workshopUpdate` writes the engine's stats as the actor's BASE
   stats, so a design-time Signature change would be lost or doubled). Mount Signature is an EFFECT applied where
   every other mod effect is: the shared `vehicleEffective(sys, items, …)` (vehicle-workshop-rules.mjs) adds
   `mountUse(items, { vehicleType: sys.vehicleType }).signature` to its effective Signature (factory and removed
   mounts excluded, its `removed` map honoured). Its three callers — `VehicleData` (Foundry), the app's sheet model
   (`server/sheet/model.mjs`) and `Vehicle.svelte` — then all agree with no change of their own (Codex r3). The
   Workshop preview and the app's summary show "Signature N (M with mounts)" from the same function.
   The p.131 Mark-Up fix: a design whose DESIGN mods (`design: true` in `engineMods`; customizations never count —
   Codex r1 #6) include one with `mountPoints > 0` (every R2 mount, missile mounts included; `mountPoints` survives
   `engineMods`) and that has neither the `security` nor the `military` multiplier is a problem ("A design with weapon
   mounts takes the security- or military-grade Mark-Up multiplier", p.131): Save in Foundry and purchase in the app
   are refused until it is set. Existing armed designs become unfinished; the owner sets the multiplier and the price
   rises (×2–3 or ×3–5). The CHANGELOGs say so.
   `VehicleData`'s capacity reads `mountUse(items)` (load and cf) instead of `mountedWeaponLoad`.
6. The Foundry Workshop's `result()` passes the three numbers from the projected item set (as `weaponLoad` today), and
   `category` / `body` / the multipliers to `mountProblems`.

### 1. App (sr2e-chargen, one minor release)
0. Pin the new system release (content sync, as for every rules-code release: `content/sr2e-foundryvtt` and the
   rigger-2 content copy), and re-export `mountUse` (dropping `mountedWeaponLoad`) and `MISSILE_PAYLOADS` from
   `shared/rules.mjs` — Codex r2 #2.
1. The weapon picker loads weapons from every book the tables name (sr2, r2, ssc, ff, csh, cp, naw), keeps those with
   a class or a payload entry, and lists each mount's acceptable ones as now. A missile mount's picker lists payloads.
2. `mountDesignWeapon` accepts a payload on a missile mount (no kit); capacity problems come from `mountProblems` with
   the design's category, Body and multipliers, so the refusal message and the design result agree. One item per
   missile (Foundry launches one item = one missile); `MAX_VEHICLE_ITEMS` (30) still caps the total.
3. The Mark-Up step shows the p.131 requirement next to the multipliers when the design has a mount.
4. `vehicleBooks` already adds each item's cited book (ssc, ff, …): unchanged.
5. Price: payloads at list price, like weapons (separate purchases, core p.251); no kit.

### 2. Docs
CHANGELOGs (three repos), wiki Rulings (net guns; missile-mount specs; ground/aircraft split; disposable launchers),
the wiki Vehicle Workshop page, the app's Help and R-rulings list, both QA-PLANs.

### 3. Proof
- System vitest: every new class row pinned to its page; every firearm/heavy weapon of the five packs in exactly one of
  WEAPON_CLASS / NOT_MOUNTABLE (skips in CI like the R2 pack tests); MISSILE_PAYLOADS vs the packs; missile-mount fit
  (gun refused, payload accepted; payload refused on a fixed mount); ground cap = Body across external mounts;
  aircraft 300 kg per mount; internal ≤ Body/2 on aircraft; internal CF 2 + 3 per pair; roll bars for civilian
  ground; signature (ground missile −1 once; aircraft −1 per two; fixed mounts not counted again); the multiplier
  problem.
- App tests: mount an SSC rifle with a kit; refuse a disposable LAW; load 3 missiles on a Body 2 ground design (3rd
  refused); the whole exported actor.
- Live Foundry: import a design with an SSC weapon and an external missile mount with two AV missiles; Workshop DP,
  price and Signature equal the app's; the sheet's Signature includes the mounts after a reload; a mounted missile
  can be launched from the vehicle in a chase, and the spent one then frees its Load.
- Vitest: a catalog vehicle with factory missile mounts keeps its printed Signature and Cargo.

## Key decisions & tradeoffs
- **Missile mount specs = a fixed firmpoint's** (RULING): the book prints none; the section is a sub-rule of Fixed
  Mounts and says each system "takes up one firmpoint". Internal CF is the book's 2 + 3/pair INSTEAD of the internal
  firmpoint's 3 (the "slightly different rules"); external keeps 0.5.
- **The multiplier gate** makes existing armed designs unfinished. Alternative: apply the multiplier automatically at
  its minimum. Proposed: require the player's choice (the multiplier is a range, and security vs military is theirs).
- **One item per missile** keeps Foundry's launch path unchanged (an R2/core missile item is a weapon with ammo 1).
- **Net guns as shotgun-class** (RULING) rather than not mountable: p.131 covers "any personal firearm".
- **Disposable launchers not mountable**: a single-use tube thrown away after firing is not a mounted weapon.

## Risks / open questions
- The R2 vehicle catalog's factory vehicles carry External Missile/Rocket Mounts (Aguilar-EX ×5): `vehicleCapacity`
  already skips factory mods (checked), and `mountUse` skips them too; a vitest pins both.
- Rockets without `ammo.guided` (Jabberwocky Rocket, Zapper) fire as ordinary attacks in Foundry; to verify.
- `MAX_VEHICLE_ITEMS` 30 can stop a big aircraft from carrying its full internal load; acceptable (runners' vehicles).

## Out of scope
Customization (post-design) of missile mounts; Large/Extra-Large turrets; arming/stowing internal missiles in play;
mines; the Harpoon Gun's own pintle; Cybertechnology implant weapons; customization specs for the missile mounts.
