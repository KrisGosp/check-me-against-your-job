# Build trace

A production build ships the skill list and the alias file with the `/api/check` route, so the deployed route can read them. It ships no other file from `docs/`. `next.config.ts` lists `./docs/career*.md` and `./docs/skill*.json` under `outputFileTracingIncludes` for `/api/check`. The visitor sees nothing of this. The proof is the route's trace file.

## Sub-features

- `docs-traced`: `.next/server/app/api/check/route.js.nft.json` lists `docs/career_capital.md` and `docs/skill_aliases.json`.
- `nothing-else`: it lists no other file from `docs/`.

## How to get to it (user POV)

- An operator builds the app. A visitor's check on the built server reads the two files that shipped with the route.

## Driving it with drive.mjs

This feature reads a build output, not the page, so it has its own script instead of a `drive.mjs` feature.

- **Build.** `npm run build` in the checkout, or `launch.mjs --mode start`, which builds first.
- **Check the trace.** `node $S/build-trace.mjs [--cwd <checkout>] --expect docs/career_capital.md,docs/skill_aliases.json`. It prints every `docs/` entry of the route's trace, one per line. Then it prints `missing: <file>` for each expected file that the trace does not list, and `extra: <file>` for each other `docs/` file. Pass: exit 0 and neither kind of line.
- **Read the trace.** Without `--expect`, the script only prints the entries, and exits non-zero when there is none.
- **Proof.** Save the output to the run folder, for example `node $S/build-trace.mjs --expect <files> > .verify/<id>/build-trace.txt`.

## Gotchas

- The globs in `next.config.ts` do not name the files in full, because `check-repo.mjs` lets only each file's own loader name it. A new file in `docs/` that fits a glob ships too, and `--expect` then fails on it.
- For the same reason the script takes the file names from `--expect`. Only this feature file holds them.
- Also read `build.log` (or the `npm run build` output) for a tracing warning, such as the whole project being traced.
