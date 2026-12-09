# PR2 report

Goal. A runnable page and route that refuses bad input, plus a verify skill for later PRs.

PR2 is on branch `pr2/page`, cut from `origin/main` (which has PR1 merged as PR #1). Nothing is pushed and no PR is open. All PR2 boxes in `docs/PLAN.md` are ticked, including the PR1 dependency.

This is the fix round 1 version. It adds the missing evidence for "Result you see" and the unit boxes, real output for Live 4, file paths under "Logged, not fixed", and one small skill fix.

## What you get

- `npm run dev` or `npm start` serves one page with a "Job ad" paste box and a "Check" button. The box has no `maxLength`.
- `POST /api/check` refuses an empty ad (400), an ad over 10,000 characters (400), and the 11th check in an hour (429). Each has its own English message. An accepted ad gets "Checking is not connected yet."
- The limit counts Unicode code points. Exactly 10,000 is accepted. A refused ad does not use up a check. The visitor is the first `x-forwarded-for` address, and requests without it share one bucket.
- `.claude/skills/verify-job-check/` has launch, doctor, drive, cleanup, and perf helpers, plus `features/limits` and `features/settings`. It drives an installed Chrome or Edge through `playwright-core` and starts a fresh server for each run, from a checkout or a worktree. Evidence goes to the ignored `.verify/` in the main checkout.
- `launch.mjs` now re-checks the server 5 s after ready and fails if it is gone. The skill says to launch dev mode from PowerShell on Windows.
- `npm run verify` now also runs `next build`.
- `.gitignore` gains `.next/`, `.verify/`, and `next-env.d.ts`. `react` and `react-dom` are pinned at 19.3.1.

## Changes you did not ask for

- `test/load-env.test.ts` (a PR1 file) changed its env typing. Once `next` is imported, its types make `NODE_ENV` required on `ProcessEnv`, and `tsc` failed. The test does the same thing as before.
- `tsconfig.json` was rewritten by the first `next build`. The settings are kept in the repo's style.
- `next.config.ts` sets `agentRules: false` and `experimental.agentUpgrade: false`, because `next dev` otherwise writes an `AGENTS.md` into the repo. Measured in this round. Four dev launches wrote no `AGENTS.md`, and `git status` showed only the operator's files.
- Three `.gitkeep` files were removed, since those folders now hold code.
- `@types/react`, `@types/react-dom`, and `playwright-core` 1.65.2 are new dev dependencies.
- The first four commits do not pass `verify` alone, because `next build` needs an app. The branch head passes.

## Evidence

Each block shows the command, its output, and the exit code. `<repo>` and `<worktree>` replace local folder paths. `$S` is `.claude/skills/verify-job-check/scripts`. All commands ran from PowerShell in `<repo>` unless the block says otherwise.

The PR2 code is at commit `67d132d`. The next commit, `876d503`, changes only `docs/PLAN.md` and `docs/reports/PR2.md`, so the tree is identical for PR2 files. The fix commit `5c12d5d` changes only three skill files (`launch.mjs`, `SKILL.md`, `features/limits.md`). "Result you see" and Unit ran at `876d503`. Live 4 and the final `npm run verify` ran at `5c12d5d`. The commit `176231f` named in the previous report is not on the branch. It was `67d132d` before a trailer rewrite, so its tree is the same (inferred from the previous round, not rechecked). The previous-round blocks below still print `176231f` for that reason.

### Unit (measured, this round)

`test/handle-request.test.ts` has 6 tests, all through `handleRequest` with an injected clock and a stub matcher that records calls.

```text
PS <repo>> npx vitest run test/handle-request.test.ts --reporter verbose
 RUN  v5.1.2 <repo>

 ✓ test/handle-request.test.ts > handleRequest > refuses an empty or whitespace-only ad 1ms
 ✓ test/handle-request.test.ts > handleRequest > accepts 10,000 characters and refuses 10,001 without calling the matcher 0ms
 ✓ test/handle-request.test.ts > handleRequest > counts code points, not UTF-16 units 0ms
 ✓ test/handle-request.test.ts > handleRequest > refuses the 11th check in an hour and allows one after the window 0ms
 ✓ test/handle-request.test.ts > handleRequest > does not limit a second visitor 0ms
 ✓ test/handle-request.test.ts > handleRequest > does not spend a check on a refused long or empty ad 1ms

 Test Files  1 passed (1)
      Tests  6 passed (6)
exit 0
```

### Result you see: `next dev` (measured, this round)

The skill started the dev server, and the browser drive ran both cases (`long`, then `rate`) on it.

```text
PS <repo>> node $S/launch.mjs --mode dev --run pr2-fix1-dev
{"run":"pr2-fix1-dev","pid":31492,"port":53947,"url":"http://127.0.0.1:53947","mode":"dev","log":".verify/pr2-fix1-dev/server.log"}
exit 0
PS <repo>> node $S/doctor.mjs --run pr2-fix1-dev
PASS  recorded process is alive  pid 31492
PASS  port is owned by the recorded process tree  port 53947 listener pid 16840
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  876d503 -> 876d503
doctor pr2-fix1-dev (dev, http://127.0.0.1:53947): PASS
exit 0
PS <repo>> node $S/drive.mjs --run pr2-fix1-dev --feature limits
PASS  long: the box keeps all 10,001 pasted characters  10001 characters via clipboard paste
PASS  long: the length message shows  "This ad is too long. Paste at most 10,000 characters."
PASS  long: the route answers 400  HTTP 400
PASS  rate: submission 1 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
... (submissions 2 to 9 identical, each PASS with HTTP 200)
PASS  rate: submission 10 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 11 shows "You have used all 10 checks for this hour. Try again later."  "You have used all 10 checks for this hour. Try again later." HTTP 429
limits on http://127.0.0.1:53947 (dev, run pr2-fix1-dev): PASS
exit 0
PS <repo>> node $S/cleanup.mjs --run pr2-fix1-dev
"pidAlive": false, "portListener": null
cleanup pr2-fix1-dev: stopped, evidence kept in .verify/pr2-fix1-dev
exit 0
```

The rate case ran after the refused long ad on the same server and still got 10 accepted checks. So the refused ad did not use one up.

Screenshots in `.verify/pr2-fix1-dev/limits-20261209-114509/`:

- `01-long-pasted.png`, `02-long-refused.png` (the length message under the full box)
- `03-rate-01.png` to `12-rate-10.png` ("Checking is not connected yet.")
- `13-rate-11.png` (the rate message)
- also `aria.txt`, `responses.json`, `result.json`, `result.md`

I opened `02-long-refused.png` and `13-rate-11.png`. Each shows its message on the page.

### Live 1: launch, doctor, one drive, cleanup, evidence kept (previous round)

This block is from the previous round, on `next start` at the same PR2 code. The "Result you see" block above repeats the same four steps on `next dev` in this round.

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

### Live 2: `limits`, 10,001 characters (previous round)

```text
$ node $S/drive.mjs --run pr2-L2 --feature limits --case long
PASS  long: the box keeps all 10,001 pasted characters  10001 characters via clipboard paste
PASS  long: the length message shows  "This ad is too long. Paste at most 10,000 characters."
PASS  long: the route answers 400  HTTP 400
limits-long on http://127.0.0.1:54102 (start, run pr2-L2): PASS
exit 0
```

The paste is a real Ctrl+V. The screenshot shows the message under the full box.

### Live 3: `limits`, 11 submissions (previous round)

```text
$ node $S/drive.mjs --run pr2-L3 --feature limits --case rate
PASS  rate: submission 1 shows "Checking is not connected yet."  HTTP 200
... (submissions 2 to 9 identical)
PASS  rate: submission 10 shows "Checking is not connected yet."  HTTP 200
PASS  rate: submission 11 shows "You have used all 10 checks for this hour. Try again later."  HTTP 429
limits-rate on http://127.0.0.1:65097 (start, run pr2-L3): PASS
exit 0
```

### Live 4: `settings`, from a worktree (measured, this round)

Before. `<repo>/.env.local` did not exist (`Test-Path .env.local` gave `False`). The shell had no `PR2_SETTINGS_PROBE`. `git worktree list` showed only `<repo>`.

Setup, from PowerShell in `<repo>`:

```text
PS <repo>> git worktree add --detach <worktree> pr2/page
HEAD is now at 5c12d5d fix(verify-job-check): make launch say dev mode must start from PowerShell
exit 0
PS <worktree>> npm ci --no-audit --no-fund
added 376 packages in 36s
exit 0
PS <repo>> Set-Content -Encoding ascii -Path <repo>\.env.local -Value 'PR2_SETTINGS_PROBE=probe-value-123'
```

The temporary log line went into `<worktree>/src/app/api/check/route.ts`, as the first line inside `POST`:

```text
PS <worktree>> git diff
@@ -15,6 +15,7 @@ function status(outcome: Outcome): number {
 export async function POST(request: Request) {
+	console.log(`PR2_SETTINGS_PROBE=${process.env.PR2_SETTINGS_PROBE}`);
 	const body: unknown = await request.json().catch(() => null);
```

Run, from PowerShell in `<worktree>`:

```text
PS <worktree>> node $S/launch.mjs --mode start --run pr2-fix1-L4
{"run":"pr2-fix1-L4","pid":32568,"port":56892,"url":"http://127.0.0.1:56892","mode":"start","log":".verify/pr2-fix1-L4/server.log"}
exit 0
PS <worktree>> node $S/doctor.mjs --run pr2-fix1-L4
PASS  recorded process is alive  pid 32568
PASS  port is owned by the recorded process tree  port 56892 listener pid 32568
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  5c12d5d -> 5c12d5d
PASS  build exists  .next/BUILD_ID
doctor pr2-fix1-L4 (start, http://127.0.0.1:56892): PASS
exit 0
PS <worktree>> node $S/drive.mjs --run pr2-fix1-L4 --feature settings --expect PR2_SETTINGS_PROBE=probe-value-123
PASS  server runs from a worktree  worktree
PASS  the worktree has no .env.local of its own
PASS  the main checkout has .env.local
PASS  server log shows PR2_SETTINGS_PROBE=probe-value-123  PR2_SETTINGS_PROBE=probe-value-123
settings on http://127.0.0.1:56892 (start, run pr2-fix1-L4): PASS
exit 0
PS <worktree>> node $S/cleanup.mjs --run pr2-fix1-L4
cleanup pr2-fix1-L4: stopped, evidence kept in .verify/pr2-fix1-L4
exit 0
PS <repo>> Select-String -Path .verify\pr2-fix1-L4\server.log -Pattern PR2_SETTINGS_PROBE
.verify\pr2-fix1-L4\server.log:6:PR2_SETTINGS_PROBE=probe-value-123
```

Undo, from PowerShell in `<repo>`:

```text
PS <repo>> git -C <worktree> checkout -- src/app/api/check/route.ts
PS <repo>> git -C <worktree> diff --exit-code
exit 0
PS <repo>> Remove-Item <repo>\.env.local
PS <repo>> Test-Path .env.local
False
PS <repo>> git worktree remove --force <worktree>
exit 0
PS <repo>> git diff --exit-code -- . ':!docs/MANAGER.md'
exit 0
PS <repo>> git worktree list
<repo> 5c12d5d [pr2/page]
```

`--force` is needed because the worktree holds `node_modules` and `.next/`, which git does not track. `docs/MANAGER.md` is the operator's uncommitted file and was already modified before this run. A plain `git diff --exit-code` is 1 only because of it.

### Perf: refused long ad on `next start` (previous round)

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

p95 is nearest-rank, the 19th of 20. It leaves out request 1 (route cold start, 221.7 ms). The max is also under the limit. This is loopback timing with no warm-up. The route code is unchanged since, so I did not rerun it.

### `npm run verify` on the final tree (measured, this round)

```text
PS <repo>> $sw=[Diagnostics.Stopwatch]::StartNew(); npm run verify; $sw.Stop(); $sw.Elapsed.TotalSeconds
> tsc --noEmit && eslint . && npm test && next build && node scripts/check-repo.mjs
 Test Files  4 passed (4)
      Tests  95 passed (95)
   Duration  26.20s (tests 98%, import 2%)
Route (app)
┌ ○ /
├ ○ /_not-found
└ ƒ /api/check
check-repo: 28 files clean
exit 0
51.5
```

Measured. `npm run verify` took 51.5 s on the final tree and 49.6 s on the run before the fix commit. The reviewer measured about 53 s. PR1's limit is 60 s, so the margin is under 10 s. Vitest alone takes about 26 s of it. PR3 adds code and tests, so this limit may break there.

## Notes

- The page reads its message from the alert inside the form. Next.js renders its own empty `role="alert"`, so a global selector reads the wrong one. This is written into `features/limits.md`.
- `try1`, `try2`, and `try3-dev` in `.verify/` are development runs of the skill. `try1` failed on that duplicate alert before the driver was fixed. `pr2-fix1-bash`, `pr2-fix1-bash2`, and `pr2-fix1-guard` are this round's Git Bash and guard checks.
- The commit trailers on the earlier commits were rewritten to the Sonnet 5.5 line before the previous report. The branch is local only, so no shared history changed.

## Logged, not fixed

- The rate limiter lives in one process's memory (`src/app/api/check/route.ts` creates it at module load, `src/domain/rate-limit.ts` holds it). It resets on restart and is not shared across instances.
- The `hits` map in `src/domain/rate-limit.ts` never drops a visitor. Old timestamps are filtered out, but an empty list stays in the map, so memory grows with the number of distinct visitors until restart.
- A client can set its own `x-forwarded-for` on a local server to get a new bucket. The header is read in `src/app/api/check/route.ts`.
- Dev-server module reload keeping the limiter is inferred from a 429 after a reload (`src/app/api/check/route.ts`). The dev log did not show the module run again.
- Skill defect. The reviewer saw a dev server launched from Git Bash exit seconds after ready, 2 of 2 (`.claude/skills/verify-job-check/scripts/launch.mjs`). I did not reproduce it in 3 tries with the Bash tool. Launch and doctor in one call, launch and doctor in separate calls, and a `long` drive all passed (`.verify/pr2-fix1-bash`, `.verify/pr2-fix1-bash2`). The cause is unknown. Guess: it depends on how the calling shell ends its process group. Fixed in part in `5c12d5d`. `launch.mjs` now waits 5 s after ready, re-checks the pid and that the port has a listener, and fails with "Launch dev mode from PowerShell, not Git Bash." `SKILL.md` and `features/limits.md` say to launch dev mode from PowerShell on Windows. A guarded dev launch from PowerShell passed launch, doctor, and cleanup (`.verify/pr2-fix1-guard`). The failure path is not tested, because I could not make the server die. A server that dies after launch returns is still only caught by `doctor.mjs`.

## Not done

- Nothing is pushed and no PR is opened. The plan says PR2 waits for operator review.
