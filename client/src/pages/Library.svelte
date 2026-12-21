<script>
  import { fresh } from "../lib/fresh.js";
  import { get, mutate } from "../lib/api.js";
  import { go } from "../lib/router.svelte.js";
  let docs = $state(null), trash = $state([]), archived = $state([]), error = $state(""), name = $state(""), kind = $state("character"), busy = $state(false);
  // The Garage (docs/PLAN-garage.md): a vehicle starts from one of the core book's vehicles (p.264).
  let coreVehicles = $state([]), vehicleId = $state("");
  get("/api/catalog/entries?type=vehicle&book=sr2&limit=100").then(r => { coreVehicles = r.entries; }).catch(() => { /* the choice stays empty */ });
  // The Workshop (docs/PLAN-workshop.md): design from scratch, when this server has Rigger 2's tables.
  const DESIGN = "design";
  let canDesign = $state(false);
  get("/api/catalog/design-tables").then(() => { canDesign = true; }).catch(() => { /* no tables: no designing */ });
  // The NPC builder (docs/PLAN-npc-builder.md): blank, or from a book contact or archetype.
  let bookNpcs = $state([]), npcFrom = $state("");
  get("/api/catalog/npcs").then(r => { bookNpcs = r.npcs; }).catch(() => { /* only blank NPCs */ });
  const when = (ms) => new Date(ms).toLocaleString();
  // NPC strips (docs/PLAN-strip-sheet.md 6): tick characters and NPCs, print them five to a page, in list order.
  // Paper and font are the ones the character page remembers in this browser.
  const STRIP_MAX = 25, stripKinds = ["character", "npc"];
  let picked = $state(new Set());
  const pick = (id, on) => { const next = new Set(picked); if (on) next.add(id); else next.delete(id); picked = next; };
  const pref = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
  // Grouped by kind, each group open or closed (remembered in this browser), filtered by part of a name.
  const GROUPS = [["character", "Characters"], ["npc", "NPCs"], ["vehicle", "Vehicles"], ["draft", "Drafts"]];
  let filter = $state(""), closed = $state(new Set((() => { try { const v = JSON.parse(pref("library.closed", "[]")); return Array.isArray(v) ? v : []; } catch { return []; } })()));
  const matches = (d) => d.name.toLowerCase().includes(filter.trim().toLowerCase());
  const groups = $derived(GROUPS.map(([k, title]) => { const all = (docs ?? []).filter(d => d.kind === k); return { k, title, all, shown: all.filter(matches) }; }).filter(g => g.all.length));
  const countOf = (shown, all) => (filter.trim() ? `${shown.length} of ${all.length}` : String(all.length));
  function toggle(k, open) {
    const next = new Set(closed); if (open) next.delete(k); else next.add(k); closed = next;
    try { localStorage.setItem("library.closed", JSON.stringify([...next])); } catch { /* private mode */ }
  }
  // One selection bar above the groups (user, 2026-12-03: a button inside one group read as that group's only).
  const canStrip = $derived(groups.some(g => stripKinds.includes(g.k)));
  const stripIds = $derived(groups.flatMap(g => g.all).filter(d => picked.has(d.id)).map(d => d.id));
  // Ticked rows the filter or a closed group hides still print: say how many, so nobody prints a surprise.
  const hiddenPicks = $derived(stripIds.length - groups.filter(g => !closed.has(g.k)).flatMap(g => g.shown).filter(d => picked.has(d.id)).length);
  const stripHref = $derived(`/api/documents/strips.pdf?ids=${stripIds.join(",")}&paper=${pref("sheet.paper", "letter")}${pref("sheet.fontChoice", "") ? `&font=${pref("sheet.fontChoice", "")}` : ""}`);

  /** Every page of a listing (a library holds up to 200; the API hands out 100 at a time). */
  async function all(query) {
    const out = [];
    for (let offset = 0; ; offset += 100) {
      const page = (await get(`/api/documents?limit=100&offset=${offset}${query}`)).documents;
      out.push(...page);
      if (page.length < 100) return out;
    }
  }
  let loads = 0;
  async function load() {
    const mine = ++loads;   // only the newest refresh lands
    try { const got = await Promise.all([all(""), all("&deleted=1"), all("&archived=1")]); if (mine === loads) { [docs, trash, archived] = got; error = ""; } }
    catch (err) { if (mine === loads) { error = err.message; docs ??= []; } }
  }
  async function create(ev) {
    ev.preventDefault();
    busy = true;
    try {
      const { document } = kind === "vehicle" ? await mutate("POST", "/api/documents/vehicles", vehicleId === DESIGN ? { design: true, name: name.trim() } : { catalogId: vehicleId, name: name.trim() })
        : kind === "npc" ? await mutate("POST", "/api/documents/npcs", npcFrom ? { catalogId: npcFrom, name: name.trim() } : { name: name.trim() })
        : await mutate("POST", kind === "character" ? "/api/documents/characters" : "/api/documents", { name: name.trim() });
      go(`/doc/${document.id}`);
    }
    catch (err) {
      // No answer doesn't mean it didn't happen. Pressing Start again with the same name is safe: it replays.
      if (err.code === "network") error = "The line dropped. Press Start again — if it already went through, you'll get that one, not a second.";
      else error = err.message;
    }
    busy = false;
  }
  /** A Foundry actor file (its "Export Data"): read here, checked and stored by the server (docs/PLAN-M7.md,
   *  PLAN-import-vehicles-npcs.md 4). The file's type picks the route. */
  const IMPORT_ROUTES = { character: "characters", vehicle: "vehicles", npc: "npcs" };
  async function importFoundry(ev) {
    const file = ev.currentTarget.files?.[0];
    ev.currentTarget.value = "";
    if (!file) return;
    if (file.size > 2_500_000) { error = "That file is too big to import."; return; }
    let json;
    try { json = JSON.parse(await file.text()); } catch { error = "That file isn't JSON: use Foundry's Export Data on an actor."; return; }
    const route = Object.hasOwn(IMPORT_ROUTES, json?.type) ? IMPORT_ROUTES[json.type] : null;
    if (!route) { error = "Only a character, a vehicle or an NPC actor can be imported."; return; }
    busy = true;
    try { const { document } = await mutate("POST", `/api/documents/${route}/import`, json); go(`/doc/${document.id}`); }
    catch (err) { error = err.message; }
    busy = false;
  }
  async function restore(d) {
    try { await mutate("POST", `/api/documents/${d.id}/restore`, { revision: d.revision }); await load(); }
    catch (err) { await load(); error = err.message; }
  }
  async function archive(d, on) {
    try { await mutate("POST", `/api/documents/${d.id}/archive`, { archived: on }); await load(); }
    catch (err) { await load(); error = err.message; }
  }
  load();
