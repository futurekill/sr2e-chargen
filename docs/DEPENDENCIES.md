# Dependencies — and why each is here
Every dependency must earn its place (docs/PLAN.md "Security & currency"). Exact versions, committed lockfile,
`ignore-scripts=true`, `npm ci` only. Versions were confirmed against the npm registry on the date shown.

**From the platform instead of a package** (Node 26): the SQLite driver (`node:sqlite`), argon2id (`node:crypto`),
the test runner (`node:test`), UUIDs and random tokens (`node:crypto`), `fetch`. No native add-ons to build.

| Package | Version | Checked | Why |
|---|---|---|---|
| fastify | 5.12.8 | 2026-11-16 | The HTTP server: routing, JSON Schema validation of every input, logging with redaction |
| @fastify/cookie | 11.1.5 | 2026-11-16 | Session cookie parsing and setting |
| @fastify/static | 10.1.11 | 2026-11-16 | Serves the built client |
| @fastify/rate-limit | 11.2.2 | 2026-11-16 | Per-IP limits on the auth routes |
| @fastify/helmet | 13.2.0 | 2026-11-16 | Content-Security-Policy and the other security headers |
| kysely | 0.29.9 | 2026-11-16 | One query layer for SQLite, Postgres and MySQL/MariaDB; migrations |
| eslint, @eslint/js (dev) | see package.json | 2026-11-16 | Lint (`no-undef` above all) |
| pdfkit, fontkit | 0.20.2, 2.0.4 | 2026-11-18 | The printable sheet: pure-JavaScript PDF with embedded fonts, measured with the same metrics it draws (no native binary in the distroless image) |
| @fontsource/source-sans-3, @fontsource/atkinson-hyperlegible-next, @fontsource/noto-sans | 5.3.1, 5.3.0, 5.3.0 | 2026-11-18 | Sheet fonts (SIL OFL 1.1, licence file in each package): standard, readable, and the per-glyph fallback |
| axe-core (dev) | 4.14.0 | 2026-11-27 | The accessibility scan's rule engine (WCAG 2.2 A/AA), injected into each page by `tools/a11y-scan.mjs`. Dev only |
| puppeteer-core (dev) | 25.17.0 | 2026-11-27 | Drives the system Chrome for the accessibility scan; `-core` downloads no browser (CI uses the runner's Chrome). Dev only |
| pdfjs-dist (dev) | 6.5.438 | 2026-11-18 | The fit test reads each produced PDF's text back |
| acorn (dev) | 8.19.0 | 2026-11-18 | The content sync PARSES the system modules it copies (import closure, forbidden constructs); already in the tree via eslint and svelte. Tools only, not in the image |

| svelte (dev) | 5.57.3 | 2026-11-16 | The client, compiled at build time; nothing of it runs on the server |
| vite, @sveltejs/vite-plugin-svelte (dev) | 8.3.8, 7.3.1 | 2026-11-16 | Builds the client into `dist/client` |

Still to add when their code lands: `pg`, `mysql2` (the other two databases).

## Accepted audit findings
None (2026-12-02). The deepmerge and picomatch exceptions of November no longer match anything in the lockfile and
were removed; cross-spawn (dev, via eslint; GHSA-ghv9-86vm-4v8m, critical) was updated to 7.1.2 for 1.3.4; minimatch
(production, via @fastify/static → glob; GHSA-3924-r96c-gp9w, low) to 11.0.10 for 1.6.3 (`npm update --before`, the
release-age cooldown).
