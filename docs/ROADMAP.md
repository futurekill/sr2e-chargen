# Roadmap (revised 2026-11-16) — approved by the user 2026-11-16 ("we can always make changes later")

This roadmap replaces the milestone order in docs/PLAN.md. The user decided on 2026-11-16 that the tool is
**standalone first**: you can create and manage a character for a physical table without Foundry. Foundry is an
optional connector, not the foundation.

## What changed, and why

| Before (docs/PLAN.md) | Now |
|---|---|
| Foundry round trip (M1) is the foundation. Everything waits for it. | Foundry is an optional connector at the end. |
| Any character moves out of a live game with all in-play state (healing, addiction, combat). | Only settled characters move. A new character has no in-play state. |
| The rules engine is EXTRACTED from the live Foundry system (M2), one release per function. | The app USES the system's pure rules and tables directly. It does its own derivation for a character. |

**Evidence for the third row** (measured 2026-11-16 in sr2e-foundryvtt):
- 42 pure rules modules, about 11,400 lines, 915 exports. 40 of them do not touch Foundry at all.
- `module/config.mjs` (82 tables: priorities, racial modifiers, skills …) imports in plain Node today.
- `module/rules/sr2e-rules.mjs` (277 exports: costs, pools, Essence, Karma …) imports in plain Node today.
- The catalog is `packs-src/*.json`: one JSON file for each item (gear 112, weapons 86, spells 73, cyberware 69 …).
- The part that is NOT pure is the composition in `CharacterData` (about 1,700 lines). It mixes creation rules
  with in-play state (spent pool dice, Matrix sessions, event logs). The app does not need the in-play part.

~~No change to the Foundry system is necessary for milestones 1 to 5.~~ Corrected 2026-11-18: reading the system's
budget code against the book found creation rules it gets wrong or lacks (programs, lifestyles, extras, allergies,
focus bonding — docs/PLAN-M2.md §0). They are fixed in the system, in one release after the Friday game.

## Milestones

Each milestone gives something you can use. Each has a short plan, a Codex review, and tests.

1. **Catalog.** _Done._ Build the item catalog from the system and the content modules at pinned versions. Browse and
   search it in the app, with page references. (This was M3b's first item.)
2. **Create a character (core book).** _Done (M2a–M2d, 2026-11-19)._ The Priority system, step by step: priorities, metatype, magic, attributes,
   skills, resources, contacts, lifestyle. A rules panel shows the budget and each error with its page reference.
   The app computes derived values (attributes, Essence, Reaction, Initiative, pools, armor, monitors) with the
   system's pure rules.
   - **Parity test:** the app's values for the seven pregens must equal the values Foundry computes. A small
     script exports those values from Foundry one time, as test data.
3. **Printable sheet.** _Done._ PDF in the Classic style, sized for paper, with the fit rules (no text cut off).
4. **Manage a character.** _Done._ Karma and advancement, nuyen, purchases, damage, ammo, history.
5. **Sourcebooks.** _Done._ Book toggles, alternate creation methods, book metatypes, Edges and Flaws.
6. **Release.** _Done._ Backups, image scan, signature. Then invite the group. Backups and any cross-database copy include
   the `assets` table (portraits): restore tests compare each asset's bytes and `sha256` (docs/PLAN-portrait.md).
7. **Foundry connector (optional).** _Done._ Export a character from the app and import it into Foundry as a new actor.
   Export a settled character from Foundry to the app. No in-play state.
8. **Later:** Vehicle Workshop, more themes and sheet styles, NPC builder, social login. _NPC builder done 2026-11-27
   (docs/PLAN-npc-builder.md; core p.187). Vehicle Workshop part 1, the
   Garage, done 2026-11-26 (docs/PLAN-garage.md); part 2, Rigger 2 design from scratch, done 2026-11-26
   (docs/PLAN-workshop.md); part 3, weapons on a design's Rigger 2 mounts, done 2026-11-26
   (docs/PLAN-workshop-mounts.md); buying and selling vehicles in play, done 2026-11-26 (docs/PLAN-play-vehicles.md).
   Part 3b, other books' weapons and missile/rocket mounts, done 2026-12-03 (1.6.0, docs/PLAN-workshop-mounts-2.md)._ _Site themes done
   (2026-11-25: Terminal, Cyberpunk, Cybernoir, GeoCities retro; an account preference). Sheet styles Printout and
   Dossier done (2026-11-26, docs/PLAN-sheet-styles.md); Fohawk is the default style._
   - **Done 2026-11-26 (docs/CODE-REVIEW-LOG-landing.md): a livelier landing / sign-in page**, designed with Codex. Inspiration: the mood of
     Larry Elmore's SR2 core-book cover (a mixed-metatype runner team, neon, rain, 2050s Seattle street level) and
     other cyberpunk art. Inspiration only: ORIGINAL art (docs/GRAPHICS.md's "one atmospheric landing plate"), never
     a copy or close imitation of the cover. In the default Cyberpunk theme first; it must read in all four themes and
     keep the sign-in form plain and accessible.

9. **Accessibility pass (user, 2026-11-26: after the main features).** _Automated part done 2026-11-27 (1.0.0;
   docs/PLAN-a11y.md, docs/ACCESSIBILITY.md); the manual VoiceOver/NVDA pass (docs/QA-PLAN.md) is pending._ A full audit and fixes, the maintainer's call
   on the means: keyboard-only use of every page, screen-reader names and live announcements (NVDA/VoiceOver), visible
   focus, zoom to 200% and 400% reflow, contrast in every theme, reduced motion, forced-colors (Windows high contrast),
   touch target sizes, form errors tied to their fields, and the PDF sheets (tagged PDF, reading order, real text).
   WCAG 2.2 AA as the bar; automated checks (axe) in CI plus a manual screen-reader pass.

## What is kept from the work done so far
- The app skeleton (M3a): accounts, library, revisions, Docker, CI on four databases. All of it applies.
- The creation rules captured from the books (M0), and the banter.
- The portable bundle format and its schema (system branch `chargen/m1a-portable`). Milestone 7 uses it.

## What is parked
- The adapters that move in-play state between worlds, and the import safety machinery
  (system branch `chargen/m1a-portable`, docs/PORTABLE-BUILD-LOG.md there). Nothing is deleted.
- The derive extraction (sr2e-foundryvtt docs/PLAN-derive.md).

## Risks
- **Two compositions can drift.** Foundry and the app each put the pure rules together. The parity test on the
  pregens, plus more test characters over time, is the control.
- **A rule that exists only inside `CharacterData`.** If the app needs one, move that one function to a pure
  module in the system (a small, tested change), as the system already does for new rules.
- **Version skew.** The app pins a system version. A newer system can change a rule; the parity test finds it
  when the pin moves.
