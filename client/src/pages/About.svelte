<script>
  /** About: thanks and credits. Names are from each book's own credits page (the Street Samurai Catalog copy has no
   * credits page, so its cover). Only writing, design and development credits: the app uses none of the books' art. */
  const CREATORS = ["Jordan Weisman", "Bob Charrette", "Paul Hume", "Tom Dowd", "L. Ross Babcock III", "Sam Lewis", "Dave Wylie"];
  const BOOKS = [
    { title: "Shadowrun, Second Edition", credits: [
      ["Second Edition design and development", "Tom Dowd"],
      ["Plus Ça Change", "Paul Hume"],
      ["Additional material", "Bob Charrette, Paul Hume, Nigel Findley, Phillip McGregor, Karl Wu"],
      ["First Edition design", "Bob Charrette, Paul Hume, Tom Dowd"]] },
    { title: "Street Samurai Catalog (revised for Shadowrun II)", credits: [["By", "Tom Dowd"]] },
    { title: "Shadowrun Companion: Beyond the Shadows", year: 1996, credits: [
      ["Authors", "Zach Bush, Jennifer Brandes, Chris Hepler, Chris Hussey, Jonathan Jacobson, Steve Kenson, Linda Naughton, Brian Schoner and Michael Mulvihill"],
      ["Product development", "Michael Mulvihill"]] },
    { title: "The Grimoire (Second Edition)", year: 1992, credits: [
      ["Principal writing", "Paul Hume"],
      ["Additional material", "Tom Dowd, Mark Chaffe, Stephen Kenson, Christopher Kubasik, Carl Sargent"],
      ["Development", "Tom Dowd"]] },
    { title: "Rigger 2", year: 1997, credits: [
      ["Writing", "Jonathan Szeto"],
      ["Fiction", "Diane Piron-Gelman and Robert Cruz, based on stories by Jonathan Szeto"],
      ["Product development", "Michael Mulvihill"]] },
    { title: "Rigger Black Book", year: 1991, credits: [["Writing", "Phillip McGregor"], ["Development", "Tom Dowd"]] },
    { title: "Shadowtech", year: 1992, credits: [["Writing", "Karl Wu"], ["Development", "Tom Dowd"]] },
    { title: "Cybertechnology", year: 1995, credits: [
      ["Writing", "Tom Dowd"], ["Additional writing and development", "Carl Sargent"],
      ["With help from", "Diane Piron-Gelman, Michael Mulvihill"]] },
    { title: "Fields of Fire", year: 1994, credits: [["Design, writing and development", "Tom Dowd"]] },
    { title: "Corporate Security Handbook", year: 1995, credits: [
      ["Writing", "Michael E. Colton, Rob Cruz, Tom Dowd, Diane Piron-Gelman, Sam Lewis, Mike Mulvihill, Sharon Turner Mulvihill"],
      ["Additional writing", "Rich Osterhout, Jon F. Zeigler"],
      ["Development", "Tom Dowd, Sam Lewis"]] },
    { title: "Cyberpirates!", year: 1997, credits: [
      ["Writing", "Jennifer Brandes and Chris Hepler; ship rules by Jonathan Szeto"],
      ["Additional writing and product development", "Michael Mulvihill"]] },
    { title: "The Neo-Anarchists' Guide to Real Life", year: 1992, credits: [
      ["Writing", "Nigel Findley, with special assistance from Frasier Caine"], ["Development", "Tom Dowd"]] }
  ];
  const TESTERS = ["tifakaboom"];
</script>

<h1>About</h1>
<p>Hoi, chummer! is an unofficial character generator for <em>Shadowrun</em>, Second Edition. It follows the books as written, and every rule it checks cites its page.</p>

<h2>Thank you</h2>
<p>To the people who made Shadowrun: {CREATORS.join(", ")}, and everyone at FASA Corporation who brought the Sixth
  World to life. And to the writers and developers of every book this app uses, listed below. Your rules still run at our table.</p>

<h2>Special thanks</h2>
<p>For testing, finding the bugs and telling us about them: {TESTERS.join(", ")}.</p>

<h2>The books</h2>
<p class="muted">Writing and development credits, as each book prints them. Editors, artists and production staff are
  credited in the books themselves.</p>
{#each BOOKS as b (b.title)}
  <h3>{b.title}{#if b.year}{" "}<span class="muted small">({b.year})</span>{/if}</h3>
  <dl>{#each b.credits as [role, who] (role)}<dt>{role}</dt><dd>{who}</dd>{/each}</dl>
{/each}

<p class="small muted">Unofficial fan project. Shadowrun and its marks belong to their owners; this site isn't
  affiliated with or endorsed by them. Buy the books: they are worth it.</p>

<style>
  p, dl { max-width: 72ch; }
  h3 { margin: 1.25rem 0 .35rem; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: .2rem 1rem; margin: 0; }
  dt { color: var(--muted, inherit); }
  dd { margin: 0; text-align: left; }
  .small { font-size: .85rem; font-weight: 400; }
  @media (max-width: 40rem) { dl { grid-template-columns: 1fr; } dd { margin-bottom: .4rem; } }
</style>