</script>

<h1>Your library</h1>
<p class="howto"><a href={"/help/getting-started#library"}>How this works</a></p>
<p class="muted">Characters are built step by step: the core book's Priority system, or, with the Companion, sum-to-10 or Building Points. Vehicles live in your garage: weapons on their mounts, cargo, then bought or linked by your characters. NPCs are the gamemaster's: start from a book contact or archetype, or blank, and tailor them (core p.187). Drafts are free-text notes.</p>
{#if error}<p class="notice bad" role="alert">{error}</p>{/if}

<form class="row" onsubmit={create}>
  <label class="grow"><span>Name</span><input bind:value={name} maxlength={kind === "character" ? 120 : 200} placeholder="Street name" required></label>
  <label><span>Kind</span><select bind:value={kind}><option value="character">Character</option><option value="vehicle">Vehicle</option><option value="npc">NPC</option><option value="draft">Draft</option></select></label>
  {#if kind === "npc"}
    <label><span>Start from</span><select bind:value={npcFrom}>
      <option value="">Blank</option>
      <optgroup label="Contacts (core p.203–213)">{#each bookNpcs.filter(n => n.kind === "contact") as n (n.id)}<option value={n.id}>{n.name}</option>{/each}</optgroup>
      <optgroup label="Archetypes">{#each bookNpcs.filter(n => n.kind === "archetype") as n (n.id)}<option value={n.id}>{n.name}</option>{/each}</optgroup>
    </select></label>
  {/if}
  {#if kind === "vehicle"}
    <label><span>Model</span><select bind:value={vehicleId} required>
      <option value="" disabled>Choose…</option>
      {#if canDesign}<option value={DESIGN}>Design from scratch (Rigger 2)</option>{/if}
      {#each coreVehicles as v (v.id)}<option value={v.id}>{v.name}</option>{/each}
    </select></label>
  {/if}
  <button disabled={busy || !name.trim() || (kind === "vehicle" && !vehicleId)}>Start</button>
</form>
<p class="muted small import"><label class="button quiet" aria-disabled={busy}>Import from Foundry…<input type="file" accept="application/json,.json" class="sr-only" disabled={busy} onchange={importFoundry}></label>
  Use Foundry's <strong>Export Data</strong> on a finished character, a vehicle or an NPC.</p>

{#if docs?.length || archived.length || trash.length}
  <p class="filter"><label><span>Filter</span><input type="search" bind:value={filter} placeholder="Part of a name" autocomplete="off"></label></p>
{/if}
{#if canStrip}
  <div class="selection row" role="group" aria-label="Print strips">
    {#if stripIds.length && stripIds.length <= STRIP_MAX}<a class="button" href={stripHref} onclick={fresh} onauxclick={fresh} target="_blank" rel="noopener">Print strips ({stripIds.length})</a>
    {:else}<button type="button" disabled>Print strips ({stripIds.length})</button>{/if}
    {#if stripIds.length}<button type="button" class="quiet" onclick={() => (picked = new Set())}>Clear</button>{/if}
    <span class="muted small" aria-live="polite">{stripIds.length > STRIP_MAX ? `Tick ${STRIP_MAX} at most for one print.` : stripIds.length ? `${stripIds.length} ticked: the core book's NPC strips (p.312), five to a page, in list order.` : "Tick characters and NPCs below to print them as the core book's NPC strips (p.312)."}{hiddenPicks > 0 ? ` ${hiddenPicks} ticked ${hiddenPicks === 1 ? "is" : "are"} hidden by the filter or a closed group.` : ""}</span>
  </div>
{/if}
{#if docs === null}
  <p class="muted prompt">Loading…</p>
{:else if docs.length === 0}
  <p class="muted">Nothing on file yet. Name a character above to start one.</p>
{:else}
  <div class="groups">
  {#each groups as g (g.k)}
    <details class="group" open={!closed.has(g.k)} ontoggle={(e) => toggle(g.k, e.currentTarget.open)}>
      <summary><h2>{g.title}</h2><span class="count">· {countOf(g.shown, g.all)}</span></summary>
      {#if g.shown.length}
        <ul class="list">
          {#each g.shown as d (d.id)}
            <li>{#if stripKinds.includes(d.kind)}<label class="check"><input type="checkbox" checked={picked.has(d.id)} onchange={(e) => pick(d.id, e.currentTarget.checked)}><span class="sr-only">Select {d.name} for strips</span></label>{/if}<a class="name" href={`/doc/${d.id}`}>{d.name}</a><span class="meta">rev {d.revision} · {when(d.updatedAt)}</span><button class="quiet" onclick={() => archive(d, true)} aria-label={`Archive ${d.name}`}>Archive</button></li>
          {/each}
        </ul>
      {:else}<p class="muted">Nothing here matches “{filter.trim()}”.</p>{/if}
    </details>
  {/each}
  </div>
{/if}

{#if archived.length}
  <h2>Archived</h2>
  <p class="muted">Hidden from the list above, kept as they are. Archived characters are never deleted on their own.</p>
  <ul class="list">
    {#each archived.filter(matches) as d (d.id)}
      <li><a class="name" href={`/doc/${d.id}`}>{d.name}</a><span class="meta">archived {when(d.archivedAt)}</span><button class="quiet" onclick={() => archive(d, false)} aria-label={`Unarchive ${d.name}`}>Unarchive</button></li>
    {/each}
  </ul>
{/if}

{#if trash.length}
  <h2>Deleted</h2>
  <p class="muted">Gone for good 30 days after deletion.</p>
  <ul class="list">
    {#each trash.filter(matches) as d (d.id)}
      <li><span class="name">{d.name}</span><span class="meta">deleted {when(d.deletedAt)}</span><button class="quiet" onclick={() => restore(d)}>Restore</button></li>
    {/each}
  </ul>
{/if}

<style>
  .import { margin-top: .75rem; }
  /* Sticky while ticking down a long list; the page's own background so rows never show through. */
  .selection { position: sticky; top: 0; z-index: 1; background: var(--bg); padding: .5rem 0; margin-top: .5rem; border-bottom: 1px solid var(--line); align-items: baseline; }
  .filter { max-width: 22rem; margin: 1rem 0 .25rem; }
  .group { margin-top: 1rem; }
  /* Wide screens: the groups (characters, NPCs, vehicles…) side by side, each a readable list (1.11.0). */
  /* In the grid, Tab can move focus up a column; keep the focused item clear of the sticky Print strips bar. */
  .groups :is(summary, :global(a), :global(input), :global(button)) { scroll-margin-top: 6rem; }
  .groups { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(30rem, 100%), 1fr)); gap: 0 clamp(1.5rem, 3vw, 3rem); align-items: start; }
  .group > summary { cursor: pointer; display: flex; align-items: baseline; gap: .5rem; padding: .35rem 0; min-height: 2.75rem; }
  .group > summary h2 { display: inline; margin: 0; font-size: 1.15rem; }
  .group > summary .count { color: var(--muted); }
  .group > summary::-webkit-details-marker { display: none; }
  .group > summary::before { content: "▸"; color: var(--muted); transition: transform .15s; }
  .group[open] > summary::before { transform: rotate(90deg); }
  @media (prefers-reduced-motion: reduce) { .group > summary::before { transition: none; } }
</style>
