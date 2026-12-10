# PR3 report, fix round 1

Goal. A pasted job ad gets checked results on the local page.

It does, also on a real employer ad. The last open box passes at commit `49ef7da`, and `npm run verify` exits 0 there. All PR3 boxes are now ticked.

This round changed the verify skill, `docs/PLAN.md`, and this report. The app code is the same as at `e537a7d`, so the evidence from the first report below still applies to it. The branch is `pr3/checked-results`.

## What you get

- Paste an ad and choose **Check**. Each technical skill shows as "Yes", with every proving line, its category and level, or as "Not on my list". "Yes" results come first.
- Each check is one `claude-haiku-5-5` request. It took a median of 2.5 s and cost $0.0005 (measured, `npm run measure`).
- If the AI call fails, the page says "Checking is not available right now. Try again later." The route answers 503.
- An ad with no technical skills says so.
- `npm run measure` prints time and cost per check.
- The verify skill has two new features, `results` and `build-trace`. Its `limits` feature now expects results and makes 10 real AI calls.

## The real ad

The `results` feature could not take an ad from a file, so I extended it first. `--ad-file` submits one ad, and `--source` names the skill list that the "Yes" lines must be in.

```text
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --run pr3-real-ad
exit 0
$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr3-real-ad
doctor pr3-real-ad (start, http://127.0.0.1:64123): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-real-ad --feature results --ad-file <ad file> --source docs/career_capital.md
PASS  ad file: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad file: at least one result  9 Yes, 3 Not on my list, 12 of 12 terms are exact text of the ad
PASS  ad file: every Yes has a line, and every line is in the skill list by name, level and category  0 Yes without a line, 12 of 12 lines on the list: React, Next.js, TypeScript (strict), REST APIs, MySQL, PostgreSQL, Docker, Vercel, AWS (EC2, S3, Lambda), Unit / integration tests, End-to-end tests, GitHub Actions CI/CD
PASS  ad file: every Yes line shows its skill name  12 of 12 lines
results on http://127.0.0.1:64123 (start, run pr3-real-ad): PASS
exit 0
$ node .claude/skills/verify-job-check/scripts/cleanup.mjs --run pr3-real-ad
exit 0
```

The counts are 9 "Yes" and 3 "Not on my list". The evidence is in `.verify/pr3-real-ad/results-20261210-092648/`. It is ignored by Git.

I compared the ad with the page by hand. This is my judgment, not a script's.

- Missed "Yes": none that I found.
- Extra "Yes": one is debatable. A broad requirement is "Yes" on the strength of `Vercel` and `AWS (EC2, S3, Lambda)`. A strict reader could call these too narrow for it.
- Left out: two broad concepts from the ad's requirements appear in neither group. Neither one is on the skill list, so no "Yes" was lost. A reader still gets no "Not on my list" for them.

I left the prompt alone. All three points are for PR4. I ticked the box because the page shows checked results for the ad's named technologies. If you count the two concepts as technical skills that must show, reopen it.

I also ticked the API key box, because you confirmed the $10 monthly limit on 2026-12-10.

## Files outside the PR3 list

These files changed on the branch and are not under PR3 "Files" in `docs/PLAN.md`. The list comes from `git diff --stat origin/main...HEAD`.

| File | Why it changed |
|---|---|
| `.claude/skills/verify-job-check/SKILL.md` | Describes the results block, the new features, and the real AI calls. |
| `.claude/skills/verify-job-check/features/README.md` | Lists the two new features and the rule for real ads. |
| `.claude/skills/verify-job-check/features/limits.md` | An accepted ad now shows results, not "not connected". |
| `.claude/skills/verify-job-check/features/limits.mjs` | Expects results and waits longer for the AI call. |
| `.claude/skills/verify-job-check/features/results.mjs` | Drives the `results` boxes, and in this round an ad from a file. |
| `.claude/skills/verify-job-check/features/settings.md` | Notes that its drive now makes one real AI call. |
| `.claude/skills/verify-job-check/scripts/build-trace.mjs` | Checks the `build-trace` box. |
| `docs/PLAN.md` | Ticks. |
| `docs/reports/PR3.md` | This report. |
| `package-lock.json` | Locks `@anthropic-ai/sdk`, `zod`, and `tsx`. |
| `scripts/live-ads.mjs` | Reads the five live ads from `docs/PLAN.md` so that no copy is committed. |
| `src/ai/.gitkeep` | Removed, because the folder now has a file. |
| `src/source/.gitkeep` | Removed, for the same reason. |
| `src/app/api/check/route.ts` | Uses the real matcher and answers 503 when it is unavailable. |
| `src/domain/limits.ts` | New text for the "unavailable" message. |
| `src/domain/types.ts` | Comment on `SkillSource.text`. |
| `src/ui/check-form.tsx` | Shows the results below the form and clears old ones on submit. |
| `test/check-ad.test.ts` | Tests `checkAd`. |
| `test/handle-request.test.ts` | An accepted ad now reaches the matcher. |
| `test/live-ads.test.ts` | Tests that the five live ads are still found. |
| `test/load-source.test.ts` | Tests the loader. |
| `test/matcher.test.ts` | Tests the AI request, including the tone check. |
| `test/verify.test.ts` | Tests `verify()`. |

