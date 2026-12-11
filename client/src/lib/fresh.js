/**
 * A PDF link's address doesn't change when the character does, and some browsers then show the copy they already
 * opened despite the server's no-store (user report, 2026-12-11). Stamp the link when it is clicked, so every print is
 * a new address. The server ignores `t`.
 */
export function fresh(e) {
  const a = e.currentTarget;
  if (!a.getAttribute("href")) return;   // a disabled link
  const u = new URL(a.href);
  u.searchParams.set("t", String(Date.now()));
  a.href = u.href;
}
