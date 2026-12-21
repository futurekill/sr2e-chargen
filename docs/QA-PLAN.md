# QA plan

Kept current with every change. A change is done when every automatic check passes and the manual walk-through for
the area it touches passes.

## Automatic (CI runs all of these)
| Check | Command | What it proves |
|---|---|---|
| Tests, SQLite | `npm test` | Accounts, library, idempotency, revisions, the catalog, the content copy, the creation rules |
| Tests, other databases | `npm run test:postgres`, `test:mysql`, `test:mariadb` | The same tests on each supported database |
| Lint | `npm run lint` | 0 errors, 0 warnings (server, shared, test, tools) |
| Content copy | `npm run content:verify` | `content/` is exactly the pinned upstream files, the rules code included |
| Catalog | `npm run build:catalog && npm run check:catalog` | Reproducible catalog, every entry with a valid citation |
| Client build | `npm run build` | The browser bundle builds (shared rules code included) |
| Sheet fit | `npm test` (test/sheet.test.mjs) | Every fixture × the three styles × Letter/A4 × both fonts: all text placed, inside the safe area, no overlaps, no size under the floor, the PDF's own text (pdf.js) equals what was placed |
| Derive parity | `npm test` (test/derive.test.mjs) | The seven pregens' derived values equal Foundry's (fixture exported from the test world at the pinned version). In the daily content sync only, a pin moved by that sync skips the version-stamp test (test/parity-pin.mjs); the sync PR's CI still requires the carry or re-export |
| Image | `docker build -f docker/Dockerfile .` | The image builds its own catalog and ships `shared/` and the rules copy |

## Rules tests
Each creation rule has a test that cites its page (test/creation.test.mjs, docs/RULES-CHARGEN.md):
the Master Creation Table rows (p.47), each letter once (p.44), metatype priority (p.44, More Metahumans p.46), magic
type per priority (p.45–46), tradition and totem (p.44), attributes after racial modifiers and the point budget
(p.43, p.45), skills 1–6 and the Skill Point budget (p.45), the concentration/specialization example (p.70), free
languages (p.74), Sorcery and Conjuring need a Magic Rating (p.45); and on the real catalog (test/resources.test.mjs):
prices (rated × quantity, ammo boxes), cybereye accessories (p.247), Essence and Magic (p.45–46), Force Points and
bonding (p.46, p.137), refusals.

## Manual walk-through (run on the dev server before a release)
1. Library: make a character; it opens on its page. Make a draft; it opens as a text page. Back in the Library: the
   list is grouped Characters / NPCs / Vehicles / Drafts with counts; close NPCs (the count stays), reload — it stays
   closed; type part of a name in Filter — headings read "x of N", a group without a match says so, Archived and
   Deleted filter too. Tick an NPC, filter it out: the strips line says "1 ticked is hidden…"; **Clear** unticks it.
   Clear the filter and open NPCs again.
2. Priorities: give all five letters; pick a letter another category has — the two swap. The rules check updates.
3. Metatype: choose an elf with Race B — the check shows the rule with p.44. Turn on More Metahumans and give Race C —
   the problem goes away.
4. Magic: Magic A, magician, shamanic — the check asks for a totem; Mouse is not offered. Switch to adept — tradition
   and totem clear.
5. Attributes: spend exactly the priority's points — "No problems in these steps".
6. Open the same character in two tabs; change it in one, then in the other — the second tab says it changed
   elsewhere and shows the saved version.
7. Skills: add Firearms from the core list, give it 5 points, concentration Pistols, specialization Ares Predator —
   it shows 3, Pistols 5, Ares Predator 7. Add English, mark it Native — it shows Intelligence + 2 and costs no points.
   Add Sorcery to a mundane character — the check flags it (p.45). Add your own Knowledge skill by name.
