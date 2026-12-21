# Plan Review Log: sheet book legend + ware descriptions
Started 2026-12-20. MAX_ROUNDS=5. Model gpt-6-sol high.

## Round 1 — Codex
**The plan needs revision before implementation.**

1. **Ware stubs can disappear.** The plan says citation-only ware gets a name, stats, and cite, but retains `ref.some(e => e.text)` as the gate for the entire section. A character whose ware entries are all citation-only gets no reference page. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:47) · [render.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/render.mjs:470)  
   **Fix:** Render the reference section whenever it contains a ware entry, including entries with empty text.

2. **The footer can omit the very codes it promises to explain.** The floor-size fallback cuts whole entries and adds `…`, contradicting the per-page “each code” requirement and the proposed exact-code test. Several fallback labels, such as `SR2 SR2` and `R2 R2`, do not explain the code either. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:33) · [books.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-foundryvtt/module/rules/books.mjs:7)  
   **Fix:** Reserve enough footer height to wrap every code with a meaningful book name; never truncate an entry.

3. **The run regex misses wrapped citations.** `cite()` prints `SC p.42`, `GRIM p.42`, and similar codes, but the renderer wraps text into separate runs. If a line ends after `SC`, the proposed regex never sees `SC p.42` in one run. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:28) · [model.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:22) · [render.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/render.mjs:133)  
   **Fix:** Track citation codes when citation text is placed, or scan joined page text and test a citation split across runs.

4. **Footer tags would be appended in the wrong document order.** `finish()` draws every page’s content before switching back through pages for footers. Adding `leaf("P")` there appends page-one’s legend to the structure root after later pages’ content, despite the plan’s “last in reading order” claim. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:39) · [render.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/render.mjs:503)  
   **Fix:** Insert each legend’s structure element at its page’s reading-order position and verify the document-wide tag order.

5. **The proposed single `P` cannot contain only new codes while drawing the full legend as one run.** Once an old and a new code share a footer, tagging that run reads both; marking it as an artifact reads neither. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:39)  
   **Fix:** Tag the full visible legend on each page, or draw and tag new and repeated entries separately.

6. **Citation stripping can erase another book reference.** The Cybergun Shotgun tail includes `SSC p.86` alongside Cybertechnology pages; its item `cite()` supplies only `CT p.52`. Stripping the whole parenthesis loses that secondary pointer. An unrestricted trailing “parenthesis containing p.N” rule also risks deleting rule text. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:47) · [Cybergun Shotgun](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-cybertechnology/packs-src/ct-cyberlimbs/Cybergun_Shotgun_429432a6f13b23de.json:29)  
   **Fix:** Remove only a known redundant table citation; preserve distinct pages and books.

7. **Name-and-text deduplication can merge different implants.** Two same-named items can have different ratings, grades, Essence or Body Cost, citations, modules, or installation status; those distinctions sit outside the proposed key. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:51) · [model.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:106)  
   **Fix:** Deduplicate only identical complete printed entries, or print each item.

8. **Module-heavy ware can break reference-page fit.** The existing stress fixture has 300 cyberware modules. The proposed heading copies the table’s unbounded module list, while the reference renderer checks room once and then draws the entire wrapped heading without splitting it. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:51) · [render.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/render.mjs:487) · [sheet.test.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/test/sheet.test.mjs:31)  
   **Fix:** Bound or paginate module text before drawing the heading, and run the existing huge-row fixture with ware references.

9. **The proposed tests leave key failures unchecked.** The fit test’s expected strings omit `m.bioware` for non-Record styles, and it excludes footer text from completeness checks. The existing PDF tag tests do not assert legend content or multi-page legend order. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:63) · [sheet.test.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/test/sheet.test.mjs:57) · [pdf-tags.test.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/test/pdf-tags.test.mjs:63)  
   **Fix:** Add bioware to completeness assertions and test crowded, wrapped, multi-page legends in both text runs and PDF structure.

VERDICT: REVISE
### Claude's response (round 1)
All 9 accepted, with these choices: #1 ware entries without text are left out (the table already lists them), so the
existing gate stays; #2 full titles always, wrapped, height reserved on flow pages, Record extra lines in the bottom
margin; #3 codes come from the model via the one cite writer (needed anyway: the footer height must be known before
layout), so the legend is sheet-wide, not per page; #4/#5 one tagged legend P on the last page (last in reading
order), artifacts elsewhere; #6 strip only the exact `(Cybertechnology, table p.N.)` tail; #7 no dedupe; #8 heading
bounded with oneLine 200; #9 tests added.

## Round 2 — Codex
Round-one findings #1–#9 are addressed by the revised plan. Two new gaps remain:

