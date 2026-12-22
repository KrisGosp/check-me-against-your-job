# Settings

A server started from a git worktree reads settings from the main checkout's `.env.local`, through `scripts/load-env.mjs` that `next.config.ts` imports. The visitor sees nothing of this. The proof is in the server log.

## Sub-features

- `worktree-env` loads a variable that exists only in the main checkout's `.env.local` into a server launched from a worktree.

## How to get to it (user POV)

- An operator puts a setting in the main checkout's `.env.local` and runs the app from a worktree. A visitor's check reaches the route, which runs with that setting.

## Driving it with drive.mjs

Preconditions:

- A harmless test variable, for example `PR2_SETTINGS_PROBE=probe-value-123`, set only in the main checkout's `.env.local`. Not in the shell environment and not in the worktree.
- A temporary line in the worktree's `src/app/api/check/route.ts`, inside `POST`: `` console.log(`PR2_SETTINGS_PROBE=${process.env.PR2_SETTINGS_PROBE}`); ``.
- A worktree with `node_modules`: `git worktree add --detach <worktree> <branch>`, then `npm ci` in it.

- **Launch from the worktree.** `node $S/launch.mjs --mode start --cwd <worktree> --run <id>`, then `node $S/doctor.mjs --run <id>`. Add `--ai stub` to the launch to run without a key. Evidence still lands in the main checkout's `.verify/<id>/`.
- **Drive.** `node $S/drive.mjs --run <id> --feature settings --expect PR2_SETTINGS_PROBE=probe-value-123`. The driver checks that the server runs from a worktree, that the worktree has no `.env.local`, and that the main checkout has one. It submits a short made-up ad so the route runs, which makes one AI call. Pass: `.verify/<id>/server.log` holds a line with the expected text within 10 s.
- **Clean up.** `node $S/cleanup.mjs --run <id>`. Remove the log line (`git -C <worktree> diff --exit-code src/app/api/check/route.ts`), remove the variable, remove `.env.local` if you created it, then `git worktree remove <worktree>`.

## Gotchas

- A variable exported in your shell reaches the server too and fakes a pass. Launch from a shell that does not set it.
- `load-env.mjs` keeps a value that is already set, so a shell value also hides the file's value.
- `next build` also loads `next.config.ts`, so `build.log` can show the variable if the log line runs at module load. Keep the line inside `POST` and read `server.log`.
- Never commit the log line, the variable, or `.env.local`.
