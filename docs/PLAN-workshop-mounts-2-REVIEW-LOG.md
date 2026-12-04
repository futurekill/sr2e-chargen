# Plan Review Log: Workshop part 3b (other books on mounts, missile mounts)
Started 2026-12-03. MAX_ROUNDS=5. Codex gpt-6-sol, high.

## Round 1 — Codex (gpt-6-sol high): REVISE
1. Signature added to designVehicle stats is lost/doubled: workshopUpdate writes engine stats as BASE stats; VehicleData derives effective Signature without mountUse.
2. Internal CF charged per mount; the rule is per vehicle ("a vehicle can carry 2 per 3 CF").
3. Fired missiles stay as items (ammo.current 0) and would keep counting.
4. Payload coverage test would catch the R2 Man-Portable Missile Launcher (ammo.type missile, max 1).
5. "special = ground" misclassifies zeppelins/blimps (vehicleTypeFor makes them aircraft).
6. Mark-Up gate would catch customizations; engineMods drops source keys.
7. Factory missile mounts on catalog aircraft would lower printed Signature again.

### Claude's response
All accepted. Signature is now a mod effect in VehicleData (factory/removed excluded), not an engine input; internal CF is per vehicle; only live rounds count; payload test by explicit identity with launchers classed; aircraft split from the vehicle type; gate on design mods with mountPoints > 0.

## Round 2 — Codex (fresh session): REVISE
1. External fixed mounts already carry effects.signature "-1" in the pack; mountUse would subtract again.
2. The app imports a pinned system copy (content/) and shared/rules.mjs doesn't export mountUse.

### Claude's response
Both accepted (verified #1 in the pack JSON). The "fixed-mount Signature gap" is dropped from the plan; mountUse.signature covers external missile mounts only. Step 1.0 added: content sync + re-exports.

## Round 3 — Codex (fresh session): REVISE
1. Missile-mount Signature in VehicleData only; the app's sheet model and Vehicle.svelte call vehicleEffective directly and would miss it.

### Claude's response
Accepted: the Signature step moves into the shared vehicleEffective, so all three callers agree.

## Round 4 — Codex (delta): APPROVED
vehicleEffective change sound; no new flaw.