`src/server/handle-request.ts` is on the PR3 list but did not change.

## Your six additions

### 1. "Yes" above the rest

The `results` drive checks the order in the page on the first PR3 live ad. `test/verify.test.ts` covers both orders. One test gives `verify()` a missing claim before a "Yes" claim. The other gives it quoted lines with the weakest first.

### 2. `SkillSource.text` is normalized

The loader turns CRLF into LF and changes nothing else. A Windows checkout and a Linux build therefore send the same request. A comment on the type in `src/domain/types.ts` says so.

### 3. The tone test

The test captures the real HTTP request body through the SDK's `fetch` option. It cuts out the source text and the ad. The rest must not match this, ignoring case:

```text
\b(tone|humou?r\w*|funny|fun|joke\w*|witty|wit|playful\w*|friendly|friendliness|sarcas\w*|cheerful|casual|light-?hearted|emoji\w*|persona|voice)\b
```

A second test plants a tone sentence in the request and requires a match, so the check can fail. The limit of the check is that it knows only these words. A tone instruction worded without them would pass.

### 4. `npm run verify` is inside the 60 s limit

I timed each run with a stopwatch around the whole command. A script waited until CPU was under 30 % before each run.

| When | Run 1 | Run 2 | Run 3 | Median | CPU before |
|---|---|---|---|---|---|
| Before the change (`d9ad73a`) | 54.1 s | 17.3 s | 13.5 s | 17.3 s | 19 to 22 % |
| After the change (`e537a7d`) | 23.3 s | 18.4 s | 16.3 s | 18.4 s | 12 to 19 % |

All six runs exited 0. I propose no new limit.

The first run before the change was slow mostly in Vitest, 21.8 s against 6.5 s in the next run. I infer cold file caches. The machine was busy when I started: CPU was at 46 to 86 %, with dev servers and a headless browser from another project. I did not stop them. I infer that the earlier 71.9 s figure came from load like that. A cold run on a busy machine could still break 60 s (guess).

### 5. No ad text in the public history

The new code, tests, and commit messages hold no ad text. The verify skill and `npm run measure` read the five ads from `docs/PLAN.md` at run time. If you reword a PR3 live box, check `features/results.mjs`.

### 6. Commands and output

They are under each box below. `<repo>` replaces the local folder path.

## Live boxes

The `results` boxes share one server and one drive. "Ad 1" to "ad 5" are the five `results` boxes in the order of `docs/PLAN.md`.

```text
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --run pr3-live
Building in <repo> (log: .verify/pr3-live/build.log)
{"run":"pr3-live","pid":34324,"port":63728,"url":"http://127.0.0.1:63728","mode":"start","log":".verify/pr3-live/server.log"}
exit 0
$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr3-live
PASS  recorded process is alive  pid 34324
PASS  port is owned by the recorded process tree  port 63728 listener pid 28008
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  e537a7d -> e537a7d
PASS  build exists  .next/BUILD_ID
doctor pr3-live (start, http://127.0.0.1:63728): PASS
exit 0
```

