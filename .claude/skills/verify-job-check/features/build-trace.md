# Build trace

A production build ships the skill list with the `/api/check` route, so the deployed route can read it. `next.config.ts` lists `./docs/*.md` under `outputFileTracingIncludes` for `/api/check`. The visitor sees nothing of this. The proof is the route's trace file.

## Sub-features

- `docs-traced`: `.next/server/app/api/check/route.js.nft.json` lists `docs/career_capital.md`.

## How to get to it (user POV)

- An operator builds the app. A visitor's check on the built server reads the skill list that shipped with the route.

## Driving it with drive.mjs

This feature reads a build output, not the page, so it has its own script instead of a `drive.mjs` feature.

- **Build.** `npm run build` in the checkout, or `launch.mjs --mode start`, which builds first.
- **Read the trace.** `node $S/build-trace.mjs [--cwd <checkout>]`. It prints every `docs/` entry of the route's trace, one per line, and exits non-zero when there is none. Pass: the list holds `docs/career_capital.md`.
- **Proof.** Save the output to the run folder, for example `node $S/build-trace.mjs > .verify/<id>/build-trace.txt`.

## Gotchas

- The glob also ships the other `docs/*.md` files. They are public in the repo anyway.
- The script prints only the `docs/` entries, so no code file has to name the skill file. Only this feature file does.
- Also read `build.log` (or the `npm run build` output) for a tracing warning, such as the whole project being traced.
