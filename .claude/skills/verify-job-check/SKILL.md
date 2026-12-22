---
name: verify-job-check
description: Drive the "Check me against your job ad" Next.js page and its POST /api/check route in a real browser (installed Chrome or Edge through playwright-core) on a fresh local server, and capture evidence in .verify/. Use for every live or perf box in docs/PLAN.md from PR2 on, or whenever you need proof that the page, the route, the input limits, the checked results, the build trace, the eval over the real ads, or settings loading work.
---

# Verify job-check

The app is one page with a paste box (`Job ad`), a `Check` button, and a message line (`role="alert"` inside the form). The button posts `{ ad }` to `/api/check`. The route refuses an empty ad, an ad over 10,000 characters, and the 11th check per visitor per hour. An accepted ad is checked by the real AI (`ANTHROPIC_API_KEY` from the main checkout's `.env.local`), and the results appear below the form in a block with `data-results` and `lang`. The rate limit lives in server memory, so every run starts its own fresh server. Never drive a server this skill did not start.

All commands run from the repo root (main checkout or worktree). `$S` below is `.claude/skills/verify-job-check/scripts`. Every helper prints what it did and exits non-zero on failure.

## Launch

```sh
node $S/launch.mjs [--mode start|dev] [--cwd <checkout>] [--run <id>] [--no-build]
```

- `--mode start` (default) runs `next build` in the checkout, then `next start`. Use it for perf and for any box that names `next start`. `--mode dev` runs `next dev`, which is fine for quick checks of `limits` and `settings`.
- `--cwd` is the checkout that serves the app: the main checkout or a git worktree. It defaults to the git top level of the current folder. The checkout needs `node_modules` (`npm ci` in a new worktree first).
- It picks a free port on `127.0.0.1`, starts the server detached, and waits until `GET /` returns the page heading (up to 180 s). Ready means the page renders, not only that the port answers. Then it checks again 5 s later and fails if the server has exited.
- On Windows the recorded pid is `serve.mjs`, which starts Next with a hidden console so no console window or Terminal tab opens. Next runs below it in the same process tree.
- It writes `.verify/<run-id>/server.json` (pid, port, url, mode, cwd, worktree, commit, log path), `server.log`, and `build.log` for start mode. `.verify/latest` names the newest run, so later helpers default to it.
- Evidence always goes to the main checkout's `.verify/`, also when the server runs from a worktree.
- The last stdout line is JSON: `{"run","pid","port","url","mode","log"}`.

If launch fails, it prints the log tail. Run Cleanup for that run id before you retry.

## Doctor

```sh
node $S/doctor.mjs [--run <id>]
```

Read-only. It passes when the recorded pid is alive, the port's listener is that pid or one of its children, `GET /` renders the heading, the checkout is still at the launched commit, and (start mode) `.next/BUILD_ID` exists. Writes `.verify/<run-id>/doctor/result.{json,md}`. Run it before every drive and whenever something looks off.

## Drive

```sh
node $S/drive.mjs --feature <name> [--run <id>] [--case <case>] [--headed] [--channel chrome|msedge] [feature flags]
```

`drive.mjs` is generic. It opens an installed Chrome (falls back to Edge, no browser download), grants clipboard access, opens the page, records every `/api/` response, and calls the default export of `../features/<name>.mjs` with `{ page, server, dir, args, responses, check, shot, serverLog }`. A feature calls `check(name, pass, detail)` once per predicate and `shot(name)` after each user action. To add a feature, write `features/<name>.mjs` and `features/<name>.md`, and list it in `features/README.md`.

Stable handles: `getByRole("textbox", { name: "Job ad" })`, `getByRole("button", { name: "Check" })`, `locator("form").getByRole("alert")`, and for results `[data-results]` (with `lang`), `[data-result]` (`data-status`, `data-nice-to-have`), `[data-term]`, and `[data-line]` (`data-skill`, `data-category`, `data-level`). Next.js adds its own empty `alert` (the route announcer), so always scope the alert to the form.

Features today, with the launch mode each uses:

| Feature | Command | Launch mode |
|---------|---------|-------------|
| `limits` | `drive.mjs --feature limits [--case long\|rate]` | start (dev acceptable) |
| `settings` | `drive.mjs --feature settings --expect NAME=value` | start from a worktree (dev acceptable) |
| `results` | `drive.mjs --feature results` (5 real AI checks), or `--ad-file <path> --source <skill list>` (1) | start |
| build trace | `build-trace.mjs [--cwd <checkout>]` after `npm run build` | no server |
| eval | `eval.mjs [--run <id>] [--check \| --probes]` | no server |
| perf | `perf-long-ad.mjs [--n 20] [--limit-ms 500]` | start only |

## Evidence

Each drive writes `.verify/<run-id>/<feature>[-<case>]-<timestamp>/` with numbered screenshots of each action and its result, `aria.txt` (ARIA snapshot of the final page), `responses.json` (status and body of each `/api/` response), and `result.json` plus `result.md` with PASS or FAIL per predicate. The run folder keeps `server.json`, `server.log`, `build.log`, `doctor/`, and `cleanup.json`. `.verify/` is gitignored.

Proof standards: drive the real page as a user does (paste, click), not the route alone, unless the box is a perf probe. Capture the action and the resulting state. Pair what the page shows with the route's status and body. Use made-up ad text only, never a real ad or ad name. The `results` feature checks the five made-up ads in `scripts/live-ads.mjs`. With `--ad-file` it is the one exception: it reads one real ad outside the repo, and prints only skill names and counts. The eval is the other exception: it reads the real ads in `ADS_DIR` and prints each only as a label.

## Cleanup

```sh
node $S/cleanup.mjs [--run <id>]
```

It kills only the recorded process tree: `taskkill /T /F /PID <pid>` on Windows, `kill -TERM -<pid>` (the detached process group) elsewhere. It never kills by name and never deletes `.verify/`. It waits until the pid is gone and the port has no listener, then writes `cleanup.json`. It is safe to run twice. Run it after every run, also after a failed one.

## Helpers

| Script | Invocation |
|--------|------------|
| `scripts/launch.mjs` | `node $S/launch.mjs --mode start` |
| `scripts/doctor.mjs` | `node $S/doctor.mjs --run <id>` |
| `scripts/drive.mjs` | `node $S/drive.mjs --run <id> --feature limits` |
| `scripts/perf-long-ad.mjs` | `node $S/perf-long-ad.mjs --run <id> --n 20 --limit-ms 500` |
| `scripts/build-trace.mjs` | `node $S/build-trace.mjs` |
| `scripts/eval.mjs` | `node $S/eval.mjs --run <id> --check` |
| `scripts/cleanup.mjs` | `node $S/cleanup.mjs --run <id>` |
| `scripts/serve.mjs` | started by `launch.mjs` on Windows only |
| `scripts/lib.mjs` | shared code: args, run folders, process tree, result writer |

A full run:

```sh
node $S/launch.mjs --mode start --run pr2-limits
node $S/doctor.mjs --run pr2-limits
node $S/drive.mjs --run pr2-limits --feature limits
node $S/cleanup.mjs --run pr2-limits
ls .verify/pr2-limits
```

`perf-long-ad.mjs` posts a made-up 10,001-character ad to `/api/check` N times in a row, times each with `performance.now()` around `fetch` plus reading the body, and reports every sample, the median, and the nearest-rank p95. It fails if any response is not `400 {"ok":false,"reason":"too_long"}` or p95 is over the limit. The first request after launch includes the route's cold start, so read it separately from the rest.