### `results`, ad 1

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-live --feature results
...
PASS  ad 1: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 1: lang is en  lang="en"
PASS  ad 1: "JavaScript (ES6+)" is Yes, Strong, under "Languages"  lines: JavaScript (ES6+) (3)
PASS  ad 1: the database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid)  lines: MySQL (3, Databases & ORMs), PostgreSQL (2, Databases & ORMs)
PASS  ad 1: the third item is Not on my list and labelled nice-to-have  1 missing, 1 nice-to-have
PASS  ad 1: years, degree, spoken language and soft skill are absent  3 results, 0 of items 4 to 7 shown
PASS  ad 1: every Yes is above every Not on my list  yes, yes, missing
PASS  ad 1: every term on the page is exact text from the ad  3 of 3 terms
...
results on http://127.0.0.1:63728 (start, run pr3-live): PASS
exit 0
```

### `results`, ad 2

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-live --feature results
...
PASS  ad 2: the previous results are gone while the new check runs  0 results blocks
PASS  ad 2: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 2: both terms are Not on my list  missing, missing
PASS  ad 2: every term on the page is exact text from the ad  2 of 2 terms
...
results on http://127.0.0.1:63728 (start, run pr3-live): PASS
exit 0
```

### `results`, ad 3

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-live --feature results
...
PASS  ad 3: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 3: the required skill is Not on my list and nothing is Yes  missing
PASS  ad 3: every term on the page is exact text from the ad  1 of 1 terms
...
results on http://127.0.0.1:63728 (start, run pr3-live): PASS
exit 0
```

### `results`, ad 4 (Bulgarian)

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-live --feature results
...
PASS  ad 4: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 4: lang is bg  lang="bg"
PASS  ad 4: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 4: two results, so no non-tech term  2 results (yes, yes)
...
results on http://127.0.0.1:63728 (start, run pr3-live): PASS
exit 0
```

### `results`, ad 5 (German)

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-live --feature results
...
PASS  ad 5: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 5: lang is en  lang="en"
PASS  ad 5: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 5: two results, so no non-tech term  2 results (yes, yes)
...
results on http://127.0.0.1:63728 (start, run pr3-live): PASS
exit 0
```

A second drive on the same server also passed.

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-live --feature results   (second run, same server)
results on http://127.0.0.1:63728 (start, run pr3-live): PASS
exit 0
```

### `build-trace`

```text
$ npm run build
- Environments: .env.local
✓ Compiled successfully in 246ms
Route (app)
└ ƒ /api/check
exit 0
$ node .claude/skills/verify-job-check/scripts/build-trace.mjs
docs/MANAGER.md
docs/PLAN.md
docs/PROJECT.md
docs/career_capital.md
exit 0
```

The glob also ships the other `docs/*.md` files. They are already public in the repo.

## Perf box

Limits: median 15 s and $0.005 per check. Five calls in a row on the first live ad, from this machine. The time is the whole of `checkAd`, almost all of it the AI request (inferred). Output tokens ran from 430 to 541.

```text
$ npm run measure

> measure
> tsx scripts/measure.ts

run 1: 3244 ms, 2424 in / 541 out tokens, $0.00051, 2 yes, 1 missing, 0 rejected
run 2: 2403 ms, 2424 in / 466 out tokens, $0.00048, 2 yes, 1 missing, 0 rejected
run 3: 2690 ms, 2424 in / 524 out tokens, $0.00050, 2 yes, 1 missing, 0 rejected
run 4: 2187 ms, 2424 in / 430 out tokens, $0.00046, 2 yes, 1 missing, 0 rejected
run 5: 2457 ms, 2424 in / 529 out tokens, $0.00051, 2 yes, 1 missing, 0 rejected
median 2457 ms, spread 2187 to 3244 ms
cost per check $0.00049 (mean of 5), max $0.00051
exit 0
```

## Other evidence

### Unit boxes

