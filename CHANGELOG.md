# Changelog

Every change people can see goes under **Unreleased** in the same commit. A release retitles that section and its
notes come from it.

## 1.20.2 — 2026-12-21

### Changed
- **Printed PDFs are named after what they print**, not an id: "Berserker-vehicle-sheet.pdf",
  "Melvin-Mel-Offaleater-sheet.pdf" and "…-card.pdf". Letters outside A–Z are left out of the name. Asked for at the
  table.

## 1.20.1 — 2026-12-21

### Added
- **Print a vehicle sheet.** A garage vehicle's page (a book vehicle or a Rigger 2 design) has **Print sheet** in its
  Export box: a PDF in the style, paper and font last chosen on a character's page. It shows the stats with the mods
  applied, a 10-box damage monitor to fill in beside the core book's vehicle damage modifiers (p.109), the weapons on
  their mounts (with any conversion kit), the mods, the cargo, the price and the notes (a book vehicle's own notes
  too). An unfinished design says so at the top and lists what keeps it from being finished.

### Security
- The MySQL driver (mysql2) is updated to 3.25.0 for a High security advisory in 3.24.6 (GHSA-f763-mv98-7rv9). Only
  servers that use MySQL or MariaDB used the affected code.

## 1.20.0 — 2026-12-21 (not released)
The tag stopped at the dependency scan (the mysql2 advisory above); its vehicle sheet is released in 1.20.1.

## 1.19.0 — 2026-12-21