1. A Cybergun (Shotgun) has a `CT p.52` item citation, but its retained description also prints `SSC p.86`; a legend built only from `cite()` omits SSC. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:20) · [item](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/content/sr2e-cybertechnology/packs-src/ct-cyberlimbs/Cybergun_Shotgun_429432a6f13b23de.json:29)  
   **Fix:** Include abbreviated book references retained in ware descriptions when building the legend.

2. The plan drops unknown book keys from the legend, while the current citation writer prints any key with a page; Foundry imports retain item data, so an imported citation can print an unexplained code. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:23) · [model.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:22) · [foundry.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/foundry.mjs:55)  
   **Fix:** Give unknown printed codes an explicit legend fallback, or suppress those citations consistently.

VERDICT: REVISE
### Claude's response (round 2)
Both accepted: reference text/lines are scanned for known code + page; unknown cited keys get an explicit '(book not in this app's list)' entry.

## Round 3 — Codex
The two round 2 examples are addressed in the proposed behavior: scanning retained reference text would add `SSC p.86`, and the fallback would explain an unknown code printed by `cite()`. Two material gaps remain:

1. **The test contract contradicts both additions.** The plan adds codes found only in reference text and retains unknown cited keys, but still requires `model.books` to equal only the keys `cite()` wrote and says an unknown key is dropped. That would reject the intended `SSC` and unknown-key results. [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:23), [tests section](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:77)  
   **Fix:** Define and test `model.books` as cited keys plus known codes found in retained reference text, including `SSC` and unknown-key fallback cases.

2. **Unknown imported keys can make the footer taller than the page.** `cite()` prints the entire key, Foundry imports retain item data without bounding citation keys, and the plan promises a full legend on every page while testing the height guard only with 17 known books. A sufficiently long imported key can exceed the available footer space. [model.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:22), [foundry.mjs](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/shared/foundry.mjs:88), [Plan](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:35)  
   **Fix:** Bound or validate imported citation keys and test the footer height with unknown keys before reserving layout space.

VERDICT: REVISE
### Claude's response (round 3)
Both accepted: test contract rewritten to the new model.books definition; unknown codes bounded (8 chars of [A-Z0-9], max 3 named + a count), worst case tested.

## Round 4 — Codex
Both Round 3 findings are fixed in the plan: the tests now include codes found in reference text, and unknown citation codes are bounded with a worst case footer test.

1. **New material flaw:** The plan still promises a legend for every printed code, but after three unknown codes it replaces the remaining codes with `+N other codes`. Those printed abbreviations have no individual explanation. [Goal](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:10) · [Bounds](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/docs/PLAN-sheet-ware-reference.md:25)  
   **Fix:** List every printed unknown code, using additional footer space or another page when needed.

VERDICT: REVISE
### Claude's response (round 4) — final
Rejected: an unknown code has no title to give; naming a 4th+ invented code explains nothing more than the count entry, which already says they are not in the app's list, and unbounded names would bring back the r3 #2 height risk. All substantive findings (r1 #1-9, r2 #1-2, r3 #1-2) are fixed; plan accepted by Claude as arbiter after 4 rounds.

# Code review

## Code round 1 — Codex
1. [server/sheet/model.mjs:23](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:23) — An imported book key `ct!` prints `CT p.52`, and the legend incorrectly calls it *Cybertechnology*. **Fix:** Preserve the original book key when classifying citations and assign unknown keys a code that cannot collide with a known one.

2. [server/sheet/model.mjs:170](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:170) — Ware cited as `SR2 p.300` loses a distinct `(Cybertechnology, table p.98.)` reference from its description. **Fix:** Remove that tail only when its book and page match the item’s citation.

3. [server/sheet/model.mjs:168](/Users/jcandalino/Code/foundryvtt/shadowrun/sr2e-chargen/server/sheet/model.mjs:168) — A spare Cybereyes item with many modules loses `(spare, not installed)` when its reference heading is cut to 200 characters. **Fix:** Reserve space for the installation marker before truncating the module list.

The legend and PDF tag tests passed. The spell reference test could not start because this read-only sandbox denied its temporary directory creation. No files were modified.

VERDICT: REVISE
### Claude response
All 3 fixed: colliding unknown key prints CODE? and is listed as unknown; the CT tail is removed only when the item cites ct at that page; the spare marker is appended after the bounded heading. Tests added for each.

## Code round 2 — Codex
All three round-one findings are fixed. Unknown `ct!` prints `CT?` and is listed as unknown in the legend. The ware reference keeps a Cybertechnology tail when the item cites a different book, and removes it when the book and page match. The spare marker remains in a heading capped at 200 characters. I found no new bug in these changes.

All six legend tests passed. The spell reference test could not start because this read-only sandbox denied its temporary directory creation; a direct model check confirmed the three affected outputs. No files were modified.

VERDICT: APPROVED
Code review complete.