8. Resources: search "cybereyes", add it and Low-Light Vision, set Low-Light "In: Cybereyes" — Essence 5.8, the eyes'
   price includes the accessory. Add a Jammer, Rating 3, Qty 2 — 6,000¥. Add Regular Ammo, 3 boxes — 60¥. A magician:
   add Mana Bolt (Force 6) and a Power Focus (Force 2) — Force Points 16; a Spell Focus asks for its spell. Add a Katana and a
   Weapon Focus: it asks for its weapon; pick the Katana, Force 3 — 470,000¥ and 15 Force Points (the Katana is Conceal 3: large); bonded to a Knife (Conceal 8: small) it is 12. Remove
   the Katana — the focus asks again. Try a Personal Computer — refused with the reason.
   A physical adept (Magic B): add Combat Sense (level 2 — 3 PP), Increased Reflexes (+2 — 4 PP) and Improved
   Ability on a skill you have — the Power points row turns red over the Magic Rating; the Combat Pool rises by
   Combat Sense's level.
   Contacts: add Fixer and Street Doc (free), a third (5,000¥), make one a buddy (10,000¥); add a gang (members
   rolled) and followers (five archetypes). Lifestyle: Low for 3 months — 3,000¥; remove it — "the street".
   Finish a clean character: 15,000¥ unspent → 1,500¥ + 3D6 × 1,000¥; afterwards only name, notes and the card change.
   Vehicles: Type Vehicle, search "Scoot", Add — 2,000¥ on the Nuyen row, the sheet and stat block list it; a GMC
   Banshee is refused (Restricted).
   Karma (a finished character): award 40 — Good 36, Pool 5; raise Firearms 6 → 7 — 14; add a Concentration;
   learn a skill — 1; Undo twice returns to the start; Strength 6 → 7 needs the GM tick and costs 14.
   Nuyen (finished): record +5,000; buy an Ares Predator for 400 (street 225 shown); Admin → Rules → fence: sell it at
   30% (135) and 50% (225); undo the sale; a Datajack bought is a spare (Essence unchanged).
9. Sheet: "Print sheet" on a character opens a PDF; try A4 and the readable font; print one page on paper and mark a
   condition box with a pencil. Download the Markdown stat block and open it in a Markdown viewer. On Account, turn
   on the readable font: the site changes at once, a second device shows it after sign-in, and "Print sheet" uses it. Look at `npm run sheet:snapshots`-style renders after any layout change.
   Record Sheet style: print a decker (Glitch) and a mage (Hexen) on Letter AND A4, lay page 1–2 beside the book's
   p.285–286 — every box in its place, the monitor's wound levels at boxes 1, 3, 6, 10, the deck's persona slots
   filled; add 25 skills: the extra ones continue on page 3, none cut; print the table card in the style.
9b. NPC strips: one bar above the groups holds Print strips and Clear, and stays at the top of the window while you
   scroll a long list (it is absent when there are no characters or NPCs). In the Library tick three book NPCs (one a contact with a Professional Rating range), one archetype and a
   finished character; Print strips on Letter AND A4; lay page 1 beside the book's p.312 — the three boxes in their
   places, "LIGHT/MODERATE/SERIOUS/DEADLY STUN" above the Stun boxes and "… WOUND" below Physical, the penalties
   between; the character's marked damage shows; tick 26: the button says 25 at most. Automatic: test/strip-sheet,
   the "NPC strips" route test, the tagged-PDF strips test, the a11y state "library strips ticked".
10. Portraits: upload a JPEG from a phone (it has location data) — the page shows it; the sheet prints it; the stored
    file (GET …/portrait) has no EXIF. "Choose a premade one" shows the seven pregens; pick one; it prints.
11. Table card: untick a row — "Fits on one page" stays; add many cyberware rows — it says what is over and Print
    card is off; Print card opens a one-page PDF in each style.
12. Phone width (375 px): no page-wide sideways scroll; the rules check is below the steps.
13. History: each change is a revision named after its operation.

## Character page layout (tabs)
- The tabs show every step (they wrap on a wide screen; on a phone the row scrolls and the open tab stays in view); the
  counts match the Rules check; clicking a problem opens its tab; arrow keys, Home and End move between tabs; the tab is
  remembered after a reload.
- Delete: the button stays disabled until the exact name is typed; the character appears under Deleted in the
  Library and Restore brings it back.
- Archive (Library row and Concept tab): the character leaves the main list for Archived, opens and edits from there,
  Unarchive returns it; the Concept tab button flips between Archive and Unarchive; a deleted character can't be
  archived (404); archiving needs no revision, so an open character page never goes stale. Migration 004 on all four
  databases (CI).

## Condition after creation (M4c)
- Damage: Stun 12 → Stun 10 and Physical 2; Physical past 10 fills the overflow; heal takes the overflow first; the
  wound level, injury modifier and unconscious/dying/dead lines match p.111; the PDF crosses the filled boxes and the
  Markdown block lists them.
- Ammunition: Use takes rounds off; more than are left is refused.
- Surgery: a spare Datajack at 2 successes shows Minor Invasive, 5,000¥, an M wound, TN 3 (at 6 Essence); Install
  charges and wounds; 0 and 4 successes show 0.23 and 0.18; unticking fee/wound skips them; Undo restores exactly and
  is refused after healing; an install past 0 Essence is refused; an installed implant is not in the Sell list.
- Essence parity: Muscle Replacement beside a full cyberarm costs 20% less, as in Foundry.

## Sourcebooks (M5a)
- Concept tab: the list shows every catalog book, core ticked and disabled; All ticks and unticks every sourcebook;
  the choice survives a reload.
