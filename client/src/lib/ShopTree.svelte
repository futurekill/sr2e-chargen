<script>
  /**
   * The Resources shop as a tree, like a Foundry compendium: Type ▸ Category ▸ items. The counts come in one request;
   * a branch's items load when it is opened (50 at a time). Categories: shared/shop-categories.mjs.
   */
  import { untrack, onDestroy } from "svelte";
  import { get } from "./api.js";
  import { shopCategoryName } from "../../../shared/shop-categories.mjs";

  let { books, types, typeName, bookAbbr, nuyen, onadd, offerable = "creation" } = $props();
  let groups = $state(null), groupsError = $state(""), leaves = $state({}), seq = 0;
  // Only a real change of books reloads (a purchase hands in an equal, new array: open branches must stay loaded).
  const bookKey = $derived(books.join());
  onDestroy(() => { seq = -1; });   // a late answer for a tree the Book menu replaced changes nothing

  const params = (extra) => {
    const p = new URLSearchParams({ offerable, ...extra });
    for (const k of books) p.append("book", k);
    return p;
  };
  // The books changed (or first load): new counts, and every opened branch reloads when next opened.
  function loadGroups() {
    const p = params({ limit: "1" }), mine = ++seq;
    for (const t of types) p.append("type", t);
    leaves = {}; groups = null; groupsError = "";
    get(`/api/catalog/entries?${p}`).then(r => { if (mine === seq) groups = r.groups ?? {}; }).catch(err => { if (mine === seq) groupsError = err.message; });
  }
  $effect(() => { bookKey; untrack(loadGroups); });

  async function load(t, c, more = false) {
    const key = `${t}|${c}`, leaf = leaves[key];
    if (leaf?.busy || (leaf && !more && !leaf.error)) return;
    const mine = seq, offset = more ? leaf.entries.length : 0;
    leaves[key] = { entries: leaf?.entries ?? [], total: leaf?.total ?? 0, busy: true, error: "" };
    const p = params({ limit: "50", offset: String(offset), type: t });
    if (c !== null) p.set("cat", c || "none");   // "none": the type's uncategorized items; no cat: the whole type
    try {
      const r = await get(`/api/catalog/entries?${p}`);
      if (mine === seq) leaves[key] = { entries: offset ? [...leaves[key].entries, ...r.entries] : r.entries, total: r.total, busy: false, error: "" };
    } catch (err) {
      if (mine === seq) leaves[key] = { ...leaves[key], busy: false, error: err.message };
    }
  }
  const sum = (g) => Object.values(g).reduce((a, b) => a + b, 0);
  const cats = (g) => Object.entries(g).sort(([a], [b]) => shopCategoryName(a).localeCompare(shopCategoryName(b), "en"));
</script>

{#snippet items(t, c)}
  {@const leaf = leaves[`${t}|${c}`]}
  <ul class="items" aria-busy={!!leaf?.busy}>
    {#each leaf?.entries ?? [] as e (e.id)}
      <li><span class="name">{e.name}</span><span class="muted small">{e.cost ? `${nuyen(e.cost)} · ` : ""}{bookAbbr(e.book ?? e.listBook)}{e.citation?.page ? ` p.${e.citation.page}` : ""}</span><button type="button" class="quiet" onclick={() => onadd(e.id)} aria-label={`Add ${e.name}`}>Add</button></li>
    {:else}
      {#if !leaf?.error}<li class="muted">Loading…</li>{/if}
    {/each}
  </ul>
  {#if leaf?.error}<p class="error small" role="alert">Couldn't load these: {leaf.error} <button type="button" class="quiet" onclick={() => load(t, c, leaf.entries.length > 0)}>Try again</button></p>
  {:else if leaf && leaf.entries.length < leaf.total}<p class="muted small">Showing {leaf.entries.length} of {leaf.total}. <button type="button" class="quiet" disabled={leaf.busy} onclick={() => load(t, c, true)}>Show more</button></p>{/if}
{/snippet}

{#if groupsError}
  <p class="error" role="alert">Couldn't load the shop: {groupsError} <button type="button" class="quiet" onclick={loadGroups}>Try again</button></p>
{:else if groups === null}
  <p class="muted">Loading the catalog…</p>
{:else}
  <div class="tree">
    {#each types.filter(t => groups[t]) as t (t)}
      {@const g = groups[t]}
      {@const flat = Object.keys(g).length === 1 && "" in g}
      <details class="branch" ontoggle={(ev) => { if (ev.currentTarget.open && flat) load(t, null); }}>
        <summary><span class="label">{typeName[t] ?? t}</span> <span class="count">{sum(g)}</span></summary>
        {#if flat}
          {@render items(t, null)}
        {:else}
          {#each cats(g) as [c, n] (c)}
            <details class="branch sub" ontoggle={(ev) => { if (ev.currentTarget.open) load(t, c); }}>
              <summary><span class="label">{c ? shopCategoryName(c) : "Other"}</span> <span class="count">{n}</span></summary>
              {@render items(t, c)}
            </details>
          {/each}
        {/if}
      </details>
    {:else}
      <p class="muted">Nothing to buy with these books.</p>
    {/each}
  </div>
{/if}

<style>
  .tree { border-top: 1px solid var(--line); margin-bottom: 1rem; }
  .branch > summary { width: 100%; cursor: pointer; display: flex; align-items: baseline; gap: .5rem; padding: .35rem 0; min-height: 2.75rem; align-items: center; border-bottom: 1px solid var(--line); }
  .branch > summary .label { font-weight: 700; }
  .branch > summary .count { color: var(--muted); }
  .branch > summary::-webkit-details-marker { display: none; }
  .branch > summary::before { content: "▸"; color: var(--muted); transition: transform .15s; }
  .branch[open] > summary::before { transform: rotate(90deg); }
  .sub { margin-left: 1.25rem; }
  .error { color: var(--danger); }
  .sub > summary .label { font-weight: 600; }
  .items { list-style: none; margin: 0 0 0 1.25rem; padding: 0; }
  .items li { display: flex; gap: .25rem .75rem; align-items: center; flex-wrap: wrap; padding: .35rem 0; border-bottom: 1px solid var(--line); }
  .items .name { margin-right: auto; }
  @media (prefers-reduced-motion: reduce) { .branch > summary::before { transition: none; } }
</style>
