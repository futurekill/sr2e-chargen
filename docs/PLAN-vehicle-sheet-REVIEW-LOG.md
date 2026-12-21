# Plan Review Log: printable vehicle sheet
Started 2026-12-21. Codex gpt-6-sol, high effort, read-only, fresh session per round.

## Round 1 — Codex (REVISE)
1. Subtitle needs chassis/plant names; designResult has only keys. → accepted: resolved from tables in the route.
2. Vehicle work outside the worker; designResult runs twice (vehiclePrice runs it too). → partly: one run, reused by
   vehiclePrice's new 3rd argument; rejected moving it into the worker (no catalog there, big tables per print, the
   main thread already runs it on every op, bounded by 30 items).
3. tables = null → TypeError. → accepted: 503 no-tables.
4. getDocument scans characters for usedBy. → accepted: `{ usedBy: false }` option.
5. Signature doubled with mountSignature. → accepted: effective value only.
6. Record style runs drawRecord and moves the footer legend. → accepted: both gated on the character layout.
7. Fixed top has no overflow path. → accepted: only title + monitor + modifier table are fixed (measured; too long =
   refused); stats and problems moved into the flow.
8. Destroyed row missing. → partly: the book's table has no Destroyed row; a "D = Destroyed (p.109)" line, no
   invented modifiers.
9. 40 cargo rows exceed the 30-item limit. → accepted: max valid vehicle + synthetic renderer-only model.
10. Fit tests miss risky inputs. → accepted: blank design, catalog vehicle, long notes, every style × paper × font.

## Round 2 — Codex (REVISE)
Round 1 fixes judged sound; both partial rejections judged reasonable.
1. A blank design prints Body 0 / Armor 0 from effectiveOf. → accepted: a stat prints only when its stored field
   exists; test asserts zero stat rows.
2. Catalog vehicles keep the book's speed pair in actor.system.notes. → accepted: catalog text (htmlText) printed
   before the user's notes.

## Round 3 — Codex (APPROVED)
Both round-2 fixes checked against the code: correct.

# Code review

## Code round 1 — Codex (REVISE)
1. A body without actor.items throws in vehiclePrice. → accepted: the route fills `items: []`.
2. A mod with `system: null` throws in modRated. → accepted: `m.system ?? {}`.
3. A 120-character wide name wraps to 3 title lines, not "at most 2". → rejected: nothing is cut, the top's height is
   measured and the page check refuses a top that doesn't fit; refusing a valid name is worse. The plan's wording is
   corrected (shrinks toward 2 lines, then wraps).
4. The link's URL is derived once; a change on a character's page in another tab is missed. → accepted: read on click.
5. The 30-item fixture is cargo only. → accepted: a full design (mods, mounts, kit, cargo to 30, long name and notes).
6. The route test accepts any PDF. → accepted: the route's PDF text shows the stats, mounts, kit, price and notes.

## Code round 2 — Codex (APPROVED)
Fixes 1, 2, 4, 5 and 6 correct, no new bugs; the rejection of #3 judged reasonable.