- With the Grimoire on, the Resources shop finds Grimoire spells (each row "Grimoire p.N"); with it off they're gone
  and adding one by id is refused. Turning a book off while one of its items is on the character is refused with the
  book named.
- No drug (Kamikaze), skillsoft, effect-bearing or special-rule entry is ever listed; Type III/IV maglocks are refused
  at creation and bought at their own rating on the Nuyen step.
- Finished character: turning a book on doesn't change any item; undoing a sale of a book item with its book off is
  refused.

## Metavariants (M5b)
- With the Companion on and a dwarf/elf/ork/troll chosen, the Metatype step lists that metatype's variants with the
  modifiers that differ and the page; picking one changes the Attributes tab's Racial column; "None" or another
  metatype clears it.
- Cyclops: Strength racial +6, troll maxima; sheet "Troll (Cyclops)" + "No depth perception" note.
- Oni: Race B is an error unless the GM option is on, Resources is A, Magic is C and the character is an adept.
- The Companion can't be turned off while a variant is chosen.
- Foundry (Quench sr2e.metavariant): dropping a Cyclops sets Strength racial +6 and no dermal die; a core Troll clears
  it; a Cyclops' firearm attack card shows "no depth perception +2".

## Shapeshifters (M5c)
- With the Companion on, the Metatype step lists six species; picking one makes the character a shapeshifter (the
  core metatype radios unticked); another metatype clears it.
- Priorities: the shapeshifter table's rows (A = the shapeshifter only); Race other than A is an error even with More
  Metahumans; Magic B allows a magician, C an adept.
- Attributes: a base of 7 is an error; human-form and animal-form columns (a bear's Body 6 → 7 human, 11 animal).
- Contacts: the first one is 5,000¥; no "two free contacts" to-do. Cyberware can't be added; the allergy fieldset is
  hidden. Karma Pool 1. The sheet's header has the animal form and the silver line.

## Edges and Flaws (M5d)
- With the Companion on, the Concept tab's list groups Edges and Flaws with their values; adding shows the choices
  (value, attribute, bonus, detail) and the running total; unbalanced is a Rules check error citing the Companion.
- Bonus Attribute Point past the racial maximum costs 2 per point and needs Exceptional Attribute; Bonus Skill Point
  raises the skill points; Bonus Force Point gives 2 Force Points per point to magicians only; Extra Contact asks for a
  third free contact; Lightning Reflexes raises Reaction; Will to Live the overflow.
- Blind is −6, or −2 for a magician or adept; a second copy is an error; the sheet's Edges and Flaws block.
- Foundry: the creation panel shows the same audit (Quench sr2e.edge-effects).

## Bioware (M5e)
- With Shadowtech on, the shop lists plain bioware (no Adrenal Pump, Pain Editor, Orthoskin…); rating and grade
  choices (no grade for neural); Body Cost in the row; the Rules check warns on overstress; the sheet's Bioware block
  and Body Index line; a magician's Essence drops by the Body Index.

## Book cyberware and grades (M5f)
- A Grade choice on cyberware rows; alpha/beta without the SSC is an error; with it, Essence and price follow; the SSC
  can't be turned off with a graded item. Cyberlimbs, Skillwires and ruled ware aren't offered. Hand Razors show in
  the attacks.

## Sum-to-10 (M5g)
- With the Companion on, the Priorities step has Standard / Sum-to-10; under sum-to-10 picking a used letter doesn't
  swap; the running sum shows, over 10 is an error; a shapeshifter can't use it; back to standard, a repeated letter is
  the "used twice" error.

## Point-based design (M5h)
- With the Companion on, the Priorities step's Point-based method hides the letters and shows the allotment, the
  nuyen tier, the Force Point trade (magicians), the Edges/Flaws option and the running total with its parts; an
  overrun is an error; Foundry's creation panel shows the same Building Points row (Quench sr2e.chargen-budget).

## Foundry connector (M7)
- Print tab → Foundry: download the character. In a Foundry world with the pinned system, create a Character actor →
  Import Data → the file. The sheet opens with no errors; items, nuyen, Essence and armor match the app.
- A vehicle bought at creation downloads and imports the same way.
- In Foundry, Export Data on a finished character; in the library, import it. It opens finished; the Finish tab says
  "Imported from Foundry"; awarding Karma works. A retried import (the same request) makes one character; importing the file again on purpose makes a copy.
- Refused with a reason: a character still in creation, a vehicle actor, a file from a newer system version, a
  character that breaks the rules (Essence below 0), numbers the app can't use (a Karma or rating that isn't a whole number).
- `test/fixtures/foundry-export-0.161.0.json` is a real Export Data file; replace it when the system's schema changes.

