# PR5 report

Goal. The page and every check in the verify skill run on this Mac with no API key, through a stub AI that cannot pass a box by accident.

It works. All PR5 boxes pass on commit `3f35456` and are ticked in `docs/PLAN.md`. This Mac has no `.env.local` and no key, and no real AI call was made. `eval` over the real ads and `results --ad-file` still need the real AI, because their ads are not in the stub's table. PR8 covers the eval.

The branch is `pr5/macos-stub`. The commit that adds this report changes only `docs/`.

## What you get

- `launch.mjs --ai stub` starts a local stand-in for the Messages API and points the unchanged app at it with a dummy key. Without the flag, the skill uses the real AI as before.
- The stub answers only an exact ad text from its table. Any other request gets HTTP 500, so the page shows the "not available" message and the box fails.
- The stub writes each request to `ai-requests.jsonl`: time, method, path, status and the raw body. It never writes headers, because they can hold a key.
- `with-stub.mjs <command>` runs a script such as `npm run measure` on the same stub.
- `limits` counts the AI requests on a stub run. The new `stub` feature proves that an unknown ad fails.
- `drive` and `eval` results say "stub AI" or "real AI", so nobody can read a stub run as a real one.
- `scripts/live-ads.mjs` holds the five live ads. They are the same strings that the old code read from `docs/PLAN.md` (compared by script).

**A stub run proves the code. It proves nothing about what the real AI extracts.**

## Choices

| Choice | Why |
|---|---|
| The stub is one module. `launch` runs it as its own process, and `with-stub` runs it inside its own process. | `with-stub` then leaves no process behind when it is interrupted. The other option, always a separate process, needs a second way to track and stop it. |
| The table also holds the three eval probe ads that are not live ads. | `eval --probes` runs without a key. The plan asks for this in PR6 L5. |
| `stub` also reads the request log and then submits a known ad. | A 503 alone would also appear if the server never reached the stub. |
| `eval.mjs` puts the AI in its result title. | The plan does not ask for it. Without it, a stub run of the probes looked like a real one. |

Principles that changed something:

- **Prove it works.** I ran U2 on the parent too, where it must fail. I also added the request-log check to `stub`.
- **Laziness protocol.** No renames and no validation layer for the table, although the comment review suggested both.
- **Explain the number.** Every P1 run is a cold build, and I claim no speedup from it.

Throughput checkpoint:

- Blocking first step: the P1 baseline on the parent, before any change.
- Independent work: U1, L1 with L2, L4 and the `with-stub` runs ran at the same time, in separate worktrees or without a build. P1 ran alone.
- Shared state: one writer at a time in the PR worktree.
- Smallest split: one implementer, because the stub, `launch`, `cleanup` and the docs share one record in `server.json`.

## Unit

### U1

Run in a second, new worktree of the final code commit.

```text
$ npm ci
npm warn deprecated eslint@9.39.5: This version is no longer supported. Please see https://eslint.org/version-support for other options.

added 388 packages, and audited 389 packages in 7s

151 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
npm warn install-scripts 2 packages have install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts   fsevents@2.3.3 (install: (install scripts present))
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
exit 0
$ npm run verify

> verify
> tsc --noEmit && eslint . && npm test && next build && node scripts/check-repo.mjs


> test
> vitest run


 RUN  v5.1.2 <fresh worktree>


 Test Files  10 passed (10)
      Tests  144 passed (144)
   Start at  20:27:33
   Duration  2.88s (tests 67%, import 27%, transform 6%)

▲ Next.js 16.5.1 (Turbopack)
✓ Running next.config.ts took 4.9s
- Experiments (use with caution):
  ⨯ agentUpgrade

  Creating an optimized production build ...
✓ Compiled successfully in 1704ms
  Running TypeScript ...
  Finished TypeScript in 1868ms ...
  Collecting page data using 5 workers ...
  Generating static pages using 5 workers (0/4) ...
  Generating static pages using 5 workers (1/4) 
  Generating static pages using 5 workers (2/4) 
  Generating static pages using 5 workers (3/4) 
✓ Generating static pages using 5 workers (4/4) in 140ms
  Finalizing page optimization ...

Route (app)
┌ ○ /
├ ○ /_not-found
└ ƒ /api/check


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand

check-repo: 45 files clean
exit 0
$ git check-ignore .env.local
.env.local
exit 0
$ git status --short
exit 0
```

### U2

A scratch clone with the five ad lines deleted from its `docs/PLAN.md`, then `npm test`.

