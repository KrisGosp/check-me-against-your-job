# PR2 report

Goal. A runnable page and route that refuses bad input, plus a verify skill for later PRs.

PR2 is on branch `pr2/page`, cut from `origin/main` (which has PR1 merged as PR #1). Nothing is pushed and no PR is open. All PR2 boxes in `docs/PLAN.md` are ticked, including the PR1 dependency.

This is the fix round 2 version. Round 2 does one thing: it stops the verify skill from opening stray console windows on Windows. No page, route or domain code changed. Round 1 added the evidence for "Result you see", the unit boxes and Live 4.

## What you get

- `npm run dev` or `npm start` serves one page with a "Job ad" paste box and a "Check" button. The box has no `maxLength`.
- `POST /api/check` refuses an empty ad (400), an ad over 10,000 characters (400), and the 11th check in an hour (429). Each has its own English message. An accepted ad gets "Checking is not connected yet."
- The limit counts Unicode code points. Exactly 10,000 is accepted. A refused ad does not use up a check. The visitor is the first `x-forwarded-for` address, and requests without it share one bucket.
- `.claude/skills/verify-job-check/` has launch, doctor, drive, cleanup, and perf helpers, plus `features/limits` and `features/settings`. It drives an installed Chrome or Edge through `playwright-core` and starts a fresh server for each run, from a checkout or a worktree. Evidence goes to the ignored `.verify/` in the main checkout.
- `launch.mjs` re-checks the server 5 s after ready and fails if it is gone. On Windows it starts the server through a small relay, `serve.mjs`, and every process call in the scripts passes `windowsHide`. Launching the skill no longer opens a Terminal tab (see "Stray windows").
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

The PR2 code is at commit `67d132d`. The commit `176231f` named in the first report is not on the branch. Its tree is the same as `67d132d` (measured):

```text
PS <repo>> git rev-parse '176231f^{tree}' '67d132d^{tree}'
60a2752438ba3264e94c033c7e561c5648c01c01
60a2752438ba3264e94c033c7e561c5648c01c01
```

The commit `876d503` changes only `docs/PLAN.md` and `docs/reports/PR2.md`. The fix commits `5c12d5d` (round 1) and `a430556` (round 2) change only skill files. The Unit and "Result you see" blocks ran at `876d503` and `5c12d5d` (round 1). The Stray windows, Live 2 and 3, Perf and `npm run verify` blocks ran in round 2 on the same files as `a430556` (before its message was reworded). Live 4 ran at `5c12d5d`, before the skill scripts changed. I did not rerun it in round 2, although `launch.mjs` changed after it.

### Stray windows (measured, round 2)

Round 1 asked for `windowsHide` on every process call. Round 2 adds it to `lib.mjs` (git, netstat, lsof, powershell, ps), `cleanup.mjs` (taskkill, kill) and the `launch.mjs` build. A grep found no process calls in `doctor.mjs`, `drive.mjs` or `perf-long-ad.mjs`.

The main cause was the server spawn. `launch.mjs` started Next with `detached: true`. On Windows a detached child has no console, so each child Next starts opens a new one, and Windows Terminal shows it as a tab.

**The suggested fix does not work.** I dropped `detached` and kept `windowsHide: true`. Launch passed its 5 s recheck, and doctor then failed with "recorded process is alive pid 24780". The server log ended cleanly with no error. Node kills a non-detached child when the parent exits (inferred from this result, not from the Node source). So `launch.mjs` still starts its child detached. On Windows that child is `serve.mjs` (10 lines). It starts Next with `windowsHide: true` and piped stdio, so Next and its children share one hidden console, and it copies the output to the log. Elsewhere Next still runs detached directly.

Check. A watcher polled every 200 ms and logged each new `OpenConsole`, `conhost` or `WindowsTerminal` process, and any new process with a visible window. The script is the session scratchpad file `watch-consoles.ps1` (not in the repo). It ran in the background during one pass of launch, doctor, `drive --feature limits --case long` and cleanup in `start` mode, then the same four steps in `dev` mode, all from PowerShell:

```text
PS <repo>> powershell -NoProfile -ExecutionPolicy Bypass -File <scratchpad>\watch-consoles.ps1 -Log <scratchpad>\watch-before.log -StopFile <scratchpad>\stop-before
```

Before (code at `7d4422f`, runs `pr2-fix2-before-start` and `pr2-fix2-before-dev`, all PASS). Two `OpenConsole` processes, one per server start (15:16:21 and 15:16:39):

```text
start 2026-12-09T15:16:06 baseline=30 pids
NEW 15:16:11.042 pid=35336 name=conhost window=0 parent=34560(cmd)
NEW 15:16:12.957 pid=5052 name=conhost window=0 parent=()
NEW 15:16:13.199 pid=32608 name=conhost window=0 parent=()
NEW 15:16:21.616 pid=25348 name=conhost window=0 parent=()
NEW 15:16:21.863 pid=10676 name=OpenConsole window=0 parent=()
NEW 15:16:23.332 pid=11276 name=conhost window=0 parent=()
NEW 15:16:23.569 pid=14072 name=conhost window=0 parent=()
NEW 15:16:28.492 pid=30916 name=conhost window=0 parent=()
NEW 15:16:28.731 pid=33976 name=conhost window=0 parent=()
NEW 15:16:33.770 pid=20152 name=conhost window=0 parent=()
NEW 15:16:34.024 pid=34648 name=conhost window=0 parent=()
NEW 15:16:39.116 pid=35248 name=conhost window=0 parent=10064(node)
NEW 15:16:39.377 pid=34352 name=OpenConsole window=0 parent=1628(svchost)
NEW 15:16:57.095 pid=28912 name=conhost window=0 parent=()
NEW 15:16:57.336 pid=31416 name=conhost window=0 parent=()
NEW 15:16:57.820 pid=33308 name=conhost window=0 parent=34824(powershell)
NEW 15:16:59.039 pid=34540 name=conhost window=0 parent=31760(cmd)
stop polls=199
```

After (committed code, runs `pr2-fix2-after2-start` and `pr2-fix2-after2-dev`, all PASS). No `OpenConsole` and nothing with a visible window:

```text
start 2026-12-09T15:19:36 baseline=31 pids
NEW 15:19:39.686 pid=35016 name=conhost window=0 parent=30940(node)
NEW 15:19:41.100 pid=10736 name=conhost window=0 parent=()
NEW 15:19:48.947 pid=10712 name=conhost window=0 parent=()
NEW 15:19:49.522 pid=29416 name=conhost window=0 parent=35508(node)
NEW 15:19:56.995 pid=29852 name=conhost window=0 parent=33488(powershell)
NEW 15:20:06.756 pid=34712 name=conhost window=0 parent=()
NEW 15:20:08.294 pid=34164 name=conhost window=0 parent=()
NEW 15:20:08.824 pid=21392 name=conhost window=0 parent=30732(node)
NEW 15:20:11.809 pid=35164 name=conhost window=0 parent=()
NEW 15:20:18.826 pid=14988 name=conhost window=0 parent=()
NEW 15:20:19.646 pid=6436 name=conhost window=0 parent=32488(powershell)
NEW 15:20:31.631 pid=4276 name=conhost window=0 parent=()
NEW 15:20:32.176 pid=34464 name=conhost window=0 parent=()
NEW 15:20:33.649 pid=26792 name=conhost window=0 parent=31032(powershell)
NEW 15:20:34.772 pid=34616 name=conhost window=0 parent=296(cmd)
stop polls=193
```

Every `conhost` in both runs has `window=0`. The remaining `conhost` lines appear in both runs in similar numbers. I infer they belong to the harness's own shells and to the hidden console of `serve.mjs`. That the `OpenConsole` under `svchost` is the Terminal tab is also inferred. I did not look at the Terminal UI.

**Dev mode from Git Bash** (Bash tool, 3 tries, 10 s wait, after the fix). The server stayed alive in 3 of 3, and doctor and `drive --feature limits --case long` passed each time (`.verify/pr2-fix2-gb-dev-1` to `-3`). The old `launch.mjs` from `7d4422f` also stayed alive in one Git Bash run (`pr2-fix2-gb-dev-old`). So the early exit from the previous report did not happen today with either version, and this fix cannot be credited with removing it. I took "launch dev mode from PowerShell" out of `SKILL.md`. `features/limits.md` now says the exit was seen once, the guard stays, and PowerShell is the fallback if the guard trips in dev mode.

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

### Live 1: launch, doctor, one drive, cleanup, evidence kept (round 1, `next start`, condensed)

This block is condensed (`...` marks cut lines). The raw output is in `.verify/pr2-L1`. The "Result you see" block repeats the same four steps on `next dev`.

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

### Live 2 and 3: `limits`, 10,001 characters then 11 submissions (round 2, raw)

One fresh `next start` server, run `pr2-fix2-L1`, `drive.mjs --feature limits` with no `--case` (long, then rate). Raw output, nothing cut. Evidence in `.verify/pr2-fix2-L1/limits-20261209-132348/`.

```text
PASS  long: the box keeps all 10,001 pasted characters  10001 characters via clipboard paste
PASS  long: the length message shows  "This ad is too long. Paste at most 10,000 characters."
PASS  long: the route answers 400  HTTP 400
PASS  rate: submission 1 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 2 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 3 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 4 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 5 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 6 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 7 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 8 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 9 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 10 shows "Checking is not connected yet."  "Checking is not connected yet." HTTP 200
PASS  rate: submission 11 shows "You have used all 10 checks for this hour. Try again later."  "You have used all 10 checks for this hour. Try again later." HTTP 429
limits on http://127.0.0.1:55852 (start, run pr2-fix2-L1): PASS
drive exit=0
```

The paste is a real Ctrl+V. I did not reopen the screenshots in round 2.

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

### Perf: refused long ad on `next start` (measured, round 2, raw)

Metric: response time of a 10,001-character ad. Probe: 20 requests, 95th percentile. Baseline: none, no route existed. Limit: 500 ms. Run `pr2-fix2-P1`, evidence in `.verify/pr2-fix2-P1`.

```text
$ node $S/perf-long-ad.mjs --run pr2-fix2-P1 --n 20 --limit-ms 500
# 1  219.0 ms  400  {"ok":false,"reason":"too_long"}
# 2  14.3 ms  400  {"ok":false,"reason":"too_long"}
# 3  14.8 ms  400  {"ok":false,"reason":"too_long"}
# 4  13.3 ms  400  {"ok":false,"reason":"too_long"}
# 5  16.4 ms  400  {"ok":false,"reason":"too_long"}
# 6  14.4 ms  400  {"ok":false,"reason":"too_long"}
# 7  16.5 ms  400  {"ok":false,"reason":"too_long"}
# 8  15.0 ms  400  {"ok":false,"reason":"too_long"}
# 9  13.8 ms  400  {"ok":false,"reason":"too_long"}
#10  17.4 ms  400  {"ok":false,"reason":"too_long"}
#11  13.9 ms  400  {"ok":false,"reason":"too_long"}
#12  14.4 ms  400  {"ok":false,"reason":"too_long"}
#13  17.4 ms  400  {"ok":false,"reason":"too_long"}
#14  14.6 ms  400  {"ok":false,"reason":"too_long"}
#15  15.9 ms  400  {"ok":false,"reason":"too_long"}
#16  15.4 ms  400  {"ok":false,"reason":"too_long"}
#17  14.5 ms  400  {"ok":false,"reason":"too_long"}
#18  15.2 ms  400  {"ok":false,"reason":"too_long"}
#19  15.1 ms  400  {"ok":false,"reason":"too_long"}
#20  15.5 ms  400  {"ok":false,"reason":"too_long"}
n=20 min=13.3 median=15 p95=17.4 max=219 ms (limit 500 ms)
PASS  ad is 10,001 characters  10001
PASS  every response is the too_long refusal  400 {"ok":false,"reason":"too_long"}
PASS  p95 at or under 500 ms  p95 17.4 ms over 20 requests
perf-long-ad on http://127.0.0.1:60824 (start, run pr2-fix2-P1): PASS
perf exit=0
```

p95 is nearest-rank, the 19th of 20. Request 1 includes the route's cold start (219 ms). The max is also under the limit. This is loopback timing with no warm-up.

### `npm run verify` (measured, round 2)

```text
PS <repo>> npm run verify
exit 0
check-repo: 29 files clean
```

It took 46.2 s, run on the same files that were then committed as `a430556`. I did not keep the full test and route output. The round 1 run (51.5 s) showed 95 tests passing and the `/`, `/_not-found` and `/api/check` routes. PR1's limit is 60 s. The margin is under 15 s, and PR3 adds code and tests, so this limit may break there.

## Notes

- The page reads its message from the alert inside the form. Next.js renders its own empty `role="alert"`, so a global selector reads the wrong one. This is written into `features/limits.md`.
- `try1`, `try2`, and `try3-dev` in `.verify/` are development runs of the skill. `try1` failed on that duplicate alert before the driver was fixed. `pr2-fix1-*` are round 1 checks. `pr2-fix2-*` are round 2: before and after the windows fix, the Git Bash tries, `pr2-fix2-L1` and `pr2-fix2-P1`.
- The commit trailers on the earlier commits were rewritten to the Sonnet 5.5 line before the previous report. The branch is local only, so no shared history changed.

## Logged, not fixed

- The rate limiter lives in one process's memory (`src/app/api/check/route.ts` creates it at module load, `src/domain/rate-limit.ts` holds it). It resets on restart and is not shared across instances.
- The `hits` map in `src/domain/rate-limit.ts` never drops a visitor. Old timestamps are filtered out, but an empty list stays in the map, so memory grows with the number of distinct visitors until restart.
- A client can set its own `x-forwarded-for` on a local server to get a new bucket. The header is read in `src/app/api/check/route.ts`.
- Dev-server module reload keeping the limiter is inferred from a 429 after a reload (`src/app/api/check/route.ts`). The dev log did not show the module run again.
- Skill defect, open. In round 1 the reviewer saw a dev server launched from Git Bash exit seconds after ready, 2 of 2 (`.claude/skills/verify-job-check/scripts/launch.mjs`). In round 2 it stayed alive in 4 of 4 Git Bash runs (3 with the new code, 1 with the old). The cause is unknown and I cannot reproduce it. Guess: it depends on how the calling shell ends its process group. The 5 s post-ready guard stays and prints a PowerShell hint in dev mode only. A server that dies after launch returns is still only caught by `doctor.mjs`.
- `serve.mjs` is a Windows-only relay (`.claude/skills/verify-job-check/scripts/serve.mjs`). If Next stops tolerating piped stdio, `launch.mjs` would hang at ready on Windows. Cleanup showed `pidAlive: false` and no listener in every round 2 run.

## Not done

- Nothing is pushed and no PR is opened. The plan says PR2 waits for operator review.