## Vehicle sheet (PLAN-vehicle-sheet)
Automatic: `test/vehicle-sheet.test.mjs` — the model (Berserker, a book vehicle, a blank design), the fit test on every
style × paper × font (Berserker, a book vehicle, a blank design, a 30-item vehicle with long non-Latin names and
20,000 characters of notes), an 80-row cargo list over several pages, and the route (prints; NPC 409; another user's
404; a design without tables 503).
- [ ] Import fvtt-Actor-Berserker.json, open it, **Print sheet**: stats (Handling 4, off-road 13; Armor 10), the
      damage monitor with L/M/S/D under boxes 1, 3, 6 and 10, the p.109 table (lay it beside the book page), the
      Vanquisher on the Remote Turret, the MP-LMG on the fixed mount with its conversion kit, 13 mods, 1,657,150¥, and
      the notes' "Not imported from Foundry" line.
- [ ] Change the style on a character's Print tab to Record Sheet and paper to A4; print the vehicle again: it uses them.
- [ ] Save the vehicle PDF from the browser: its name is "<vehicle name>-vehicle-sheet.pdf"; a character's sheet and
      card save as "<name>-sheet.pdf" and "<name>-card.pdf" (1.20.2).
- [ ] A book vehicle (Citymaster): its notes print the cruising/maximum speed. A book vehicle with a heavy weapon on a hardpoint: the Mount column says "Hardpoint".
- [ ] A new blank design: the sheet says NOT FINISHED and lists the problems; no stats; price "Unfinished".
- [ ] Open the PDF with a screen reader: the title is a heading, the monitor reads "Vehicle condition monitor: 0 of 10
      boxes marked."

## Vehicle and NPC import (PLAN-import-vehicles-npcs)
- Library → Import from Foundry… with `test/fixtures/foundry-vehicle-berserker.json`: the vehicle opens in the
  Workshop, price 1,657,150¥; its notes start "Not imported from Foundry:" with the five customizations. On a
  character in creation, the Resources tab's "From your garage" row shows the same list beside Buy at creation; in
  play, choosing it in "Or one from your garage" shows it beside Buy.
- Download a book vehicle from the garage, then import the file: the same price, its notes once.
- Download an NPC (Foundry button), import it: the same stat block; Print → strips works.
- Refused with a reason: a vehicle that isn't a Workshop design or catalog vehicle, a mod rating over 20, broken
  mount links, an NPC with an attribute 0 or an effect on the actor itself, any other actor type.
- Automatic: test/foundry-import.test.mjs (tampered prices, reversed item order, every book NPC round trip).

## Implants with their own rules (M5i)
- With Cybertechnology on, buy Wired Reflexes 2 and a Reaction Enhancer +6 and +1: Reaction counts +6 from the
  enhancers; the rules check warns "+1 lost".
- Buy Move-by-Wire 1 with Wired Reflexes: a warning "not compatible with move-by-wire". A second move-by-wire is an error.
- Bone lacing with an Unarmed Strike: the sheet's attack shows (Str+N).
- A VCR with move-by-wire or muscle replacement: the sheet shows "Control Pool X (Rigger 2 rules: Y)".
- Invoked Memory Stimulator and Automatic-Medication are refused ("comes with a cybermantic operation").
- `test/fixtures/parity/ware-v0.180.0.json` is Foundry's prepared values; regenerate it when the pin moves.

## Cyberlimbs (M5j)
- With Cybertechnology on, buy two Cyberarms: each asks for its side (an error until chosen). Buy a Strength
  Enhancement +3 and build it into the left arm: Strength shows the four limbs' average.
- Add a Body Enhancement to the same arm: its price shows the 10 % surcharge (a second enhancement type on one limb).
- A Cyber Forearm on the same side as a Cyberarm: an overlap error. Remove the arm: the option's "its limb is gone".
- A troll with a core Cyberarm (Full) and Increased Strength 2: Essence 0.8 for the option (p.51).
- `test/fixtures/parity/limbs-v0.180.0.json` is Foundry's prepared values; regenerate it when the pin moves.

## Bioware with its own rules (M5k)
- With Shadowtech on, buy a Synaptic Accelerator 2: Initiative +2D6. Add Wired Reflexes: an error (Shadowtech p.28).
- Synaptic Accelerator 1 with Move-by-Wire 1: priced ×3; Level 2 with move-by-wire: an error (Cybertechnology p.57).
- Muscle Augmentation beside two full cyberarms: Body Cost and price × .6.
- Orthoskin 2 with an Armor Vest: armor adds. Enhanced Articulation beside three cyber limb positions: no Reaction bonus.
- `test/fixtures/parity/bioware-v0.180.0.json` is Foundry's prepared values; regenerate it when the pin moves.

