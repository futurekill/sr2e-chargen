# Code review log: Workshop part 3b (other books' weapons, missile mounts)
Plan: docs/PLAN-workshop-mounts-2.md (approved r4). Codex gpt-6-sol.

## System + Rigger 2, round 1 (high): REVISE
1. `missileRacks` dropped factory missile mounts before the p.133 capacity checks: missiles on a factory rack escaped
   the 300 kg / Body limits.

### Fix
Factory racks are kept and flagged: their missiles count for capacity; CF and Signature still exclude them (printed);
the aircraft internal-mount count excludes printed factory mounts. Tests added.

## System + Rigger 2, round 2 (medium, fix check): APPROVED

## App, round 1 (high): REVISE
1. The missile-capacity refusal compared a Set of messages; two identical racks over 300 kg gave one message, so the
   second violation slipped through.

### Fix
Multiset compare; a test puts two identical aircraft racks over 300 kg.

## App, round 2 (medium, fix check): APPROVED
