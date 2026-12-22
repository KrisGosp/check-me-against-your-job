---
name: verify-job-check
description: Drive the "Check me against your job ad" Next.js page and its POST /api/check route in a real browser (installed Chrome or Edge through playwright-core) on a fresh local server, and capture evidence in .verify/. Use for every live or perf box in docs/PLAN.md from PR2 on, or whenever you need proof that the page, the route, the input limits, the checked results, their language, the sample ad, the AI request, the build trace, the eval over the real ads, or settings loading work.
---

# Verify job-check

The app is one page with a paste box (`Job ad`), a `Check` button, a `Try a sample` button, and a message line (`role="alert"` inside the form). `Check` posts `{ ad }` to `/api/check`. `Try a sample` fills the box with a made-up ad and posts that. The route refuses an empty ad, an ad over 10,000 characters, and the 11th check per visitor per hour. An accepted ad goes to the AI, which only returns the technical terms of the ad and its language. Code then finds the skill lines for each term. The AI is the real AI (`ANTHROPIC_API_KEY` from the main checkout's `.env.local`), or the stub AI, which needs no key. The results appear below the form, under the English heading "Results", in a block with `data-results` and `lang`. Every label in that block is in the language of `lang`. The rate limit lives in server memory, so every run starts its own fresh server. Never drive a server this skill did not start.

All commands run from the repo root (main checkout or worktree). `$S` below is `.claude/skills/verify-job-check/scripts`. Every helper prints what it did and exits non-zero on failure.

## Launch

```sh
node $S/launch.mjs [--mode start|dev] [--ai real|stub] [--stray] [--cwd <checkout>] [--run <id>] [--no-build]
```

- `--mode start` (default) runs `next build` in the checkout, then `next start`. Use it for perf and for any box that names `next start`. `--mode dev` runs `next dev`, which is fine for quick checks of `limits` and `settings`.
- `--ai real` (default) leaves the AI settings alone. `--ai stub` starts the stub AI and points the server at it with a dummy key. A real key on the machine is then never used. See [Stub AI](#stub-ai).
- `--stray` needs `--ai stub`. For the third live ad, the stub then also returns a term that the ad does not contain. `results` proves on such a run that the page does not show it.
- `--cwd` is the checkout that serves the app: the main checkout or a git worktree. It defaults to the git top level of the current folder. The checkout needs `node_modules` (`npm ci` in a new worktree first).
- It picks a free port on `127.0.0.1`, starts the server detached, and waits until `GET /` returns the page heading (up to 180 s). Ready means the page renders, not only that the port answers. Then it checks again 5 s later and fails if the server has exited.
- On Windows the recorded pid is `serve.mjs`, which starts Next with a hidden console so no console window or Terminal tab opens. Next runs below it in the same process tree.
- It writes `.verify/<run-id>/server.json` (pid, port, url, mode, cwd, worktree, commit, log path), `server.log`, and `build.log` for start mode. A stub run adds `stub` to `server.json` (pid, port, url, path of the request log, and whether `--stray` was given), plus `ai-requests.jsonl` and `ai-stub.log`. `.verify/latest` names the newest run, so later helpers default to it.
- Evidence always goes to the main checkout's `.verify/`, also when the server runs from a worktree.
- The last stdout line is JSON: `{"run","pid","port","url","mode","ai","log"}`.

If launch fails, it prints the log tail. Run Cleanup for that run id before you retry.

## Stub AI

The stub AI is a small local server that stands in for `POST /v1/messages`. It answers from the table in `scripts/stub-answers.mjs`, which maps the exact text of an ad to the answer a correct AI would give. Every other request gets HTTP 500, so the page shows "Checking is not available right now. Try again later." and the box fails. There is no near match and no default answer.

It appends one JSON line per request (`at`, `method`, `path`, `status`, `body`, `answer`) to `ai-requests.jsonl` before it answers. `body` is the raw request text. `answer` is what the stub returned from its table, and is missing for HTTP 500. Headers are never recorded.

**A stub run proves the code. It proves nothing about what the real AI extracts from an ad.** These checks need the real AI:

- the full `eval` over the ads in `ADS_DIR`
- `results --ad-file`

To run a script that calls the AI without a server:

```sh
node $S/with-stub.mjs <command...>
node $S/with-stub.mjs npm run measure
node $S/with-stub.mjs node $S/eval.mjs --probes
```

It starts its own stub, runs the command, and exits with the command's exit code. The request log is `.verify/<stamp>-with-stub/ai-requests.jsonl`. The stamp has whole seconds, so a second run that starts in the same second fails with `EEXIST`. `measure` can finish within a second, so put `sleep 1` between two runs.

To add an ad, add an entry to `STUB_ANSWERS` in `scripts/stub-answers.mjs`. The key is the exact ad text. An answer has only the ad's language and its terms, because code finds the skill lines. Each `term` is exact text from the ad. Write what a correct AI would return, not what makes a box pass. Use made-up ads only.

`--stray` serves a second table, `STRAY_ANSWERS`, which differs in the third live ad only. That answer is wrong on purpose. `with-stub.mjs` never serves it, because the first eval probe has the same ad text, and the eval counts a dropped term as an error.

## Doctor

```sh
node $S/doctor.mjs [--run <id>]
```

Read-only. It passes when the recorded pid is alive, the port's listener is that pid or one of its children, `GET /` renders the heading, the checkout is still at the launched commit, and (start mode) `.next/BUILD_ID` exists. On a stub run, the stub must also be alive and own its port. Doctor sends the stub no request, so its log stays clean. Writes `.verify/<run-id>/doctor/result.{json,md}`. Run it before every drive and whenever something looks off.

## Drive

```sh
node $S/drive.mjs --feature <name> [--run <id>] [--case <case>] [--headed] [--channel chrome|msedge] [feature flags]
```

`drive.mjs` is generic. It opens an installed Chrome (falls back to Edge, no browser download), grants clipboard access, opens the page, records every `/api/` response, and calls the default export of `../features/<name>.mjs` with `{ page, server, dir, args, responses, check, shot, serverLog, aiRequests }`. A feature calls `check(name, pass, detail)` once per predicate and `shot(name)` after each user action. `aiRequests()` returns the parsed lines of the stub's log, or `undefined` on the real AI. The result title and the `ai` field of `result.json` say "stub AI" or "real AI". To add a feature, write `features/<name>.mjs` and `features/<name>.md`, and list it in `features/README.md`.

Stable handles: `getByRole("textbox", { name: "Job ad" })`, `getByRole("button", { name: "Check" })`, `getByRole("button", { name: "Try a sample" })`, `locator("form").getByRole("alert")`, and for results `[data-results]` (with `lang`), `[data-result]` (`data-status`, `data-nice-to-have`), `[data-term]`, and `[data-line]` (`data-skill`, `data-category`, `data-level`). The displayed labels have their own handles: `[data-label="status"]`, `[data-label="nice-to-have"]`, `[data-label="level"]` (in a `[data-line]`), `[data-friendly]` (in a missing result), and `[data-level-meanings]` (present when a result is "Yes"). Next.js adds its own empty `alert` (the route announcer), so always scope the alert to the form.

Features today, with the launch mode each uses:

| Feature | Command | Launch mode |
|---------|---------|-------------|
| `limits` | `drive.mjs --feature limits [--case long\|rate]` | start (dev acceptable) |
| `settings` | `drive.mjs --feature settings --expect NAME=value` | start from a worktree (dev acceptable) |
| `results` | `drive.mjs --feature results` (5 AI checks), `--case no-skills` (1), or `--ad-file <path> --source <skill list>` (1, real AI only) | start |
| `languages-and-sample` | `drive.mjs --feature languages-and-sample` (6 AI checks), or `--case sample\|live-ad\|bulgarian\|german\|injection\|no-skills-bulgarian` (1) | start |
| `request` | `drive.mjs --feature request --source <skill list> --aliases <alias file>`, after the other drives of the run (no AI check) | start with `--ai stub` (dev acceptable) |
| `stub` | `drive.mjs --feature stub` | start with `--ai stub` (dev acceptable) |
| build trace | `build-trace.mjs [--cwd <checkout>] [--expect <file,file>]` after `npm run build` | no server |
| eval | `eval.mjs [--run <id>] [--check \| --probes]` | no server |
| perf | `perf-long-ad.mjs [--n 20] [--limit-ms 500]` | start only |

## Evidence

Each drive writes `.verify/<run-id>/<feature>[-<case>]-<timestamp>/` with numbered screenshots of each action and its result, `aria.txt` (ARIA snapshot of the final page), `responses.json` (status and body of each `/api/` response), and `result.json` plus `result.md` with PASS or FAIL per predicate. The run folder keeps `server.json`, `server.log`, `build.log`, `doctor/`, `cleanup.json`, and on a stub run `ai-requests.jsonl` and `ai-stub.log`. `.verify/` is gitignored.

Proof standards: drive the real page as a user does (paste, click), not the route alone, unless the box is a perf probe. Capture the action and the resulting state. Pair what the page shows with the route's status and body. Use made-up ad text only, never a real ad or ad name. The `results` feature checks the five made-up ads in `scripts/live-ads.mjs`, or with `--case no-skills` one more from `scripts/stub-answers.mjs`. The `languages-and-sample` feature checks the sample ad of the page, the first of those five, and four more from `scripts/stub-answers.mjs`. `results --ad-file` is one exception: it reads one real ad outside the repo, and prints only skill names and counts. The eval is the other: it reads the real ads in `ADS_DIR` and prints each only as a label.

## Cleanup

```sh
node $S/cleanup.mjs [--run <id>]
```

It kills only the recorded process trees, the server and then the stub AI if there is one: `taskkill /T /F /PID <pid>` on Windows, `kill -TERM -<pid>` (the detached process group) elsewhere. It never kills by name and never deletes `.verify/`. For each one it waits until the pid is gone and the port has no listener. Then it writes `cleanup.json`, which lists each process by name, and exits 1 if one is still running. It is safe to run twice. Run it after every run, also after a failed one.

## Helpers

| Script | Invocation |
|--------|------------|
| `scripts/launch.mjs` | `node $S/launch.mjs --mode start --ai stub` |
| `scripts/doctor.mjs` | `node $S/doctor.mjs --run <id>` |
| `scripts/drive.mjs` | `node $S/drive.mjs --run <id> --feature limits` |
| `scripts/perf-long-ad.mjs` | `node $S/perf-long-ad.mjs --run <id> --n 20 --limit-ms 500` |
| `scripts/build-trace.mjs` | `node $S/build-trace.mjs --expect <file,file>` |
| `scripts/eval.mjs` | `node $S/eval.mjs --run <id> --check` |
| `scripts/cleanup.mjs` | `node $S/cleanup.mjs --run <id>` |
| `scripts/with-stub.mjs` | `node $S/with-stub.mjs npm run measure` |
| `scripts/stub-ai.mjs` | started by `launch.mjs --ai stub` and `with-stub.mjs` |
| `scripts/stub-answers.mjs` | the stub's two tables, the short ad that `limits`, `settings` and `stub` submit, the ad of `results --case no-skills`, and four ads of `languages-and-sample`. The sample ad comes from `src/domain/sample-ad.ts` |
| `scripts/request-rules.mjs` | what the AI request must not hold outside the ad: used by the `request` feature and by `npm test` |
| `scripts/serve.mjs` | started by `launch.mjs` on Windows only |
| `scripts/lib.mjs` | shared code: args, run folders, process tree, result writer |

A full run:

```sh
node $S/launch.mjs --mode start --ai stub --run pr2-limits
node $S/doctor.mjs --run pr2-limits
node $S/drive.mjs --run pr2-limits --feature limits
node $S/cleanup.mjs --run pr2-limits
ls .verify/pr2-limits
```

`perf-long-ad.mjs` posts a made-up 10,001-character ad to `/api/check` N times in a row, times each with `performance.now()` around `fetch` plus reading the body, and reports every sample, the median, and the nearest-rank p95. It fails if any response is not `400 {"ok":false,"reason":"too_long"}` or p95 is over the limit. The first request after launch includes the route's cold start, so read it separately from the rest.