## Implant weapons (M5l)
- With Cybertechnology on, buy an Oral Gun: its weapon appears beside it (no remove button) and the sheet lists its
  attack. Remove the Oral Gun: both go.
- A Cybergun (Heavy Pistol) on its own: a note "in a natural limb, 1 Essence"; built into a cyberarm: 0 Essence.
- In play, buy an Oral Gun: one history entry; the attack appears only after surgery; sell it: both go; undo: both back.

## Reflex Recorder and Toxin Exhaler (M5m)
- With Shadowtech on, buy a Reflex Recorder (General): a to-do "choose the skill". The picker lists only Active skills.
  Choose Firearms: the to-do goes; export: the item's `recordedSkill` is "Firearms".
- A Reflex Recorder (Concentration) on Firearms with no concentration: an error; give Firearms "Pistols": it clears.
- A second General recorder on Firearms: an error (not cumulative). Remove the skill: "no longer on this character".
- In Foundry, the exported character's Firearms rolls get the +1 die (the system's rule).
- Buy a Toxin Exhaler: a to-do "choose the toxin". Choose Cyanide: price 66,000¥. Cultured: ×4. Gamma-Scopolamine
  without the Corporate Security Handbook on: an error.
- A delta Datajack: Essence .1, price ×10; an error until Cybertechnology is on, then a warning "Ask the GM".
- A Cyberarm (Full) with a Built-In Device (Cyberlimb) and a Micro-Transceiver: choose it as the device: the
  option costs 10,000¥, the transceiver's row 0¥; the export has no separate transceiver. Quantity 2: an error.
- A Simple Replacement (Limb): 1 Essence, 50,000¥, no side, no "set its limb type" error, no attribute change.

## Sourcebook adept powers (M5n)
- With the Grimoire and the CSH on, an adept buys Mystic Armor 2: the sheet's Impact armor +2. Export, import into
  Foundry: Impact 2, Magic 6 (not 0), no power-point problem.
- Enhanced Perception (Tier 1) level 3 + (Tier 2) level 3: 2.25 power points (human). Two Attribute Boosts on Body: an
  error; change one to Strength: it clears. Enhanced Centering: refused (an initiate's power).
- `test/fixtures/parity/powers-v0.180.0.json` is Foundry's prepared values; regenerate it when the pin moves.

## The Workshop (docs/PLAN-workshop.md)
Automatic: `test/workshop.test.mjs` (designs through the reducer and the server, the trust boundary, mods, books, price,
the effective stats on the sheet) and the system's `test/vehicle-workshop-rules.test.mjs` (the vendored rules).
Manual, before a release:
- Library → Kind Vehicle → **Design from scratch (Rigger 2)**. Pick Cars → Sedan, then a gasoline plant: the summary
  shows stats, Design Points and a price; **Save design**. Speed −1000: the summary says Speed can't be below 0.
- Add Drive-by-Wire 2: its Design Points join the summary; the page's Handling shows 2 less; the split fields appear.
  Improved Suspension then shows "can't be combined with drive-by-wire".
- Download it, import into Foundry (Actor → Import Data), open the Vehicle Workshop: the same Design Points and price;
  save it unchanged; download again from Foundry: no change.
- A character without Rigger 2 can't buy it; with Rigger 2 on it can; Rigger 2 can't then be turned off.

## Weapons on Rigger 2 mounts (docs/PLAN-workshop-mounts.md)
Automatic: `test/workshop-mounts.test.mjs` and the system's `test/vehicle-mounts-r2.test.mjs` + Quench `sr2e.vehicles`.
Manual, before a release: on a sedan design with Cargo +2, add Fixed Mount (External Firmpoint) and Turret (Mini). Mount
an AK-97 on the fixed mount: the kit appears in the Design Point lines (+2) and the Load rises by the rifle's weight. The
turret's picker greys out pistols ("no value"); the Ingram Valiant fits (1.5 of 2), then an AK-97 doesn't (2.5). Remove
the fixed mount: refused; unmount the rifle: the kit goes too. Download it; Foundry's Workshop shows the same Design
Points and no mount problem.
Part 3b (docs/PLAN-workshop-mounts-2.md, 1.6.0): a sedan design with no multiplier + a Fixed Mount shows "takes the
security- or military-grade Mark-Up multiplier"; set Security 2 → gone. Mount an SSC H&K G12A3: its kit appears and the
Books line lists the Street Samurai Catalog. Add an External Missile/Rocket Mount and Anti-Vehicle Missiles up to the
Body: one more is refused; the summary shows "Sig N (N−1 with missile mounts)". Download it; Foundry's Workshop and the
vehicle sheet show the same.

## Admin page: what each user has made
Automatic: `test/admin-counts.test.mjs` (every database). Manual: as an admin, open Admin → Users: each user shows
characters, vehicles and drafts (archived ones included) and "N in the trash" when there are any; delete a draft as that
user and reload: one draft fewer, one more in the trash.

## Background textures (docs/PLAN-textures.md)
Automatic: `test/textures.test.mjs` (generated files in step, keys per theme, boot.js fallbacks), the prefs test, and
the scan's texture checks (CSP enforced; worst-pixel contrast for every token; forced colours). Manual: Account →
Background, pick each of the current theme's three and None; switch theme and back (each keeps its own); reload (no
flash of the untextured page); sign out (the default look). On a phone, scroll a long page once: no stutter.