```text
$ npx vitest run test/verify.test.ts test/load-source.test.ts test/matcher.test.ts test/check-ad.test.ts --reporter verbose
 ✓ test/load-source.test.ts > parseSource > gives the same skills and text for CRLF and LF 3ms
 ✓ test/load-source.test.ts > parseSource > fails loudly with the line number for a level outside 1 to 3 1ms
 ✓ test/load-source.test.ts > parseSource > fails loudly with the line number for a level that is not a number 0ms
 ✓ test/load-source.test.ts > parseSource > fails loudly with the line number for extra fields 0ms
 ✓ test/load-source.test.ts > parseSource > fails loudly with the line number for a skill before any heading 0ms
 ✓ test/load-source.test.ts > parseSource > fails loudly with the line number for a repeated skill 0ms
 ✓ test/load-source.test.ts > parseSource > fails loudly with the line number for a level after a space instead of a tab 0ms
 ✓ test/load-source.test.ts > parseSource > fails loudly with the line number for a level with no name 0ms
 ✓ test/load-source.test.ts > parseSource > fails when there are no skills 0ms
 ✓ test/load-source.test.ts > loadSource > reads the whole career_capital.md, normalized to LF 1ms
 ✓ test/verify.test.ts > verify > puts every yes before every missing and otherwise keeps claim order 2ms
 ✓ test/verify.test.ts > verify > orders lines strongest first and drops repeated quotes 0ms
 ✓ test/verify.test.ts > verify > rejects a made-up quote and a category heading, and a claim left with none is missing 0ms
 ✓ test/verify.test.ts > verify > takes level and category from the quoted line 0ms
 ✓ test/verify.test.ts > verify > rejects the quote "Databases & ORMs" against the real career_capital.md 1ms
 ✓ test/matcher.test.ts > createMatcher > sends one request with the whole source file, the ad as data, and an enum of skill names 41ms
 ✓ test/matcher.test.ts > createMatcher > carries no tone or humour instruction 4ms
 ✓ test/matcher.test.ts > createMatcher > has a tone check that catches a planted instruction 2ms
 ✓ test/matcher.test.ts > createMatcher > throws on a refusal 2ms
 ✓ test/matcher.test.ts > createMatcher > throws on a cut-off answer 4ms
 ✓ test/matcher.test.ts > createMatcher > throws on an answer that is not JSON 2ms
 ✓ test/matcher.test.ts > createMatcher > throws on an answer that breaks the schema 3ms
 ✓ test/check-ad.test.ts > checkAd > sends every verified result, the language, the rejected quotes, and the usage 3ms
 ✓ test/check-ad.test.ts > checkAd > gives unavailable when the matcher fails, and logs only the error name and status 20ms
 ✓ test/check-ad.test.ts > checkAd > lets a broken source file fail loudly 1ms
 Test Files  4 passed (4)
      Tests  25 passed (25)
```

### Input limits, after the change

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr3-limits --feature limits
PASS  long: the box keeps all 10,001 pasted characters  10001 characters via clipboard paste
PASS  long: the length message shows  "This ad is too long. Paste at most 10,000 characters."
PASS  long: the route answers 400  HTTP 400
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
PASS  rate: submission 11 shows "You have used all 10 checks for this hour. Try again later."  "You have used all 10 checks for this hour. Try again later." HTTP 429
limits on http://127.0.0.1:58011 (start, run pr3-limits): PASS
exit 0
```

### An ad with no technical skills

I checked this once in the browser with a throwaway script and a made-up ad. The script is not in the repo.

```text
HTTP 200; results block: "This ad names no technical skills."; items: 0
```

## Decisions you may want to change

- **Prompt.** The first `measure` run failed in 2 of 5 calls: one broad term got no quoted lines. The coding agent added two general rules. Check a broad term against the whole list, and think each term through. No ad is special-cased. After the change, `measure` gave 2 "Yes", 1 missing and 0 rejected in 5 of 5 calls, and again in this final run.
- **Logging.** A failed AI call logs only the error name and HTTP status, because a header error can repeat the API key. You get less detail when you debug.
- **A broken skill list** is not reported as "unavailable". The loader throws with the line number and the route fails.
- **Status 503** for "unavailable" replaces 200.

## Logged, not fixed

- `verify()` does not check that a `term` comes from the ad. The prompt asks for it, the live boxes check it, and PR4's scorer counts it. An ad could make the model show other text to the person who pasted it (inferred).
- The model varies between runs. In some calls the coding agent saw a third line under the database term. The plan leaves that open.
- I did not rerun the `settings` feature. Its code did not change, but its drive now makes one real AI call.
- Styling is minimal. The rate limit is loose across restarts and instances. A local client can set `x-forwarded-for` to get a new bucket.

## How this was built

A subagent wrote the code. I reviewed the diff and reran the checks above myself. In fix round 1 a subagent extended the `results` feature, and I reviewed that diff, ran `npm run verify`, and ran the real ad. I made one whitespace fix in `package.json`. The agent's commits name Claude Opus 5.5 as co-author, which is the model that wrote them. I checked the new comments myself instead of running a separate comment review.