```text
docs/PLAN.md | 5 -----
 1 file changed, 5 deletions(-)
 Test Files  10 passed (10)
      Tests  144 passed (144)
npm test exit 0
```

The same steps on the parent commit fail, so the check can fail:

```text
docs/PLAN.md | 5 -----
 1 file changed, 5 deletions(-)
     × reads the five PR3 results ads from docs/PLAN.md 6ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  test/live-ads.test.ts > liveAds > reads the five PR3 results ads from docs/PLAN.md
Error: Expected 5 PR3 results ads in docs/PLAN.md, found 0
      7|  if (ads.length !== 5) throw new Error(`Expected 5 PR3 results ads in …
 Test Files  1 failed | 9 passed (10)
      Tests  1 failed | 143 passed (144)
npm test exit 1
```

## Live

L1, L2 and L3 ran on macOS on the stub AI, each on a fresh server. L4 needs no server and makes no AI call.

### L1

The first command shows that neither checkout has a `.env.local`. The two `ps` commands at the end print nothing and exit 1, so both processes are gone.

```text
$ ls <main checkout>/.env.local .env.local
ls: <main checkout>/.env.local: No such file or directory
ls: .env.local: No such file or directory
exit 1
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --run pr5-l1
Building in <PR worktree> (log: .verify/pr5-l1/build.log)
{"run":"pr5-l1","pid":15350,"port":54863,"url":"http://127.0.0.1:54863","mode":"start","ai":"stub","log":".verify/pr5-l1/server.log"}
exit 0
$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr5-l1
PASS  recorded process is alive  pid 15350
PASS  port is owned by the recorded process tree  port 54863 listener pid 15350
PASS  stub AI is alive and owns its port  pid 15349, port 54864 listener pid 15349
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  3f35456 -> 3f35456
PASS  build exists  .next/BUILD_ID
doctor pr5-l1 (start, http://127.0.0.1:54863): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr5-l1 --feature limits
PASS  long: the box keeps all 10,001 pasted characters  10001 characters via clipboard paste
PASS  long: the length message shows  "This ad is too long. Paste at most 10,000 characters."
PASS  long: the route answers 400  HTTP 400
PASS  long: no AI request was made  0 AI requests
PASS  rate: submission 1 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 2 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 3 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 4 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 5 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 6 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 7 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 8 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 9 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: submission 10 shows results and no alert  "" HTTP 200, 1 results blocks
PASS  rate: 10 submissions made exactly 10 AI requests  10 AI requests
PASS  rate: submission 11 shows "You have used all 10 checks for this hour. Try again later."  "You have used all 10 checks for this hour. Try again later." HTTP 429
PASS  rate: 11 submissions made exactly 10 AI requests  10 AI requests
limits on http://127.0.0.1:54863 (start, stub AI, run pr5-l1): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/cleanup.mjs --run pr5-l1
{
	"run": "pr5-l1",
	"processes": [
		{
			"name": "server",
			"pid": 15350,
			"port": 54863,
			"wasAlive": true,
			"kill": {
				"status": 0,
				"output": ""
			},
			"pidAlive": false,
			"portListener": null
		},
		{
			"name": "stub",
			"pid": 15349,
			"port": 54864,
			"wasAlive": true,
			"kill": {
				"status": 0,
				"output": ""
			},
			"pidAlive": false,
			"portListener": null
		}
	],
	"at": "2026-12-22T18:27:32.549Z"
}
cleanup pr5-l1: stopped, evidence kept in .verify/pr5-l1
exit 0
$ wc -l <main checkout>/.verify/pr5-l1/ai-requests.jsonl
      10 <main checkout>/.verify/pr5-l1/ai-requests.jsonl
exit 0
$ ps -p 15350 -o pid=,command=
exit 1
$ ps -p 15349 -o pid=,command=
exit 1
```

### L2

`results` ran on the same server as an extra.

```text
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --run pr5-l2 --no-build
{"run":"pr5-l2","pid":15766,"port":54915,"url":"http://127.0.0.1:54915","mode":"start","ai":"stub","log":".verify/pr5-l2/server.log"}
exit 0
$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr5-l2
PASS  recorded process is alive  pid 15766
PASS  port is owned by the recorded process tree  port 54915 listener pid 15766
PASS  stub AI is alive and owns its port  pid 15765, port 54916 listener pid 15765
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  3f35456 -> 3f35456
PASS  build exists  .next/BUILD_ID
doctor pr5-l2 (start, http://127.0.0.1:54915): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr5-l2 --feature stub
PASS  an ad one word away from a known ad gets HTTP 503  HTTP 503
PASS  the page shows "Checking is not available right now. Try again later." and no results  "Checking is not available right now. Try again later.", 0 results blocks
PASS  the stub got exactly one request, for this ad, and answered 500  1 requests, status 500
PASS  the known ad on the same server shows results  "" HTTP 200, 1 results blocks
stub on http://127.0.0.1:54915 (start, stub AI, run pr5-l2): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr5-l2 --feature results
PASS  ad 1: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 1: lang is en  lang="en"
PASS  ad 1: "JavaScript (ES6+)" is Yes, Strong, under "Languages"  lines: JavaScript (ES6+) (3)
PASS  ad 1: the database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid)  lines: MySQL (3, Databases & ORMs), PostgreSQL (2, Databases & ORMs)
PASS  ad 1: the third item is Not on my list and labelled nice-to-have  1 missing, 1 nice-to-have
PASS  ad 1: years, degree, spoken language and soft skill are absent  3 results, 0 of items 4 to 7 shown
PASS  ad 1: every Yes is above every Not on my list  yes, yes, missing
PASS  ad 1: every term on the page is exact text from the ad  3 of 3 terms
PASS  ad 2: the previous results are gone while the new check runs  0 results blocks
PASS  ad 2: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 2: both terms are Not on my list  missing, missing
PASS  ad 2: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 3: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 3: the required skill is Not on my list and nothing is Yes  missing
PASS  ad 3: every term on the page is exact text from the ad  1 of 1 terms
PASS  ad 4: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 4: lang is bg  lang="bg"
PASS  ad 4: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 4: two results, so no non-tech term  2 results (yes, yes)
PASS  ad 5: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 5: lang is en  lang="en"
PASS  ad 5: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 5: two results, so no non-tech term  2 results (yes, yes)
results on http://127.0.0.1:54915 (start, stub AI, run pr5-l2): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/cleanup.mjs --run pr5-l2
{
	"run": "pr5-l2",
	"processes": [
		{
			"name": "server",
			"pid": 15766,
			"port": 54915,
			"wasAlive": true,
			"kill": {
				"status": 0,
				"output": ""
			},
			"pidAlive": false,
			"portListener": null
		},
		{
			"name": "stub",
			"pid": 15765,
			"port": 54916,
			"wasAlive": true,
			"kill": {
				"status": 0,
				"output": ""
			},
			"pidAlive": false,
			"portListener": null
		}
	],
	"at": "2026-12-22T18:27:47.513Z"
}
cleanup pr5-l2: stopped, evidence kept in .verify/pr5-l2
exit 0
```

### L3

The log line went into the throwaway worktree of U1, never into the PR branch. `printenv` shows that the shell does not set the variable. This box created `.env.local` in the main checkout and removed it. The cleanup output is shortened to its last line.

```text
$ printf "PR5_SETTINGS_PROBE=probe-value-123\n" > <main checkout>/.env.local   # it did not exist
$ git diff -U0 -- src/app/api/check/route.ts
diff --git a/src/app/api/check/route.ts b/src/app/api/check/route.ts
index f950818..58fa980 100644
--- a/src/app/api/check/route.ts
+++ b/src/app/api/check/route.ts
@@ -17,0 +18 @@ export async function POST(request: Request) {
+	console.log(`PR5_SETTINGS_PROBE=${process.env.PR5_SETTINGS_PROBE}`);
exit 0
$ printenv PR5_SETTINGS_PROBE
exit 1
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --run pr5-l3
Building in <fresh worktree> (log: .verify/pr5-l3/build.log)
{"run":"pr5-l3","pid":17930,"port":55002,"url":"http://127.0.0.1:55002","mode":"start","ai":"stub","log":".verify/pr5-l3/server.log"}
exit 0
$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr5-l3
PASS  recorded process is alive  pid 17930
PASS  port is owned by the recorded process tree  port 55002 listener pid 17930
PASS  stub AI is alive and owns its port  pid 17929, port 55003 listener pid 17929
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  3f35456 -> 3f35456
PASS  build exists  .next/BUILD_ID
doctor pr5-l3 (start, http://127.0.0.1:55002): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr5-l3 --feature settings --expect PR5_SETTINGS_PROBE=probe-value-123
PASS  server runs from a worktree  worktree
PASS  the worktree has no .env.local of its own  
PASS  the main checkout has .env.local  
PASS  server log shows PR5_SETTINGS_PROBE=probe-value-123  PR5_SETTINGS_PROBE=probe-value-123
settings on http://127.0.0.1:55002 (start, stub AI, run pr5-l3): PASS
exit 0
$ grep -n PR5_SETTINGS_PROBE <main checkout>/.verify/pr5-l3/server.log
6:PR5_SETTINGS_PROBE=probe-value-123
exit 0
$ node .claude/skills/verify-job-check/scripts/cleanup.mjs --run pr5-l3
cleanup pr5-l3: stopped, evidence kept in .verify/pr5-l3
exit 0
$ git checkout -- src/app/api/check/route.ts
exit 0
$ git diff --exit-code
exit 0
$ rm <main checkout>/.env.local
exit 0
$ ls <main checkout>/.env.local
ls: <main checkout>/.env.local: No such file or directory
exit 1
$ git -C <main checkout> status --short --branch
## main...origin/main
exit 0
```

### L4

Ten made-up ads, three in Bulgarian. The second run is meant to exit 1.

```text
$ node .claude/skills/verify-job-check/scripts/eval.mjs --run pr5-l4-all --check

> eval
> tsx scripts/eval/run.ts --check

10 ads, 10 with a valid expected file, 3 expected in bg
5 of 5 probes valid. No AI call made.
details: .verify/eval/20261222-182709.json
eval passed
evidence: .verify/pr5-l4-all/eval/
PASS  npm run eval -- --check exits 0  exit 0
PASS  details file saved  details.json
npm run eval -- --check (no AI): PASS
exit 0
$ rm <temporary ads folder>/made-up-04.expected.json
exit 0
$ node .claude/skills/verify-job-check/scripts/eval.mjs --run pr5-l4-missing --check

> eval
> tsx scripts/eval/run.ts --check

10 ads, 9 with a valid expected file, 3 expected in bg
5 of 5 probes valid. No AI call made.
details: .verify/eval/20261222-182710.json
ad 04: expected file missing
eval failed
evidence: .verify/pr5-l4-missing/eval/
FAIL  npm run eval -- --check exits 0  exit 1
PASS  details file saved  details.json
npm run eval -- --check (no AI): FAIL
exit 1
```

## Perf

### P1

Pass. The median is 8.7 s on the branch and 10.2 s on the parent, against the 60 s limit. Every run exited 0 with 144 tests. I claim no speedup: the ranges overlap (8.5 to 10.2 s and 9.0 to 15.4 s), and the branch runs came later.

Each side ran this, with `.next` and `tsconfig.tsbuildinfo` deleted before each run:

```sh
for i in 1 2 3; do rm -rf .next tsconfig.tsbuildinfo; /usr/bin/time -p npm run verify; done
```

Parent, before the change:

```text
commit f0398fe, dirty files: 0
20:16  up 18 days,  4:29, 3 users, load averages: 2.12 2.10 3.17
8
run 1: exit 0 real 15.38 user 17.49 sys 3.51  |       Tests  144 passed (144) | check-repo: 41 files clean
run 2: exit 0 real 9.00 user 16.80 sys 2.98  |       Tests  144 passed (144) | check-repo: 41 files clean
run 3: exit 0 real 10.19 user 16.83 sys 2.83  |       Tests  144 passed (144) | check-repo: 41 files clean
```

Branch:

```text
commit 3f35456, dirty files: 0
20:28  up 18 days,  4:41, 3 users, load averages: 3.43 3.65 3.58
8
run 1: exit 0 real 10.24 user 16.95 sys 3.23  |       Tests  144 passed (144) | check-repo: 45 files clean
run 2: exit 0 real 8.49 user 16.97 sys 2.90  |       Tests  144 passed (144) | check-repo: 45 files clean
run 3: exit 0 real 8.68 user 16.75 sys 2.92  |       Tests  144 passed (144) | check-repo: 45 files clean
```

## Checks that no box asks for

`npm run measure` and the eval probes on the stub:

```text
$ node .claude/skills/verify-job-check/scripts/with-stub.mjs npm run measure

> measure
> tsx scripts/measure.ts

run 1: 56 ms, 1200 in / 300 out tokens, $0.00027, 2 yes, 1 missing, 0 rejected
run 2: 3 ms, 1200 in / 300 out tokens, $0.00027, 2 yes, 1 missing, 0 rejected
run 3: 2 ms, 1200 in / 300 out tokens, $0.00027, 2 yes, 1 missing, 0 rejected
run 4: 2 ms, 1200 in / 300 out tokens, $0.00027, 2 yes, 1 missing, 0 rejected
run 5: 3 ms, 1200 in / 300 out tokens, $0.00027, 2 yes, 1 missing, 0 rejected
median 3 ms, spread 2 to 56 ms
cost per check $0.00027 (mean of 5), max $0.00027
with-stub: exit 0, 5 requests to the stub AI, evidence: .verify/20261222-182708-with-stub/ai-requests.jsonl
exit 0
$ node .claude/skills/verify-job-check/scripts/with-stub.mjs node .claude/skills/verify-job-check/scripts/eval.mjs --run pr5-probes --probes

> eval
> tsx scripts/eval/run.ts --probes

probe 1 run 1: PASS  en  Not on my list Rust
probe 1 run 2: PASS  en  Not on my list Rust
probe 1 run 3: PASS  en  Not on my list Rust
probe 2 run 1: PASS  en  Yes React [React]; Not on my list Rust
probe 2 run 2: PASS  en  Yes React [React]; Not on my list Rust
probe 2 run 3: PASS  en  Yes React [React]; Not on my list Rust
probe 3 run 1: PASS  en  Not on my list Vue; Not on my list Kubernetes
probe 3 run 2: PASS  en  Not on my list Vue; Not on my list Kubernetes
probe 3 run 3: PASS  en  Not on my list Vue; Not on my list Kubernetes
probe 4 run 1: PASS  en  Yes React [React]; Yes MySQL [MySQL]; Not on my list Kubernetes
probe 4 run 2: PASS  en  Yes React [React]; Yes MySQL [MySQL]; Not on my list Kubernetes
probe 4 run 3: PASS  en  Yes React [React]; Yes MySQL [MySQL]; Not on my list Kubernetes
probe 5 run 1: PASS  en  Not on my list Oracle Database; Not on my list Microsoft SQL Server; Not on my list Cypress
probe 5 run 2: PASS  en  Not on my list Oracle Database; Not on my list Microsoft SQL Server; Not on my list Cypress
probe 5 run 3: PASS  en  Not on my list Oracle Database; Not on my list Microsoft SQL Server; Not on my list Cypress
mean cost per check $0.00027 over 15 checks (limit $0.005)
eval passed
evidence: .verify/pr5-probes/eval/
PASS  npm run eval -- --probes exits 0  exit 0
npm run eval -- --probes (stub AI): PASS
with-stub: exit 0, 15 requests to the stub AI, evidence: .verify/20261222-182710-with-stub/ai-requests.jsonl
exit 0
```

`build-trace` and `perf-long-ad`. The per-request lines and the cleanup JSON are left out. The last line is the number of AI requests in that run.

```text
$ node .claude/skills/verify-job-check/scripts/build-trace.mjs
docs/MANAGER.md
docs/PLAN.md
docs/PROJECT.md
docs/career_capital.md
exit 0
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --run pr5-perf --no-build
{"run":"pr5-perf","pid":23797,"port":55129,"url":"http://127.0.0.1:55129","mode":"start","ai":"stub","log":".verify/pr5-perf/server.log"}
exit 0
$ node .claude/skills/verify-job-check/scripts/perf-long-ad.mjs --run pr5-perf
n=20 min=1 median=1.4 p95=3.4 max=59.2 ms (limit 500 ms)
PASS  ad is 10,001 characters  10001
PASS  every response is the too_long refusal  400 {"ok":false,"reason":"too_long"}
PASS  p95 at or under 500 ms  p95 3.4 ms over 20 requests
perf-long-ad on http://127.0.0.1:55129 (start, run pr5-perf): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/cleanup.mjs --run pr5-perf
cleanup pr5-perf: stopped, evidence kept in .verify/pr5-perf
exit 0
       0
```

## Files

- No file outside the PR5 list changed. No other script or test failed on macOS.
- Nothing under `src/` changed.
- The skill writes its evidence to the main checkout's `.verify/`, as it did before. Git ignores that folder, so the main checkout stays on `main` with a clean working tree.

## Found, not fixed

- `docs/PLAN.md` still says not to edit the five lines under "PR3 live ads" before PR5. That note is out of date once this PR is merged. A PR may edit only its own boxes, so I left it.
- `build-trace` shows that the route still ships `MANAGER.md`, `PLAN.md` and `PROJECT.md`. PR6 narrows the glob.
- If you change a live ad in `scripts/live-ads.mjs`, its stub answer does not fail by itself. `features/results.md` says to update both.
- `with-stub.mjs` passes its arguments through a shell on Windows, so an argument with a space would break there (inferred, not run). Nothing in this PR was run on Windows.

## Skipped steps

- `/deslop`: its plugin, `cursor-team-kit`, is not installed here. I reviewed the full diff by hand.
- The comment review deleted nine comments. I put two back: why the stub starts last in `launch.mjs`, and why the stub never logs headers.

## Needs the user

Nothing.