## Help, footer and the Shadowland board (docs/PLAN-help-footer.md)
Automatic: `test/help.test.mjs` (safe markup, every page's help link lands, shots exist with alt text),
`test/banter.test.mjs` (data, picking, the v1 lines kept, no banter in any sheet or export), `test/about.test.mjs`,
the prefs test, and the accessibility scan (help pages, the footer on every page, the board in motion: Pause, Hide).
Manual: open the Library, watch a thread appear line by line; reload: a different one; open a character step: the
thread fits it; Pause; Hide banter, then Show; Account → Banter off and on. Open Help from the header and from "How
this works" on a character's Nuyen step (lands on After creation → Nuyen).
**Screenshots:** a release that changes a page with a help picture re-runs `npm run build && npm run help:shots` and
the maintainer LOOKS at the new pictures (existence is all a test can check).

## NPC builder (docs/PLAN-npc-builder.md)
Automatic: `test/npc.test.mjs` (every database): npcs.json, contacts as printed, archetype parity with the runners
fixture, experience (p.187's 25 years, R22), every op's bounds, the routes, the export, admin counts. In Foundry: Quench
`sr2e.npc-derived` (the system's shared engine against every contact NPC). Release check (done for beta.18): export all
29 book NPCs (Bounty Hunter with 25 years of experience), import each into Foundry, compare attributes, Reaction,
Initiative dice, Combat and Astral pools and armor with the page — all equal. Manual: Library → Kind NPC → Start from
"Fixer"; set Threat from "Difficult" with 7; apply 4 years to Attributes (the preview lists each change); add
"Rumormill" (Special, Intelligence, 4); add an Armor Vest and tick Worn (Armor goes up); Download for Foundry and import
it into an NPC actor: the numbers match the page and "Roll Threat dice" is ticked (1.3.0, system 0.172.0) and the sheet's Combat Pool reads "not used — Threat Rating N"; a roll shows the Threat dice.

## Accessibility (docs/PLAN-a11y.md, docs/ACCESSIBILITY.md)
Automatic: CI job "Accessibility" (`npm run a11y`; build the client and the catalog first) and `test/pdf-tags.test.mjs`.
Locally: `CHROME_PATH=… A11Y_SHOTS=/tmp/shots npm run a11y` also saves a screenshot of each page.

**Manual screen-reader pass** (the maintainer; record the date, browser, reader and findings below, then fix them).
Run it once with **VoiceOver + Safari** (macOS) and once with **NVDA + Firefox** (Windows), keyboard only:
1. Sign in with a wrong password: the error is announced and focus is on Handle. Sign in.
2. The skip link is first; it jumps to the content. Each page change announces the page title.
3. Library: create a character. Walk every step with the tab keys (←/→/Home/End); add a skill, buy an item with a
   choice, finish. Every field has a name; a refused change is announced.
4. In play: buy and sell gear and a vehicle; mark damage on the Condition step.
5. Garage: design a vehicle (chassis, power plant, a modification, a weapon on a mount); the Design Points table is
   read with its headers.
6. NPC: start from a contact; apply experience (the preview table is read with its headers); set the Professional and
   Threat Ratings; add an item.
7. Print a sheet and the table card; open each PDF in Acrobat Reader (Windows) / Preview (macOS) with the reader: the
   name first, then the sections in order; tables read with their headers; the condition monitors read as "… boxes
   marked"; no page numbers in the reading.
8. Windows **High Contrast** (Settings → Accessibility → Contrast themes): every control has a border and a visible
   focus.
Results: _not yet run._ The maintainer has no Windows machine (2026-11-27): NVDA stays an open item, possibly never
run. Substitute on Linux: **Orca + Firefox** (same steps; Orca's own keys) — not NVDA, but it finds the same kind of
problems. VoiceOver + Safari on a Mac remains the main pass.

Automatic: `test/accounts.test.mjs` and `test/admin-counts.test.mjs` (every database). Manual: as an admin, set a
runner's role menu to admin: the runner's next page load shows Admin. With only one admin, set your own menu to runner:
"That's the last admin" and the menu stays admin. With two admins, demote yourself: the app goes to the Library and the
Admin link is gone. `chargen admin role <user> admin` does the same from the CLI.

## Vehicles in play (docs/PLAN-play-vehicles.md)
Automatic: `test/play-vehicles.test.mjs` (every database). Manual: on a finished character with 50,000¥, Nuyen →
Vehicles: pick Ford Americar (street 20,000¥), agree 18,000¥, Buy: 32,000¥ left, one history entry; Undo it in the Karma
step. Buy a garage vehicle; the garage list no longer offers it; its page names the character. Sell it (refund = paid;
with the GM's fence mode, 30% of its whole list value). Download "For Foundry": the file name has the character's id
and the key.

## Drone autosofts (1.6.1; sr2e 0.181.0, Rigger 2 0.14.0) — test/workshop-mounts.test.mjs
- [ ] Vehicle Workshop, a drone chassis (try Rotary UAV): the mod list offers TAPS Sharpshooter (1–2) and IPA ClearSight
      (1–3); a sedan refuses them ("drones only"); the Design Points go up by 2,500 per Rating.

## Shop paging (1.7.0) — test/catalog.test.mjs (server paging)
- [ ] Resources, Type = Spell, no search: "Showing 50 of N"; Show more until the end reaches spells starting with W;
      the button goes away at the end. A new search starts again from the top.
- [ ] In play (finished character), Nuyen → buy: "Showing 50 of N" and Show more work the same.

## Spell category foci (1.7.0; sr2e 0.182.0) — test/resources.test.mjs
- [ ] A full magician buys the Spell Category Focus: a "Spell category" select (Choose…, Combat, …); until chosen the
      rules panel says "choose the category of spells it's bonded to (p.137)". Force 2 → 6 Force Points, 150,000¥.
- [ ] The PDF sheet's Foci table says "Bonded to: Combat spells". Download "For Foundry", import: the focus is a
      category focus, Combat, bonded.
- [ ] (1.7.1) A Power Focus Force 2 bought at creation: Magic Pool = Sorcery + 2; the Foundry import shows it active.

## Shop tree and Book menu (1.9.1; 1.8.0's menus replaced) — test/shop-categories.test.mjs
- [ ] Resources, empty search: the tree lists each type with its count. Open Weapon → categories with counts; open
      Firearms → its items with Add; Armor opens straight to its items. A branch over 50: Show more.
- [ ] Type a name: the flat list of matches from every type; clear it: the tree again.
- [ ] With a sourcebook on: the Book menu; pick it: the tree's counts change to that book. Turn the book off: back to
      all books (the tree closes and reloads).

## Edges and Flaws descriptions; wide layout (1.10.0) — test/shop-categories.test.mjs
- [ ] Concept, Companion on: Edges and Flaws are two collapsible lists; each row has its value, one line saying what
      it does, and Add. A bought one shows the same line under its name.
- [ ] At 2560 px wide: the page fills ~1920 px; Resources shows the shop tree left and the bought table right (the
      table stays in view while scrolling); Edges and Flaws side by side. At 1280 px and on a phone: one column, no
      sideways scrolling.

## Every page at every size (1.11.0)
- [ ] At 390, 1280 and 2560 px: no page scrolls sideways (library, catalog, account, admin, help, what's new, an NPC,
      a garage vehicle, a vehicle design, a finished character, sign-in).
- [ ] At 2560 px: library groups in columns; catalog filters in a sidebar that stays in view; NPC in two columns; a
      vehicle design's result box stays beside the form while scrolling the modifications. Help, account, what's new
      and a draft stay a reading column. A missing document and /admin for a non-admin stay narrow.

## Prints are never stale (1.11.1)
- [ ] Print the sheet and the card, change an attribute or buy armor, print again in the same style and font: the
      new PDF shows the change. The same for Print strips after editing a ticked NPC.

## Spells and powers pages (1.12.0)
- [ ] A magician with spells and an adept with powers: Print sheet in every style ends with **Spells and powers**, each
      entry's name with Force or Level, the stats line with its page, and the book's description. A mundane character
      has no such page. The table card has none.
- [ ] An imported Foundry character's spells print their own descriptions.

## Book legend and implant descriptions (1.18.0)
- [ ] Print a character with core, Cybertechnology and Shadowtech items in every style, Letter and A4: every page's
      footer reads "Books: SR2 Shadowrun, Second Edition · ST Shadowtech · CT Cybertechnology" (only the books its
      citations use), right of the page number, and nothing overlaps it. The table card has it too.
- [ ] A character citing many books: the legend wraps over several lines; flow pages end higher; the Record Sheet's
      pages 1–2 keep the book's boxes and put the extra lines in the bottom margin.
- [ ] The description pages list each cyberware and bioware item with its stats line, page and description; Mel
      (Melvin "Mel" Offaleater) shows his bioware and his claws. A table-only Cybertechnology item (e.g. Boosted
      Reflexes) is not listed there. The title says what is there ("Spells, cyberware and bioware").
- [ ] A screen reader reads the legend once, at the end.

## Fohawk header boxes (1.18.1)
- [ ] A priority character: the Fohawk header shows its five letters; the A is pink, wherever it is.
- [ ] A Building Points character, in creation and after finishing: the boxes show RACE, MAGIC, ATTR, SKILLS, RES in
      Building Points (FORCE and EDGES too when used); the biggest is pink; the Creation line says "N of M Building
      Points". Imported (Mel): one box "BP 100" and "Point-based, 100 Building Points", no "?".

## Lifestyle in the header (1.13.0)
- [ ] Print a character with no lifestyle: the header says **Lifestyle: Street**. Buy High: it says **High**. The same
      on the table card and the stat block.

## The character editor after the design critique (1.14.0)
- [ ] Buy cybereyes and an accessory in them, remove the eyes: the Rules check says "Removed Cybereyes"; **Undo**
      brings back both, the accessory still in the eyes. Remove a skill, then change anything: Undo is gone.
- [ ] On a phone (390 px): the bar at the foot shows points, nuyen and "N open" on every step; tap it, choose a
      problem — the bar closes and its step opens. At 60rem and wider there is no bar.
- [ ] Priorities: the cells match the Master Table (p.47); More Metahumans and a shapeshifter change the Race and
      Magic rows.
- [ ] Metatype: each row lists its modifiers (p.44). Resources: the text differs for a mundane, a magician, an adept.
- [ ] Next goes through every step; Finish lists what is open; a finished character has no Next and two tab groups.

## Contact levels (1.15.0)
- [ ] Companion off: a contact's **As** offers Contact (Level 1) and Buddy (Level 2) only. Companion on: also Friend for
      Life (Level 3). Choose it for a free contact: the row says 10,000¥; for a third contact, 5,000¥ for one of the three.
- [ ] With a friend for life, the Companion can't be turned off. The printed sheet says "Friend for Life · Loyalty 3".

## Soft chips (1.17.0)
- [ ] Buy an ActiveSoft. Choose a skill, "+ Add chip", choose a second; reload: both stay. The price doubles.
- [ ] ✕ on chip 1 removes only that chip; the last chip's ✕ is disabled. 20 chips: "+ Add chip" is disabled.
- [ ] A KnowSoft's chips are text boxes.
- [ ] Print the Record Sheet and Classic: one line "ActiveSoft: Firearms, Stealth", R1.
- [ ] Export to Foundry: one item per chip, each with its skill; slot two and see both skills on the Skills tab.
- [ ] An unfinished character made before 1.17.0 with "ActiveSoft ×3": three chips, the first named.

## Softs on the sheet (1.16.5)
- [ ] Buy an ActiveSoft (Pistols, R3), a KnowSoft and a LinguaSoft ×2; print the Record Sheet. Each row reads
  "ActiveSoft: Pistols · R3", the LinguaSoft shows "R6 ×2"; a soft with no skill shows only its name and rating.

## ActiveSoft skill list (1.16.4)
- [ ] Buy an ActiveSoft: Skill is a list of active skills (no Build/Repair, no knowledge or language skills); the pick
      survives a reload and shows on the Foundry export as the chip's skill.
- [ ] A KnowSoft and a LinguaSoft still take any text.

## About page (1.16.2)
- [ ] Signed out and signed in, the footer's About opens the About page: thanks, special thanks, and 12 books with
      their writing and development credits.

## Rules check links and adept spells (1.16.2)
- [ ] With the Magic step open, click a Magic to-do in the Rules check: the page scrolls to the Magic step.
- [ ] A physical adept with Magic 5 takes Magical Talent: Combat Spells: the shop offers Spells; one combat spell at
      Force 4 is clean and spends no Force Points; a second combat spell is an error.
- [ ] A physical adept's shop has no Spells; a full magician's does. An adept's unspent Force Points note names the
      weapon focus (p.124).

## Implant blades (1.16.1)
- [ ] Buy a Retractable Spur (core or Cybertechnology): the sheet's attacks show (Str)M with Unarmed Combat.

## Forged credstick (1.16.0)
- [ ] Neo-Anarchists' Guide on: Gear, Documents & IDs has **Forged Credstick and ID (Fake SIN)**. Rating 4 costs 8,000¥,
      Rating 5 50,000¥; no Rating above 6 at creation; after creation up to 16.
- [ ] The catalog has no Fake SIN or Fake License; a character who owned one can still open, change and print it.
