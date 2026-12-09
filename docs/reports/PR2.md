# PR2 report

Goal. A runnable page and route that refuses bad input, plus a verify skill for later PRs.

PR2 is on branch `pr2/page`, cut from `origin/main` (which has PR1 merged as PR #1). Nothing is pushed and no PR is open. All PR2 boxes in `docs/PLAN.md` are ticked, including the PR1 dependency.

## What you get

- `npm run dev` or `npm start` serves one page with a "Job ad" paste box and a "Check" button. The box has no `maxLength`.
- `POST /api/check` refuses an empty ad (400), an ad over 10,000 characters (400), and the 11th check in an hour (429). Each has its own English message. An accepted ad gets "Checking is not connected yet."
- The limit counts Unicode code points. Exactly 10,000 is accepted. A refused ad does not use up a check. The visitor is the first `x-forwarded-for` address, and requests without it share one bucket.
- `.claude/skills/verify-job-check/` has launch, doctor, drive, cleanup, and perf helpers, plus `features/limits` and `features/settings`. It drives an installed Chrome or Edge through `playwright-core` and starts a fresh server for each run, from a checkout or a worktree. Evidence goes to the ignored `.verify/` in the main checkout.
- `npm run verify` now also runs `next build`.
- `.gitignore` gains `.next/`, `.verify/`, and `next-env.d.ts`. `react` and `react-dom` are pinned at 19.3.1.

## Changes you did not ask for

- `test/load-env.test.ts` (a PR1 file) changed its env typing. Once `next` is imported, its types make `NODE_ENV` required on `ProcessEnv`, and `tsc` failed. The test does the same thing as before.
- `tsconfig.json` was rewritten by the first `next build`. The settings are kept in the repo's style.
- `next.config.ts` sets `agentRules: false` and `experimental.agentUpgrade: false`, because `next dev` otherwise writes an `AGENTS.md` into the repo. Inferred, not rerun: the setting keeps it off.
- Three `.gitkeep` files were removed, since those folders now hold code.
- `@types/react`, `@types/react-dom`, and `playwright-core` 1.65.2 are new dev dependencies.
- The first four commits do not pass `verify` alone, because `next build` needs an app. The branch head passes.

## Evidence

Each block shows the command, the last lines of its output, and the exit code. `<repo>` and `<worktree>` replace local folder paths. `$S` is `.claude/skills/verify-job-check/scripts`. Every run used a fresh server on `next start`, built from the branch at commit `176231f` (its content is unchanged by the later trailer rewrite).

### Unit

`test/handle-request.test.ts` has 6 tests, all through `handleRequest` with an injected clock and a stub matcher that records calls. They cover: empty and whitespace-only refusal, 10,000 accepted and 10,001 refused with no matcher call, code-point counting, the 11th check refused and a check at the window edge accepted, a second visitor unaffected, and refused ads not using a slot.

### Result you see

I curled a `next dev` server (port 3217), and the L2 and L3 browser runs below show the same refusals on the page.

| Request | Body | Status |
|---|---|---|
| empty | `{"ok":false,"reason":"empty"}` | 400 |
| 10,001 characters | `{"ok":false,"reason":"too_long"}` | 400 |
| 10,000 characters | `{"ok":false,"reason":"unavailable"}` | 200 |
| 11th check | `{"ok":false,"reason":"rate_limited"}` | 429 |
| second visitor | `{"ok":false,"reason":"unavailable"}` | 200 |

### Live 1: launch, doctor, one drive, cleanup, evidence kept

```text
$ node $S/launch.mjs --mode start --run pr2-L1
{"run":"pr2-L1","pid":22268,"port":54008,"url":"http://127.0.0.1:54008","mode":"start",...}
exit 0
$ node $S/doctor.mjs --run pr2-L1
PASS  recorded process is alive  pid 22268
PASS  port is owned by the recorded process tree  port 54008 listener pid 22268
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  176231f -> 176231f
PASS  build exists  .next/BUILD_ID
exit 0
$ node $S/drive.mjs --run pr2-L1 --feature limits --case long
limits-long on http://127.0.0.1:54008 (start, run pr2-L1): PASS
exit 0
$ node $S/cleanup.mjs --run pr2-L1
"pidAlive": false, "portListener": null
cleanup pr2-L1: stopped, evidence kept in .verify/pr2-L1
exit 0
$ ls -R .verify/pr2-L1
build.log cleanup.json console.txt doctor/ limits-long-20261209-095618/ server.json server.log
limits-long-20261209-095618: 01-long-pasted.png 02-long-refused.png aria.txt responses.json result.json result.md
exit 0
```

### Live 2: `limits`, 10,001 characters

```text
$ node $S/drive.mjs --run pr2-L2 --feature limits --case long
PASS  long: the box keeps all 10,001 pasted characters  10001 characters via clipboard paste
PASS  long: the length message shows  "This ad is too long. Paste at most 10,000 characters."
PASS  long: the route answers 400  HTTP 400
limits-long on http://127.0.0.1:54102 (start, run pr2-L2): PASS
exit 0
```

The paste is a real Ctrl+V. The screenshot shows the message under the full box.

### Live 3: `limits`, 11 submissions

```text
$ node $S/drive.mjs --run pr2-L3 --feature limits --case rate
PASS  rate: submission 1 shows "Checking is not connected yet."  HTTP 200
... (submissions 2 to 9 identical)
PASS  rate: submission 10 shows "Checking is not connected yet."  HTTP 200
PASS  rate: submission 11 shows "You have used all 10 checks for this hour. Try again later."  HTTP 429
limits-rate on http://127.0.0.1:65097 (start, run pr2-L3): PASS
exit 0
```

### Live 4: `settings`, from a worktree

Setup: `<repo>/.env.local` did not exist. I created it with one harmless variable, `PR2_SETTINGS_PROBE`, and no other copy existed. In a new worktree I added a temporary `console.log` of it to the route.

```text
$ node $S/launch.mjs --mode start --run pr2-L4      (cwd <worktree>)
exit 0
$ node $S/doctor.mjs --run pr2-L4
exit 0
$ node $S/drive.mjs --run pr2-L4 --feature settings --expect PR2_SETTINGS_PROBE=probe-value-123
PASS  server runs from a worktree  worktree
PASS  the worktree has no .env.local of its own
PASS  the main checkout has .env.local
PASS  server log shows PR2_SETTINGS_PROBE=probe-value-123  PR2_SETTINGS_PROBE=probe-value-123
settings on http://127.0.0.1:55807 (start, run pr2-L4): PASS
exit 0
$ node $S/cleanup.mjs --run pr2-L4
exit 0
$ grep PR2_SETTINGS_PROBE .verify/pr2-L4/server.log
PR2_SETTINGS_PROBE=probe-value-123
exit 0
```

Undo: `git checkout -- src/app/api/check/route.ts` left `git diff --exit-code` at 0. I deleted `<repo>/.env.local` and removed the worktree. `git worktree list` shows only `<repo>`.

### Perf: refused long ad on `next start`

Metric: response time of a 10,001-character ad. Probe: 20 requests, 95th percentile. Baseline: none, no route existed. Limit: 500 ms.

```text
$ node $S/perf-long-ad.mjs --run pr2-P1 --n 20 --limit-ms 500
# 1 221.7 ms  # 2 24.6  # 3 13.0  # 4 8.8   # 5 23.2  # 6 13.6  # 7 15.4  # 8 15.8  # 9 8.2  #10 23.3
#11 14.4      #12 15.3  #13 14.8  #14 16.0  #15 17.5  #16 13.7  #17 14.1  #18 15.9  #19 15.3 #20 16.2
n=20 min=8.2 median=15.3 p95=24.6 max=221.7 ms (limit 500 ms)
PASS  every response is the too_long refusal  400
PASS  p95 at or under 500 ms  p95 24.6 ms over 20 requests
exit 0
```

p95 is nearest-rank, the 19th of 20. It leaves out request 1 (route cold start, 221.7 ms). The max is also under the limit. This is loopback timing with no warm-up.

### `npm run verify`, run by me on the final tree

```text
Route (app)
┌ ○ /
├ ○ /_not-found
└ ƒ /api/check
check-repo: 28 files clean
exit 0
```

Earlier, the app agent's run on its head showed `95 passed (95)` tests.

## Notes

- The page reads its message from the alert inside the form. Next.js renders its own empty `role="alert"`, so a global selector reads the wrong one. This is written into `features/limits.md`.
- `try1`, `try2`, and `try3-dev` in `.verify/` are development runs of the skill. `try1` failed on that duplicate alert before the driver was fixed.
- The commit trailers on the last two commits were rewritten to the Sonnet 5.5 line before I wrote this report. The branch is local only, so no shared history changed.

## Logged, not fixed

- The rate limiter lives in one process's memory. It resets on restart and is not shared across instances.
- A client can set its own `x-forwarded-for` on a local server to get a new bucket.
- Dev-server module reload keeping the limiter is inferred from a 429 after a reload. The dev log did not show the module run again.

## Not done

- Nothing is pushed and no PR is opened. The plan says PR2 waits for operator review.