### Added
- **Import a vehicle or an NPC from Foundry.** The Library's button is now **Import from Foundry…**: a character, a
  vehicle or an NPC actor file (Foundry's Export Data). A vehicle goes into your garage. It is rebuilt from the app's
  catalog (a Rigger 2 design from its Workshop choices and mods, a book vehicle from its weapons and cargo), so its
  price and stats are the books', not the file's. Parts the catalog doesn't have, such as after-build customizations,
  are left out; the vehicle's notes list them, and so does the character page beside its Buy buttons. An NPC keeps
  its stat block, items, item effects and biography; every number the app reads is checked first.
- A Foundry download of a book vehicle (from the garage, or bought by a character) now carries its catalog id, so it
  imports back.

## 1.18.1 — 2026-12-20

### Changed
- **A Building Points character's Fohawk header shows the points by part** (Companion p.20–21): Race, Magic, Attr,
  Skills and Res in Building Points, plus Force and Edges when they were used, in the boxes where a priority
  character's letters are. The biggest part is in the accent colour. The split is saved when the character is
  finished, so characters finished before this release, and imported characters, show only the total ("BP 100").
  Asked for at the table.

### Fixed
- **The Fohawk header colours the A priority**, as the original Pink Fohawk sheet did. It coloured the first box
  (Race) whatever its letter.
- **An imported Building Points character's sheet said "? of 100 Building Points"**: the import file doesn't carry
  the points spent. It now says "Point-based, 100 Building Points".

## 1.18.0 — 2026-12-20

### Added
- **A book legend in every sheet's footer**: "Books: SR2 Shadowrun, Second Edition · CT Cybertechnology · …", one
  entry per book code the sheet's citations print (and codes kept in a description, like "SSC p.86"). The same legend
  is on every page, on every style, the table card too. A code from an imported Foundry item that the app doesn't
  know is listed as "not in this app's list". Asked for at the table.
- **What each implant does**: the description pages at the end of the sheet now list every cyberware and bioware item
  with its rating, Essence or Body Cost, page and the book's description, like spells. The pages are titled by what
  they hold ("Spells, cyberware and bioware"); a magician with no implants keeps "Spells and powers". An implant whose
  book entry is only a table row (101 Cybertechnology rows for now) is left out of these pages; its table row is
  still there.

## 1.17.0 — 2026-12-18

### Changed
- **One shop row holds several soft chips** (p.243: one skill a chip). A skillsoft row has a rating and a list of
  chips: "+ Add chip" adds one, ✕ removes one; an ActiveSoft chip picks its skill from the list, a KnowSoft or
  LinguaSoft chip takes any name. The row costs one chip's price per chip. Foundry gets one item per chip, each
  granting its own skill, so each chip slots and counts against the Skillwires as the book says. Asked for at the
  table.
- **The sheet prints a row's chips on one line**: "ActiveSoft: Firearms, Stealth" · R3, on every sheet style and
  the character strip.
- The quantity box is gone from soft rows: three copies of one chip granted the skill once. An unfinished character's
  old row (quantity 3, one skill) becomes three chips, the first named, two to name; a row above 20 becomes 20 chips
  (nothing is paid before the character is finished). Finished characters keep their items as they are.
- In play, buying a soft buys one chip (no quantity).

## 1.16.5 — 2026-12-18

### Fixed
- **Softs on the PDF sheet name their skill or topic** ("ActiveSoft: Pistols", "R3"). The row showed only the name and
  the count, so a player could not tell the chips apart. It now shows the rating too, and the count when there is
  more than one. Reported at the table.

## 1.16.4 — 2026-12-16

### Changed
- **An ActiveSoft's skill is a list, not a text box** (p.243): active skills only, the character's own first, then the
  core book's. KnowSofts and LinguaSofts keep the text box: their skill can be anything. Asked for at the table.

## 1.16.3 — 2026-12-16

### Fixed
- **A cybereye's Essence shows a plain number** (0.3, not 0.30000000000000004): the shop list rounds to the
  thousandth, as the Rules check and the sheet do. Reported at the table.

## 1.16.2 — 2026-12-16

### Added
- **An About page** (footer: About): thanks to the creators of Shadowrun and the writers and developers of every book
  the app uses, with each book's credits as it prints them, and a special thanks to our tester tifakaboom.

### Fixed
- **The Rules check's links always go somewhere.** A line for the step already open now scrolls that step into view;
  before, nothing seemed to happen. The note about an attribute beyond 1.5 × the racial maximum opens Attributes (it
  opened Concept before finishing). Reported at the table.
- **Magical Talent works** (Companion p.33). The spell edges let a character who isn't a full magician learn one spell
  of the edge's category, at Force = starting Magic − 1, and it costs no Force Points. Before, the check refused the
  spell. A second spell of the category, the wrong Force, or a Magical Talent edge on a character without Magic 1 or
  more is an error. Reported at the table.
- **The shop offers spells only to a full magician or a character with a spell talent** (core p.46). A physical adept
  could buy any spell, and the check then called it an error. An adept's unspent Force Points note now says what they are for: bonding a weapon focus (p.124).

## 1.16.1 — 2026-12-14

### Fixed
- **Spurs do (Str)M and roll Unarmed Combat** (core p.101 and p.70). They showed (Str+2)M or (Str+2)L, and the core
  book's spurs and hand razors Armed Combat. The oral spur is (Str)M too. A spur bought before this release keeps the
  old numbers on the sheet and in its Foundry file: the GM corrects it in Foundry.
- The app's copies are now the Foundry system 0.183.1 and the Cybertechnology module 0.3.1.

## 1.16.0 — 2026-12-12

### Added
- **Forged Credstick and ID (Fake SIN)** with a Rating you choose (Neo-Anarchists' Guide p.103): Rating × 2,000¥ up to
  4, × 10,000¥ from 5 to 8, × 50,000¥ from 9 to 12, × 250,000¥ above. Turn on the Neo-Anarchists' Guide to buy it; at creation up to
  Rating 6. Reported by the user: the fake SIN had no way to set its Rating.

### Removed
- **Fake SIN and Fake License** from the core catalog: no page of the core book prints them, and no book on hand prices a
  license. A character who has one keeps it at the price paid.
- The app's copies are now the Foundry system 0.183.0 and the Neo-Anarchists' Guide 0.5.0.

## 1.15.0 — 2026-12-12

### Added
- **Friend for Life contacts** (Shadowrun Companion p.62). With the Companion on, choose **Friend for Life (Level 3)** for
  a contact: 10,000¥ on top of the contact, which may be one of your two free ones.

### Changed
- A contact's Loyalty is its Companion level: contact 1, buddy 2, friend for life 3. A buddy used to print as Loyalty 1.
  A character still in creation gets this at its next change; a finished one keeps the number it has.
- The app's copy of the Foundry system is 0.182.1.

## 1.14.0 — 2026-12-11

### Added
- **Undo for a removal.** Removing an item, spell, skill, Edge, Flaw or vehicle during creation shows "Removed …"
  with **Undo** at the top of the Rules check. It brings back the item with its choices, and anything that went with it
  (a cybereye's accessories). It is offered until the next change.
- **The Rules check stays in view on a phone:** a bar at the foot of the screen shows your points, nuyen and how many
  things are open; tap it to open the whole check. It was below the step, up to several screens down.
- **Each creation step ends with a Next button,** and the Finish step lists what is still open.

### Changed
- **Metatype** shows each metatype's attribute modifiers beside its name.
- **Priorities** shows what each letter buys in its own cell, instead of a separate list under the table; Resources
  shows the nuyen and the Force Points.
- **Resources** explains only the points this character has: a mundane no longer reads about foci and powers.
- A finished character's tabs are in two groups: Karma, Nuyen, Condition and Print, then the creation steps.

## 1.13.0 — 2026-12-11

### Added
- **The printed sheet, the table card and the stat block name the lifestyle** in the header: the one bought, or
  **Street** when none was (p.46). Asked for by the user.

### Fixed
- One unspent Force Point now reads "1 Force Point unspent", not "1 Force Points".
- Missing spaces before a "·" or a bracket are back: in the footer, the NPC and vehicle lines, the design summary and
  the attribute modifiers ("chummer!1.13.0· rules").
- A vehicle's price list no longer breaks an amount across two lines ("1,20 / 0¥").

### Documentation
- The help and the README match the app again: what each sourcebook adds to the shop, Force Points and spell category
  foci, the lifestyle, where Print strips is, NPC Threat dice in Foundry. The help's pictures are new.

## 1.12.1 — 2026-12-11

The v1.12.0 tag was never published: a new test read a locally built catalog that CI doesn't have. 1.12.1 builds it
in the test, and ships 1.12.0's Spells and powers pages below.

## 1.12.0 — 2026-12-11

### Added
- **The printed sheet explains your spells and adept powers.** A magician's or adept's sheet ends with **Spells and
  powers** pages: each spell with its Force, type, range, duration, target, drain and page, and each power with its
  level and choice, then what it does, from the book. Two columns, in the sheet's style, paper and font; long
  descriptions continue on the next column or page. The table card stays one page and leaves them out. Asked for by
  the user.

## 1.11.1 — 2026-12-11

### Fixed
- **Print sheet, Print card and Print strips always show the character as it is now.** After the first print, some
  browsers showed the same PDF again, even after edits; only a new font or style gave a fresh one. Each click now opens
  a new address, so the browser can't reuse an old copy. (The server always made a fresh PDF; this was the browser's
  copy.) Reported by a player: "the table card isn't updating past the first draft".

## 1.11.0 — 2026-12-10

### Changed
- **Every page fits the screen it is on.** The work pages (the library, the catalog, admin, and every character, NPC
  and vehicle) now grow with the window up to about 1920 px, like the character editor in 1.10.0. Where a page has
  independent parts, wide screens put them side by side:
  - **Library:** characters, NPCs, vehicles and drafts in columns.
  - **Catalog:** the search, kind and book filters in a sidebar that stays in view beside the list.
  - **NPC:** attributes, magic, ratings and experience beside skills, gear, notes and export.
  - **Vehicle:** cargo beside price, notes and export; a **vehicle design** keeps its result (stats, Design Points,
    price, Save) in a column beside the form.
  Reading pages (help, what's new, account, sign-in, drafts) keep a readable column; help is a little wider for
  its screenshots. Phones are unchanged. Asked for by the user.

## 1.10.0 — 2026-12-10

### Changed
- **Edges and Flaws say what they do.** The drop-down is now two lists, Edges and Flaws, each row with its value, a
  one-line description and an **Add** button; a bought Edge or Flaw shows its description too. Asked for by the user.
- **The character editor uses a big screen.** It grows with the window up to about 1920 px (it stopped at about
  1150 px). On wide screens (about 1600 px and more) the Resources shop and the list of what is bought sit side by
  side, the bought list staying in view while you browse, and the Edges and Flaws lists sit side by side. Text keeps
  a readable line length; phones and small windows are unchanged. Asked for by the user.

## 1.9.1 — 2026-12-10

The v1.9.0 tag was never published: CI's accessibility scan still searched for the shop's old placeholder. 1.9.1
fixes the scan, which now also opens a branch of the tree.

### Changed
- **The Resources shop is a tree, like a Foundry compendium.** Open a type (Weapon 63), then a category (Firearms 32)
  to see its items; a type with no categories (Armor) opens straight to its items. Items load when a branch opens,
  50 at a time. Typing in the search box shows the matching items from every type instead. The Type and Category
  menus of 1.8.0 are gone; the Book menu stays and filters both. Asked for by the user.

## 1.8.0 — 2026-12-10

### Added
- **The Resources shop has Category and Book menus.** After a Type, pick a Category: weapons by kind (Firearms,
  Melee, Bows & thrown, Grenades, Heavy, Vehicle weapons), cyberware by Headware / Bodyware / Cyberlimbs, gear by
  its kind (Electronics, Security, Medical…), spells by category, vehicles by kind. Each choice shows how many items
  it holds. With sourcebooks on, the **Book** menu shows one book at a time. Asked for by a player.

## 1.7.1 — 2026-12-10

### Fixed
- **A Power Focus bought at creation added nothing to the Magic Pool.** The app bonded it but left it inactive, and
  only an active power focus adds dice. Every focus bonded at creation now starts **active**, on the sheet and in the
  Foundry export (RULINGS R24). Reported by a player.

## 1.7.0 — 2026-12-10

The v1.6.2 and v1.6.3 tags were never published (a new dependency advisory, then a new base-image CVE). 1.7.0 carries
their changes.

### Added
- **Spell category foci** (core p.137; reported by a player building a destruction mage). The Resources shop lists the
  **Spell Category Focus** (Force × 75,000¥): choose its **Spell category** (Combat, Detection, Health, Illusion or
  Manipulation); bonding costs 3 × Force in Force Points. The sheet's Foci column, now "Bonded to", prints "Combat
  spells", and the Foundry export carries the category. The core **Spell Focus** is now named **Specific Spell Focus**.

### Fixed
- **The Resources shop showed only its first 30 items** (spells stopped at D), and the in-play shop only 20. Both now
  say "Showing N of M" and have a **Show more** button that loads the next 50, so the whole catalog can be browsed.
  Reported by a player.

### Security
- `minimatch` (via @fastify/static → glob) 11.0.8 → 11.0.10 for GHSA-3924-r96c-gp9w (low).
- The image's distroless base is the current rebuild, for the glibc fix CVE-2026-136270 (high; libc6 2.41-12+deb13u6).

### Changed
- Content pins: sr2e v0.182.0, Grimoire v0.6.0 (its two spell foci now have the core prices).

## 1.6.1 — 2026-12-04

### Added
- **Drone autosofts in the Vehicle Workshop:** TAPS Sharpshooter (Ratings 1–2) and IPA ClearSight (Ratings 1–3) can be
  designed into a drone, also a rotor or vectored-thrust drone, at Rating × 2,500 points (Rigger 2 p.99–100; sr2e
  0.181.0, Rigger 2 0.14.0). Other chassis refuse them; higher ratings are the gamemaster's (R20).

### Changed
- Content pins: sr2e v0.181.0, Rigger 2 v0.14.0.

## 1.6.0 — 2026-12-03

### Added
- **Other books' weapons on a design's mounts:** the Vehicle Workshop's weapon picker now lists the firearms and heavy
  weapons of the Street Samurai Catalog, Fields of Fire, Corporate Security Handbook, Cyberpirates and Neo-Anarchists'
  Guide, with their conversion kits (Rigger 2 p.131–135; sr2e 0.180.0).
- **Missile/rocket mounts:** a design can install External and Internal Missile/Rocket Mounts and load missiles and
  rockets on them (one item each, list price). A ground vehicle carries up to its Body on external mounts; internal
  mounts take 3 CF per 2 missiles; the summary shows the Signature with the mounts (p.133).

### Changed
- **A design with weapon mounts takes the security- or military-grade Mark-Up multiplier** (Rigger 2 p.131). A saved
  design with mounts and neither multiplier is now unfinished until one is set, and its price rises.

## 1.5.4 — 2026-12-03

### Changed
- **Print strips has one bar above the Library's groups**, not a button at the foot of the NPCs group. Tick
  characters and NPCs in any group; the bar shows how many are ticked, **Print strips** and **Clear**, and stays at
  the top of the window while you scroll a long list.

## 1.5.3 — 2026-12-03

### Changed
- **Content: the system moves to v0.178.0.** An **Encephalon** now adds Intelligence by its level (+1/+1/+2/+2 for
  Levels 1–4, Shadowtech p.49), as Foundry does since v0.177.0, so Reaction and the pools follow. A character with an
  Encephalon shows the same Intelligence here and in Foundry.

## 1.5.2 — 2026-12-03

### Changed
- **Print NPC strips** sits at the foot of the NPCs group (in Characters when you have no NPCs), not under the
  whole list.

## 1.5.1 — 2026-12-03

1.5.0 was tagged but never released (its CI failed: a test needed the built catalog; CodeQL flagged the
tag stripping). 1.5.1 is the first release with these changes.

### Added
- **NPC strips**: tick characters and NPCs in the Library and **Print NPC strips** — the core book's NPC strip page
  (p.312), five to a page: name, Attributes with Reaction and Initiative, the Stun and Physical condition monitors
  (wound levels, penalties, overflow) and Weapons / Spells / Notes (pools or Threat Rating, armor, skills, weapons with
  damage, modes, ranges and ammo, spells, powers, ware, gear, Professional Rating, the book description, your notes).
  Up to 25 at a time; what doesn't fit a notes box continues after the strips, never cut.
- The Library has a **Filter** box (part of a name) and groups its list by kind — Characters, NPCs, Vehicles,
  Drafts. Each group opens and closes; its heading shows how many it holds ("3 of 12" while filtering). This
  browser remembers which groups you closed.

### Changed
- Every PDF stops at 30 pages while it is drawn (it was checked after drawing), so an oversized print is refused at
  once.

## 1.4.0 — 2026-12-02

### Added
- **Record Sheet** print style: the core book's Character Record Sheet (p.285–286), the same boxes in the same places
  on two pages — header with the Shadowrun logo, Attributes, the two ten-box condition monitors with the wound levels
  and penalties, Karma, Skills, Dice Pools, Armor/Gear, Spells, Cyberware, Weapons (with the book's range and ammo
  columns), Character Sketch (the portrait), Notes, Contacts, Game Notes/Gear, Vehicle and Cyberdeck — filled from the
  character, unused lines left blank for pencil. A box takes whole rows only; what doesn't fit continues from page 3,
  never cut. Letter and A4 each have their own measured layout. The table card prints in the style too. Sex, age and
  description stay blank (the app doesn't record them). A name too long for the NAME box is refused with a message
  to print in Classic.

## 1.3.4 — 2026-12-02

### Security
- cross-spawn (a development dependency, via eslint) updated to 7.1.2 for GHSA-ghv9-86vm-4v8m (critical). It never
  reached the image, but the release's dependency scan rightly refused it, so 1.3.3 was never published as an image.
  Two November scan exceptions that no longer match anything were removed.

### Changed
- Content pin: sr2e-foundryvtt v0.176.0 (Rigger 2 advanced options; nothing in character creation changes). The
  parity fixtures carry to v0.176.0.

## 1.3.3 — 2026-12-02 (not published: its dependency scan failed; see 1.3.4)

### Changed
- Content pin: sr2e-foundryvtt v0.174.0 (the security rigger: a new CCSS item type in Foundry; nothing in character
  creation changes). The parity fixtures carry to v0.174.0.

### Fixed
- The daily content sync no longer fails its run each time the system releases. In the sync run only, a fixture
  still at the pin the sync is moving FROM skips its version-stamp test (every value is still compared); the pull
  request says to carry or re-export the fixtures, and CI holds the merge until that is done.

## 1.3.2 — 2026-11-27

### Changed
- Content pin: sr2e-foundryvtt v0.173.1 — the Medkit is 200¥ (the Street Gear price, p.263; it was 300¥), a new
  Medkit Supplies item (50¥), and the Trauma Patch's availability and Street Index from the same list.

## 1.3.1 — 2026-11-27

### Fixed
- NPC page: the "Use" buttons beside the Threat Rating helpers (and every other button in a row of labelled fields)
  line up with the fields, not the labels; "Keep" for a book's Professional Rating range is no longer wedged inside
  the sentence.
- Tests: each test file drops the test databases of earlier runs that nobody is connected to, so a long-lived local
  Postgres/MySQL container no longer fills up (Postgres ran out of shared memory, error 53100).

## 1.3.0 — 2026-11-27

### Changed — NPC Threat dice roll in Foundry (system 0.172.0, core p.187)
- The content pin moves to sr2e-foundryvtt v0.172.0, which rolls an NPC's Threat dice.
- An NPC with a Threat Rating above 0 exports with **Roll Threat dice** on: Foundry adds its Threat dice to every
  test and gives it no Dice Pools. The export no longer adds a "roll these dice by hand" line to the biography.
- The NPC page shows the Combat and Astral Combat Pools as "not used" when the NPC has a Threat Rating, and its note
  and Help say Foundry now rolls the dice.

## 1.2.0 — 2026-11-27
- Added: **background textures** (docs/PLAN-textures.md). Each theme gets a quiet texture behind the page — Cyberpunk:
  rain on the glass, a neon wash or a Matrix grid; Terminal: scanlines, a phosphor glow or a dot matrix; Cybernoir:
  film grain, venetian blinds or rain-dark glass; GeoCities: a starfield tile, graph paper or paper fibre. Choose it
  on **Account → Background** (or None); each theme keeps its own choice. On by default (rain, scanlines, blinds,
  starfield). Cards and fields stay plain; nothing moves; Windows High Contrast shows no texture; every texture keeps
  text and borders at WCAG AA at its darkest and lightest spot.
- Changed: the page opens in your theme and texture at once (a small start-up script), and signing out returns the
  device to the default look.

## 1.1.1 — 2026-11-27
- Fixed: the Docker image didn't build: its build stage lacked the banter files and the changelog the client now
  bundles, so the 1.1.0 build failed.

The 1.1.0 build did not publish; this release carries all of 1.1.0 below.

## 1.1.0 — 2026-11-27 (not published)
- Added: **Help** in the app (docs/PLAN-help-footer.md): how to use every feature, with pictures — getting started,
  building a character, play, printing, Foundry, the garage, the Workshop, NPCs, drafts, the catalog, your account,
  accessibility and the admin's tasks. Every page has a **How this works** link to its own topic; Help works signed out
  too.
- Added: **a footer** on every page: the app's version (and, signed in, the rules content this node runs), links to
  Help, Accessibility, **What's new** (a page of the latest releases, from this changelog) and **Report a problem**
  (tell your node's admin), and an unofficial-fan-project notice.
- Added: **the Shadowland board** (PLAN.md U11, now in the footer): a short thread of in-character banter that fits
  where you are (the page, the character's step, metatype and choices), new on every page, revealed line by line like a
  live board. Pause shows the whole thread; Hide banter (or Account → Banter) turns it off; it never animates with
  "reduce motion", and screen readers get the whole thread at once, never interrupted. 156 original lines. Never on
  a sheet or an export.
- Fixed: a Rigger 2 design showed "unsaved changes" as soon as it opened (a menu filled in an empty field).
- Fixed: the NPC experience preview names attributes properly ("Body", not "body").
- Changed: an address with an ordinary `#anchor` keeps it (only one-time link secrets are wiped).

## 1.0.0 — 2026-11-27
The first release without the beta tag.
- Added: **accessibility** to WCAG 2.2 AA (docs/ACCESSIBILITY.md, docs/PLAN-a11y.md). A skip link; each page has its
  own title, and moving to a page puts focus on its heading and announces it; form errors are tied to their fields
  and focused; a control that saves keeps keyboard focus; tables have headers and captions; nothing scrolls sideways
  at 320 px or clips at 200% text; Windows High Contrast keeps borders and focus; no motion with "reduce motion".
- Added: **tagged PDFs**: the printed sheets and the table card read in order with a screen reader — headings,
  tables with headers (a small header row now names each table's columns), the condition monitors as "N of M boxes
  marked", page numbers skipped.
- Added: an automated accessibility check in CI (every page, every theme; axe-core and keyboard/focus/reflow/motion
  checks). The manual screen-reader pass is still to do (docs/QA-PLAN.md).
- Fixed: the NPC page crashed in the browser (beta.18). A character imported from Foundry crashed on its Karma step.
- Fixed: the Library's Start button (and every form row) lines up with its fields.
- Changed: the daily content sync closes its own pull request when main already has that content or newer.

## 0.1.0-beta.18 — 2026-11-27
- Added: **the NPC builder** (docs/PLAN-npc-builder.md, core p.187, RULINGS R22). A new kind of document, the NPC:
  start blank or from one of the core book's 22 contacts or 7 archetypes, edit any value, add skills (from the catalog
  or your own) and any catalog item from any book. Apply p.187's **experience** formula with a preview, set a **Threat
  Rating** from a Skill Success Table difficulty or the team's Karma, and a **Professional Rating** with its withdrawal
  point. Download it for Foundry as an NPC actor; Foundry prepares it to the same numbers the page shows (one shared
  engine, the system's npc-rules.mjs). The Admin page counts each user's NPCs.
- Changed: pins the Foundry system v0.171.0.

## 0.1.0-beta.17 — 2026-11-27
- Added: **admins can change a user's role** after the account is made — on the Admin page (a role menu on each user)
  or with `chargen admin role <user> user|admin`. It applies at once, is written to the audit log, and the last admin
  can't lose the role. An admin who demotes themself leaves the Admin page.

## 0.1.0-beta.16 — 2026-11-26
- Fixed: a vehicle sale now looks up the vehicle by the character's own key, not the key in the request (the
  security scan flagged the old form), so the beta.15 build failed its checks.

The 0.1.0-beta.15 build did not publish (its CodeQL check failed); this release carries all of beta.15 below.

## 0.1.0-beta.15 — 2026-11-26 (not published)
- Added: **buying and selling vehicles in play.** A finished character's Nuyen step buys a core vehicle or a finished
  vehicle from the garage at the price agreed, with the street price shown (the vehicles' Street Index, core p.264),
  and sells vehicles bought in play (refund, or a fence's percentage of the whole list value). Each is a history entry
  with Undo, and each vehicle downloads for Foundry. Creation's vehicle budget doesn't change (R21).
- Content: pinned to sr2e v0.170.0 (a vehicle's Street Index).

## 0.1.0-beta.14 — 2026-11-26
- Added: the Admin page's user list shows how many characters, vehicles and drafts each user has made, and how many
  are in their trash (it showed one total).

## 0.1.0-beta.13 — 2026-11-26
- Added: **weapons on a design's Rigger 2 mounts** (Vehicle Workshop part 3; R2 p.131–135). Each fixed mount, pintle,
  ring mount or turret on a design lists what it holds and takes a weapon by the book's rules: hardpoints and
  firmpoints, one weapon per fixed, pintle or ring mount, a turret's Weapon Value. A personal firearm on a fixed mount
  or a turret brings its Firearm Conversion Kit (its Design Points count); a weapon on a fixed mount weighs on the
  Load. Weapons are bought at their list price. Core-book weapons and Rigger 2's vehicle weapons for now.
- Content: pinned to sr2e v0.169.0 (the mount rules) and Rigger 2 v0.12.3 (conversion kit prices).

## 0.1.0-beta.12 — 2026-11-26
- Fixed: the Rigger 2 design tables were left out of the repository (an ignore rule meant for the app's data folder
  matched them), so the beta.11 build had no tables and failed.

The 0.1.0-beta.11 build did not publish (its CI failed); this release carries all of beta.11 below.

## 0.1.0-beta.11 — 2026-11-26 (not published)
- Added: **the Workshop** (Vehicle Workshop part 2). Design a vehicle from scratch by the Rigger 2 rules (p.108–146):
  chassis, power plant, design options, modifications and Mark-Up, with a live summary, priced by the same engine as
  Foundry's Vehicle Workshop. The download opens in Foundry's Workshop. A character buys a finished design at creation
  (Rigger 2 and each modification's book on) or links it.
- Changed: a garage vehicle needs each of its items' books on the character that buys it, and those books stay in use.
- Content: pinned to sr2e v0.168.0 (the Workshop's rules file); the Rigger 2 design tables join the catalog.
- Added: the core **Vehicle Weapons** (Autocannon, Vehicle Launcher, Water Cannon; p.253) in the Garage's hardpoint
  list. They are built for vehicles, so a mount doesn't double their price.
- Content: pinned to sr2e v0.167.0 (the Vehicle Weapons).

## 0.1.0-beta.10 — 2026-11-26
- Added: **the Garage**. Vehicles are their own documents in the library: start one from a core-book vehicle, mount
  weapons on its hardpoints and firmpoints by the core rules (p.251–253; a mounted weapon costs double), load cargo,
  write notes, and export it to Foundry. A character can **buy** a garage vehicle at creation (its whole price) or
  **link** one at any time; linked vehicles print on the sheet and the stat block.
- Content: pinned to sr2e v0.166.0 (core vehicle weapon mounts, for the Garage).
- Changed: the greeting is **"Hoi, chummer!"**, with the comma English puts before a word of direct address.
- Changed: **a new sign-in page**: original painted art of a runner team on a rainy Seattle street beside the
  "Jack in" form, in every theme; a banner above the form on phones. The form itself is unchanged.

## 0.1.0-beta.9 — 2026-11-26
- Added: **two new sheet styles**, **Printout** (mono headings, dashed rules, light grey bands on every other row)
  and **Dossier** (serif headings, thin double rules), for the sheet and the table card. Both keep Classic's layout;
  the readable font still replaces their heading fonts.
- Changed: **Fohawk is the default sheet style** (sheet, card and Print tab). The Print tab asks once more on each
  device: its old saved style was written even when nobody chose it. A character too large for Fohawk still gets the
  message to print it in Classic.
- Added: **three new site themes**, Cyberpunk (now the default), Cybernoir and GeoCities retro (light), beside
  Terminal. Choose one under **Account → Look**; it follows you to other devices. Every theme passes the WCAG AA contrast checks.
- Content: pinned to sr2e v0.164.3. The core weapons now match the book: the Ingram Smartgun costs 950¥ with
  Concealability 5; the Ares Light Fire 75 is the printed Light Fire 70; the H&K VP225, Combat Knife and Baseball Bat
  are gone (no book prints them; use the Knife for a combat knife). A draft that already holds one of them keeps it.
- Docker: the runtime base image is the rebuilt distroless Node 26 image, which carries Debian's zstd fix
  (CVE-2026-124851); its Trivy exception is removed.

## 0.1.0-beta.8 — 2026-11-25
- **Fixed: exported magicians and adepts now carry their Magic Rating.** Foundry doesn't compute it, so a character
  made here arrived in Foundry with Magic 0 (an adept's powers then reported over budget). The export writes the
  Essence-based rating unless the character already holds one.
- Added: the Grimoire's and the Corporate Security Handbook's adept powers (sr2e 0.162.0): Attribute Boost (choose the
  attribute), Body Control, Missile Parry, Mystic Armor (adds to Impact armor), Suspended State, Enhanced Perception
  (its three tier items priced together) and Extended Missile Parry. Enhanced Centering waits for initiation.
- Changed: the power-point budget's own reports (a choice not made, a limit passed) now show at creation, as in play.
- Content: pinned to sr2e v0.162.0 and Grimoire v0.5.1.

## 0.1.0-beta.7 — 2026-11-25
The 0.1.0-beta.5 and beta.6 builds did not publish (the image scan failed); this release carries all of beta.5 below.
- Security: a zstd finding in the base image (Debian's fix not yet in distroless) is accepted until 2026-12-09: the
  app never loads that library (Node bundles its own zstd).

## 0.1.0-beta.6 — 2026-11-25 (not published: the image scan failed)
- Security: the image's base moves to the newest distroless Node 26 (Debian's zstd fix). Two OpenSSL QUIC findings
  with no fix yet are accepted until 2026-12-26 (`.trivyignore.yaml`): the app never uses QUIC.

## 0.1.0-beta.5 — 2026-11-25 (not published: the image scan failed)
- Added: the built-in device in a cyberlimb (core p.261). Choose one of the character's gear items; it goes inside the
  limb option, which costs 4 × the device's price (RULINGS R15).
- Added: the simple replacement limb (core p.249, Cybertechnology p.98): plain cyberware, 1 Essence, 50,000¥, with no
  cyberlimb rules (Cybertechnology p.49; RULINGS R16).

## 0.1.0-beta.4 — 2026-11-20
- Added: the Reflex Recorder (General and Concentration, Shadowtech p.27). Choose the Active skill it learns; the
  Concentration size learns that skill's concentration. Two recorders on one skill are refused (not cumulative).
- Added: the Toxin Exhaler (Shadowtech p.32). Choose its toxin; the price is 30,000¥ + 100 doses of it (RULINGS R14).
- Added: the delta cyberware grade (Cybertechnology p.44): Essence ×.5, price ×10, with Cybertechnology on. A warning
  says the GM decides: only a delta clinic installs it, and a corp has to want the character there.

## 0.1.0-beta.3 — 2026-11-20
The 0.1.0-beta.2 build did not publish (its CI failed); this release carries all of beta.2 below.
- Fixed: an item's notes on the printed sheet lose a broken tag fragment too, not only whole tags.
- Tests: the implant-weapon loader test builds its own catalog, so it runs without a local `catalog/`.

## 0.1.0-beta.2 — 2026-11-20 (not published)

### Added
- **Implant weapons** (docs/PLAN-M5l.md): the six cyberguns and the Cyberarm Taser can be bought, and every implant
  weapon (cyberguns, taser, CyberSquirt, oral gun and dart, eye gun, dart and tool laser) now comes with its weapon, so
  its attack shows on the sheet and travels to Foundry. A cybergun in a natural limb costs the p.52 table's Essence; in a
  cyberlimb none. In play an implant and its weapon are bought, sold and undone together; a spare's weapon has no attack
  until surgery.
- **Bioware with its own rules** (docs/PLAN-M5k.md): the Synaptic Accelerator, Muscle Augmentation, Orthoskin, the
  Suprathyroid Gland, the Adrenal Pump, Enhanced Articulation, the Cerebral Booster, the Damage Compensator and the
  Pain Editor. Cyberware cuts a pump's or suprathyroid's bonus (Cybertechnology p.56–57), muscle augmentation beside
  full cyberlimbs costs less Body and nuyen, Enhanced Articulation's Reaction is lost to cyberlimbs, Orthoskin adds
  armor, and the sheet shows the Rigger 2 Task Pool and the articulation skill die — as Foundry computes them (a
  parity fixture). The synaptic accelerator follows the books (RULINGS R13). Still waiting: the Reflex Recorder and
  the Toxin Exhaler (their choices).
- **Cyberlimbs** (docs/PLAN-M5j.md): cyberarms, cyberlegs, forearms, lower legs, hands, feet, the cybertorso and
  cyberskull (core and Cybertechnology), each with its side; and their Strength, Quickness and Body enhancements, the
  core Increased Strength (rated), built-in smartlinks, coverings, the External Mount, the Magnetic System and the
  DNI, each built into a limb. Strength and Quickness become the four limbs' averages, a complete pair adds Body, the
  limb Essence and prices (partial limbs, the 10 % surcharge, the troll and torso rules) follow Cybertechnology
  p.30–31 and p.49–52, as Foundry computes them (a parity fixture). The rules check reports a missing side, an option
  not in a limb, overlapping limbs and a duplicate enhancement. Still waiting: built-in devices, cyberguns and the
  taser, the limb cyberdeck, the simple replacement limb, hydraulic jacks and foot anchors.
- **Implants with their own rules** (docs/PLAN-M5i.md): with Cybertechnology on, the shop offers wired and boosted
  reflexes, Reaction Enhancers (+6 at most counts, p.38), move-by-wire, the reflex trigger, muscle replacement, dermal
  plating and sheathing, body plating, bone lacing (it raises the Unarmed Strike), datajacks, commlinks, cyberears,
  cranial bombs and the eye laser designator. Their values match Foundry's (a parity fixture). The rules check warns
  when move-by-wire meets a reflex enhancer. The sheet shows the Rigger 2 Control Pool beside the core one when they
  differ (Rigger 2 is a Foundry world setting). Still waiting: cyberlimbs, Cybertechnology cybereyes, the encephalon
  and rigger modules, the tactical computer, skillwires, the cranial deck.
- **The Foundry connector** (docs/PLAN-M7.md): download a character, or a vehicle bought at creation, as a Foundry
  actor file for Foundry's Import Data; import a finished character from Foundry's Export Data into the library.
- **Sum-to-10 priorities** (Shadowrun Companion p.20): with the Companion on, the Priorities step offers the
  sum-to-10 method (A 4 … E 0, letters may repeat, at most 10 in all), stored where Foundry keeps it
  (`system.chargen.priorityMethod`).
- **Point-based design** (Companion p.20–21; RULINGS R12): the Priorities step's third method. The GM's Building
  Points buy the metatype, magic, attributes (2 per point), skills (1 per point), a nuyen tier and traded Force Points;
  the total and each part show; an overrun is an error; Edges and Flaws can be priced in Building Points (GM option).
  The same budget runs in Foundry's creation panel.
- **Sourcebook cyberware and grades** (docs/PLAN-M5f.md): with their books on, the shop offers plain cyberware from
  Cybertechnology, the Street Samurai Catalog, Cyberpirates, Rigger 2, Corporate Security and Shadowtech (limbs and
  implants with their own rules wait). With the SSC on, cyberware can be alpha or beta grade (SSC p.98: Essence ×0.8
  / ×0.6, price ×3 / ×7; not Shadowtech's, p.40). Cyber weapons now show in the attacks.
- **Bioware** (Shadowtech; docs/PLAN-M5e.md): with Shadowtech on, the creation shop offers the bioware whose effects
  the app computes as Foundry does (Tailored Pheromones, filters, Symbiotes, Synthacardium…), with its rating and grade
  (cultured ×0.75 Body Cost, ×4 price; neural always cultured). The Body Index is derived and printed; the Awakened pay
  it in Essence; overstress is a warning; Toxin Extractor, Pathogenic Defense and Mnemonic Enhancer can't be rated
  over the unaugmented Body. Bioware with its own rules (Adrenal Pump, Pain Editor, Orthoskin…) comes later.
- **Edges and Flaws** (Shadowrun Companion p.22–35; RULINGS R11): with the Companion on, the Concept tab lists its 86
  Edges and Flaws (and, with those books on, Cyberpirates' and Rigger 2's, valued from their own pages). Each takes
  a value from the book's table (the magically active values for Blind, Bio-Rejection and
  Sensitive System), an attribute where needed and a detail; they must balance to 0. Bonus Attribute Point, Exceptional
  Attribute, Bonus Skill Point, Bonus Force Point and Extra Contact change the creation budget; Lightning Reflexes and
  Will to Live change Reaction and the overflow. The rules check cites the Companion's pages (shapeshifter problems
  now do too), and the sheets list the Edges and Flaws.
- **A favicon**: amber circuit-board traces on the terminal theme's dark background (SVG, with ICO and Apple touch
  icon fallbacks), so the app's tab is easy to find.
- **Shapeshifter characters** (Shadowrun Companion p.36–38; RULINGS R10): with the Companion on, pick a species on
  the Metatype step. The character uses the shapeshifter priority table (Race A; Magic B magician, C adept), buys base
  attributes up to 6 with the human-form modifiers on top, and shows both forms on the Attributes tab and the sheets
  (with the animal form's Reach, Initiative and dermal armor). No free contacts, no cyberware, no allergy points;
  the Karma Pool starts at 1.
- **Metavariants** (Shadowrun Companion p.39–44; RULINGS R9): with the Companion turned on, the Metatype step lists
  each metatype's variants with their modifiers and page. The character takes the variant's own racial modifiers
  (a Cyclops +6 Strength) with the base metatype's priority and maximums; the sheets print "Troll (Cyclops)" and the
  variant's notes. The GM's oni option allows Race B for a magical oni (p.42). Foundry applies the same variant data.
- **Sourcebooks** (roadmap item 5, first part): tick the books your table uses on the Concept tab. The creation shop
  and the Nuyen shop then list those books' weapons, armor, ammunition, gear and spells (Street Samurai Catalog guns,
  Grimoire spells, Fields of Fire gear…), with each row's book and page. Entries with rules the app doesn't compute
  yet (drugs, skillsofts, items with active effects or special rules) aren't offered; metatypes, Edges and Flaws,
  sourcebook cyberware and bioware come later. A Corporate Security maglock rated above 6 is bought after creation.
- **Condition after creation** (core p.111, p.114; Cybertechnology p.53; RULINGS R8): a finished character has a
  **Condition** step. Record damage and healing on the Physical and Stun monitors (Stun rolls into Physical, Physical
  into the overflow; the page shows the wound level, the injury modifier, and unconscious/dying/dead); use rounds from
  a box of ammunition; install spare cyberware by surgery — the surgeon's successes change the implant's Essence, the
  procedure's category sets the fee and the wound (each can be left off), and the surgery can be undone. The printed
  sheet and the stat block mark the wounds. Installed cyberware can no longer be sold.
- **Archive a character**: hide it from the Library's main list without deleting it (an **Archive** button on each
  Library row and on the Concept tab). It moves to an **Archived** list, stays editable, is never purged, and
  **Unarchive** brings it back. Database migration `004-archive` adds a column; it runs on start.

### Changed
- Cyberware Essence is now the Foundry system's own calculation: Muscle Replacement beside full cyberlimbs costs 20%
  less Essence per limb (Cybertechnology p.57), as Foundry already counted it.
- **The character page is tabbed**: each step is a tab (Karma and Nuyen first once a character is finished), with a
  count of what's left to do on each; the Rules check stays beside them and opens the tab of any problem you click.
  Printing (style, paper, font, the full sheet, the stat block and the table card) moved to a **Print** tab, so the
  page header is just the name. The open tab is remembered per character.
- **Deleting a character asks you to type its name** first (it was one click), and says it can be restored from the
  Library's Deleted list for 30 days.

### Changed
- "Wrong origin" now says which address `BASE_URL` expects and which one the page was opened at (and the server
  logs it), with a README troubleshooting section.
### Added
- **Nuyen after creation** (core p.184, p.188; RULINGS R6, R7): a finished character has a **Nuyen** step. Record
  money received or paid; buy weapons, armor, gear, ammunition, cyberware and programs — the street price is shown
  (list × Street Index) and you enter the price you agreed; sell what you own — by the GM's setting (Admin → Rules),
  either a refund of what was paid or a fence (30% of the list value, 10–50% in steps of 5). Cyberware bought now is a
  spare until surgery. Every change is in the history with Undo; the sheets print the history so the GM can read it.
- **Karma after creation** (core p.190–191): a finished character has a **Karma** step. Award Karma (one-tenth of
  Total, rounded up, is the Karma Pool; the rest Good Karma); raise an attribute (its new rating, double above the
  racial maximum with the GM's approval), a skill (2 ×, a language 1 ×), a Concentration (1.5 ×) or Specialization
  (1 ×), add a named one, or learn a new skill (1). Every change is in the character's history, and the latest can be
  undone. Prices come from the Foundry system's own function, so both agree. Finishing now freezes skill ratings as
  Foundry does, and the sheets show Good and Total Karma.
- **Vehicles and drones at creation** (core p.46, p.264): search the Vehicle type and add one at its list price;
  the character keeps the vehicle's complete data (for the Foundry connector) and Foundry's purchase receipt, so the
  budget is the system's. A vehicle the book lists as "Restricted" can't be bought. The full sheet and the stat block
  list each vehicle's Handling, Speed, Body, Armor, Signature and Pilot. The catalog build writes `vehicles.json`
  (checked by its own checksum).
- **Contacts, extras, lifestyle, allergy, programs and finishing** (core p.43–47): two free contacts, then
  5,000¥ each; one buddy (10,000¥); a gang or tribe (50,000¥, 2D6 members rolled by the server); followers (200,000¥,
  five different archetypes); a lifestyle with months paid ahead (none = the street); a metahuman's allergy and its
  bonus points; programs up to Rating 6. **Finish** turns unspent Resources into nuyen at 10:1 plus 3D6 × 1,000¥ rolled
  by the server, closes creation (name, notes and the table card stay editable), and marks the starting money as
  given so Foundry doesn't offer it again. The budget is now the Foundry system's own `chargenBudget`.
- **Physical adept powers** (core p.124–126): buy the core book's powers in Resources, priced in power points by the
  Foundry system's own tables (Combat Sense, Increased Reflexes and Reaction, Improved Physical Attributes, Improved
  Ability on one of your skills, Improved Physical Senses by naming them, Killing Hands, Pain Resistance, Astral
  Perception). The rules check shows power points against the Magic Rating and reports what the book limits. Combat
  Sense adds its dice to the Combat Pool on the sheet.

### Documentation
- A user guide in the README: building a character, running the image (pull, settings,
  compose, reverse proxy, first admin, updates), databases (SQLite in depth, PostgreSQL, MySQL/MariaDB), backups and
  restore, admin commands. README and OPERATIONS updated for the beta.

### Fixed
- **An implant weapon had no attack**: the CyberSquirt, oral gun and dart and the eye weapons were bought without
  their weapon item.
- **Point-based design starts with the GM's defaults** (100 Building Points, 500¥): choosing the method stored none,
  so the rules check said "Choose a nuyen tier" while the page showed 500¥.
- **Library**: the Foundry import is a proper button (the file chooser showed as the browser's grey default), with a
  focus ring and space above it; the intro names all three creation methods.
- **Character page**: the Sourcebooks note no longer says only weapons, armor, gear and spells are offered; a long
  checkbox label wraps beside its box; with the GM's Building Points option on, Edges and Flaws say they cost Building
  Points instead of "balance to 0".
- **Attributes floor at 1**, as in Foundry: a troll's Charisma of 1 (racial −2) showed 0.
- **The fist survives the trip to Foundry**: Foundry's Import Data replaces a new actor's items, so a character
  from the app arrived without the Unarmed Strike every Foundry character has. The export now carries one, and the
  sheet shows it.

## 0.1.0-beta.1 — 2026-11-18

First beta, for a table demo. Character creation covers priorities, metatype, magic, attributes, skills and
Resources (gear, cyberware, spells, foci); adept powers, contacts, lifestyle and the finish step come next.

### Fixed
- Physical adepts get the Resources priority's Force Points and can bond a weapon focus at creation: an adept is a magician (p.124, p.46). Other foci and spells stay refused for them.
- The 30-day purge of deleted documents could remove a document restored at the same moment; it now checks again.
- An item the app didn't create (a character made in Foundry) is no longer dropped when the character changes.

### Added
- Weapon foci at creation: bond one to a melee weapon you bought; it is priced by the weapon's Reach (p.263) and bonded for 4 × Force in Force Points if the weapon is small (Concealability above 5), else 5 × (p.137, RULINGS R5).
- **Backups**: with `BACKUP_DIR` set, a verified SQLite backup every night (portraits included), the newest seven
  kept; `backup create`, `backup verify` and an offline `backup restore` in the admin CLI; `backup sanitize` and
  `backup verify --database-url` for Postgres/MySQL after their own restore. See docs/OPERATIONS.md.
- **Release workflow**: a `v*` tag on main runs the whole CI, builds and scans the image (any High/Critical fails),
  makes its SBOM, pushes it as a private GHCR package, signs it, and creates the release; a weekly rebuild-and-scan.
- **Portraits**: upload a JPEG, PNG or WebP on a character's Concept step. It is checked, re-encoded and stripped of
  all metadata (location, camera data) before it is stored, shown only to you, and printed in the sheet's header (all
  three styles). Up to the last five portraits of a character are kept, so restoring an older revision brings its
  portrait back.
- **Premade portraits**: or pick one from a gallery (the Foundry system's sample-runner portraits). Nothing is
  uploaded or stored for these.
- **One-page table card**: tick which attacks, active skills, cyberware, adept powers and spells go on it; the page
  tells you at once whether it fits ("Fits on one page", or what is over), and "Print card" works only when it fits.
  The choice is saved with the character and can still change after creation.
- **Fohawk sheet style**, with an **ink-saver** version: the Pink Fohawk look — a black header band with the
  priorities, black angled section bars, a big attribute row (magenta and bold when augmented, with the natural
  rating under it), a stat strip, skills beside the condition monitor (wound levels marked) and attacks. The
  ink-saver draws the same layout with outlines. Choose the style next to "Print sheet".
- **The readable font is real and follows you**: the Account setting now uses Atkinson Hyperlegible Next (self-hosted)
  on the site, is saved with your account (every device), and is your printed sheet's default font.
- **Stat block (Markdown)** for each character: the same content as the sheet, as Markdown tables.
- **Printable sheet (milestone 3, Classic style).** "Print sheet" on a character gives a PDF for US Letter or A4, in a
  standard or a readable font (Atkinson Hyperlegible Next). Page 1 holds what you need at the table: attributes
  (natural and augmented), Reaction and Initiative, dice pools, armor, condition monitors with boxes for pencil,
  attacks and active skills; the rest follows (other skills, cyberware, adept powers, spells, foci, gear, notes) with
  book pages. Nothing is cut off: text wraps and long lists continue on the next page. An unfinished character prints
  marked "draft".
- **Derived values match Foundry**: the sheet's numbers for all seven pregens equal what the Foundry system computes
  (a test checks every value).
- **Resources (milestone 2c).** Buy the core book's weapons, armor, gear, ammunition (by the box), cyberware, spells
  and foci with the Resources priority, at the system's own list prices. Rated gear takes a Rating up to 6 (p.44);
  cybereyes take accessories up to .5 Essence for free (p.247); spells (Force up to 6) and foci bonding spend Force
  Points (p.46, p.137); Essence and the Magic Rating follow the cyberware (p.45). Items with no fixed core price, cyberlimb
  options, weapon foci and vehicles are refused for now, each with the reason; adept powers come next (M2c-2).
- **Skills (milestone 2b).** Add the core book's skills from the catalog, or name your own Knowledge, Language or
  Build/Repair skill. Buy each from 1 to 6 with Skill Points; a concentration and a specialization follow p.70 (Firearms
  5 → Firearms 3, Pistols 5, Ares Predator 7). The native language is free at Intelligence + 2 and a Street dialect at
  ½ Intelligence (p.74). The rules check shows the Skill Points and flags a skill above 6, a skill listed twice, a
  second free language, and Sorcery or Conjuring without a Magic Rating (p.45).
- **Character creation, first steps (milestone 2a).** "New" in the library makes a character (or a free-text draft).
  The Character page has the core book's first steps: priorities A–E (picking a letter another category has swaps the
  two), the optional More Metahumans rule, metatype, magic (magician or physical adept; hermetic or shamanic; a core
  totem), and attributes with racial modifiers and maximums. A rules check beside the steps shows the attribute points
  and every problem with its page (SR2 pp.43–47).
- Characters change only step by step: each change is an operation the server checks with the same rules code the
  page uses, saved as a new revision. A finished character can't be rolled back to an earlier revision.
- The rules come from the Foundry system's own code (this project's copy, kept by the daily content pull request);
  a pull request that changes that code is titled "Content + RULES CODE".
- **Catalog (milestone 1).** Browse and search 1,763 items from the core book and 11 sourcebooks, each with its page.
- **App skeleton.** Invite-only accounts, a library of documents with revisions, an admin CLI, a Docker image, CI on
  SQLite, PostgreSQL, MySQL and MariaDB.
