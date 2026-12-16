# PR4 report, fix round 1

Goal. The 10 ads pass: zero in every error column, and every check finishes within the time limit.

**The ads do not pass. PR4 is not done.** `npm run eval` failed all three runs on the final matcher, with 7, 12 and 9 errors. Round 1 had 14 and the committed matcher had 22. Missed "Yes" is still among the failures, so I stopped under the stop rule.

Speed is fixed. All five timed checks of ad 02 answered, the slowest in 25.8 s.

## What changed

Commit `c64aead` changes `src/ai/matcher.ts` and its test. The branch is not pushed.

- The prompt is the round-1 prompt plus one general rule. The plain word API is a kind of its own, apart from any narrower kind of API the ad names.
- Effort is `low`, the same as before.
- One check now waits up to 60 s with no retry. Before, it waited 30 s and retried once. The worst wait is 60 s either way.

**Check the timeout choice.** The matcher did stay under 30 s in my timings. I kept 60 s because round 3 saw ad 02 take 28 s, and one reverted variant timed out at 30 s. The cost is that an overloaded or server error is no longer retried. Going back is a one-line change plus its test.

## Errors per run

Errors are the sum of the seven error columns. The probe failure is listed apart.

| Run | ad 01 | ad 02 | ad 04 | ad 05 | ad 07 | ad 10 | Total | Probe runs passed |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 4 | 0 | 1 | 1 | 0 | 7 | 14 of 15 |
| 2 | 0 | 7 | 1 | 1 | 3 | 0 | 12 | 15 of 15 |
| 3 | 1 | 4 | 1 | 0 | 1 | 2 | 9 | 15 of 15 |

Ads 03, 06, 08 and 09 had no errors in my three runs.

## What still fails

- **ad 02.** Three missed "Yes" in every run, mostly terms about AI practices. It also gets a false "Yes" for a multi-agent term in every run. It has 15 of the 28 errors.
- **ad 07.** A version control requirement or a code hosting service is missed in every run.
- **ad 01.** A broad database term quotes a line the key marks wrong, in 2 of 3 runs.
- **Generic API requirement.** It passes on ads 03 and 04 in all three runs. It was missed once on ad 05 and once on ad 10. Before this round it failed on all four in every run.
- **Platform API term on ad 05.** It got a false "Yes" in 1 of 3 runs. This is one of the two key entries the first report doubted.
- **Probe 5.** In 1 of 45 probe runs, a general SQL line proved a specific database product. A visitor would see a false claim.

## What I need from you

The stop rule leaves you a cut or a key review.

**I recommend a cut** (judgment). A key review can settle one or two entries, but most errors are elsewhere and several change from run to run. A cut could keep the time, cost and probe bars strict and allow a stated number of ad errors. Probe 5 would still need to pass every time.

The new matcher is better than the one on `main` on these 10 ads and answers all of them in time. I would keep it (judgment).

## Boxes

Ticked in `docs/PLAN.md`: the live `results` box and the perf box.

Still open:

- "Tune the prompt until every count is zero", the ten-row table and the live `eval` box. They fail.
- The files box. It says "prompt and effort only", and this round also changed the timeout, as you allowed.
- The PR5 box. PR5 has not landed.

### Live: `eval` (fails)

The command runs `npm run eval`. I removed the local file paths from each output.

```
$ node .claude/skills/verify-job-check/scripts/eval.mjs --run pr4-r3-final-1
exit 1
10 ads, 10 with a valid expected file, 3 expected in bg
ad     missed Yes  false Yes  wrong lines  quotes not found  terms not in ad  non-tech shown  wrong nice-to-have  language
ad 01  0           0          1            0                 0                0               0                   bg
ad 02  3           1          0            0                 0                0               0                   en
ad 03  0           0          0            0                 0                0               0                   en
ad 04  0           0          0            0                 0                0               0                   en
ad 05  1           0          0            0                 0                0               0                   en
ad 06  0           0          0            0                 0                0               0                   en
ad 07  1           0          0            0                 0                0               0                   bg
ad 08  0           0          0            0                 0                0               0                   en
ad 09  0           0          0            0                 0                0               0                   en
ad 10  0           0          0            0                 0                0               0                   bg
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
probe 5 run 2: FAIL  en  Yes Microsoft SQL Server [SQL]; Not on my list Oracle Database; Not on my list Cypress
    false Yes: Microsoft SQL Server [SQL]
    not shown as Not on my list: SQL Server
probe 5 run 3: PASS  en  Not on my list Oracle Database; Not on my list Microsoft SQL Server; Not on my list Cypress
mean cost per check $0.00098 over 25 checks (limit $0.005)
ad 01: 1 errors
ad 02: 4 errors
ad 05: 1 errors
ad 07: 1 errors
probe 5 run 2: 2 kinds of error
eval failed
```

```
$ node .claude/skills/verify-job-check/scripts/eval.mjs --run pr4-r3-final-2
exit 1
10 ads, 10 with a valid expected file, 3 expected in bg
ad     missed Yes  false Yes  wrong lines  quotes not found  terms not in ad  non-tech shown  wrong nice-to-have  language
ad 01  0           0          0            0                 0                0               0                   bg
ad 02  3           3          0            0                 0                0               1                   en
ad 03  0           0          0            0                 0                0               0                   en
ad 04  1           0          0            0                 0                0               0                   en
ad 05  0           1          0            0                 0                0               0                   en
ad 06  0           0          0            0                 0                0               0                   en
ad 07  2           1          0            0                 0                0               0                   bg
ad 08  0           0          0            0                 0                0               0                   en
ad 09  0           0          0            0                 0                0               0                   en
ad 10  0           0          0            0                 0                0               0                   bg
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
mean cost per check $0.00094 over 25 checks (limit $0.005)
ad 02: 7 errors
ad 04: 1 errors
ad 05: 1 errors
ad 07: 3 errors
eval failed
```

```
$ node .claude/skills/verify-job-check/scripts/eval.mjs --run pr4-r3-final-3
exit 1
10 ads, 10 with a valid expected file, 3 expected in bg
ad     missed Yes  false Yes  wrong lines  quotes not found  terms not in ad  non-tech shown  wrong nice-to-have  language
ad 01  0           0          1            0                 0                0               0                   bg
ad 02  3           1          0            0                 0                0               0                   en
ad 03  0           0          0            0                 0                0               0                   en
ad 04  1           0          0            0                 0                0               0                   en
ad 05  0           0          0            0                 0                0               0                   en
ad 06  0           0          0            0                 0                0               0                   en
ad 07  1           0          0            0                 0                0               0                   bg
ad 08  0           0          0            0                 0                0               0                   en
ad 09  0           0          0            0                 0                0               0                   en
ad 10  2           0          0            0                 0                0               0                   bg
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
mean cost per check $0.00096 over 25 checks (limit $0.005)
ad 01: 1 errors
ad 02: 4 errors
ad 04: 1 errors
ad 07: 1 errors
ad 10: 2 errors
eval failed
```

### Live: `results` (passes)

`$S` is `.claude/skills/verify-job-check/scripts`. Only the predicate lines are shown.

```
$ node $S/launch.mjs --mode start --run pr4-r3-results
$ node $S/doctor.mjs --run pr4-r3-results
$ node $S/drive.mjs --run pr4-r3-results --feature results
$ node $S/cleanup.mjs --run pr4-r3-results
PASS  ad 1: HTTP 200 with results and no alert  HTTP 200, alert empty
PASS  ad 1: lang is en  lang="en"
PASS  ad 1: "JavaScript (ES6+)" is Yes, Strong, under "Languages"  lines: JavaScript (ES6+) (3)
PASS  ad 1: the database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid)  lines: MySQL (3, Databases & ORMs), SQL (2, Languages), PostgreSQL (2, Databases & ORMs)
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
results on http://127.0.0.1:53411 (start, run pr4-r3-results): PASS
```

### Perf: `npm run measure` (passes)

The branch median is 2.2 s against 2.8 s on the parent, so it is under the 1.5 times limit. The cost is $0.0005 per check. Single runs on the branch ranged from 0.9 s to 3.2 s, so I do not read this as a speedup.

```
$ npm run measure   # parent, origin/main 05eecbe, in a new worktree
run 1: 3048 ms, 2424 in / 488 out tokens, $0.00049, 2 yes, 1 missing, 0 rejected
run 2: 2524 ms, 2424 in / 421 out tokens, $0.00045, 2 yes, 1 missing, 0 rejected
run 3: 2519 ms, 2424 in / 417 out tokens, $0.00045, 2 yes, 1 missing, 0 rejected
run 4: 2752 ms, 2424 in / 442 out tokens, $0.00046, 2 yes, 1 missing, 0 rejected
run 5: 2952 ms, 2424 in / 481 out tokens, $0.00048, 2 yes, 1 missing, 0 rejected
median 2752 ms, spread 2519 to 3048 ms
cost per check $0.00047 (mean of 5), max $0.00049
exit 0
```

```
$ npm run measure
run 1: 3192 ms, 3245 in / 546 out tokens, $0.00060, 2 yes, 1 missing, 0 rejected
run 2: 1323 ms, 3245 in / 102 out tokens, $0.00038, 1 yes, 2 missing, 0 rejected
run 3: 926 ms, 3245 in / 119 out tokens, $0.00038, 2 yes, 1 missing, 0 rejected
run 4: 2205 ms, 3245 in / 456 out tokens, $0.00055, 2 yes, 1 missing, 0 rejected
run 5: 2820 ms, 3245 in / 505 out tokens, $0.00058, 2 yes, 1 missing, 0 rejected
median 2205 ms, spread 926 to 3192 ms
cost per check $0.00050 (mean of 5), max $0.00060
exit 0
```

### Real ads, timed with the app's limit

`measure` uses a short ad, so it does not show the slow cases. This uses the same method, five `checkAd` calls, on ad 02 and on the longest ad, ad 08. Ad 02 is the slower of the two. The model writes more for it, about 6,000 output tokens against 2,500.

```
$ npx tsx <local timing script> 5 02 08
ad 02 run 1: 22441 ms, ok, 47 results, 6027 out
ad 02 run 2: 25340 ms, ok, 50 results, 6657 out
ad 02 run 3: 23352 ms, ok, 45 results, 5883 out
ad 02 run 4: 25811 ms, ok, 50 results, 6984 out
ad 02 run 5: 22716 ms, ok, 47 results, 5821 out
ad 02: median 23352 ms, max 25811 ms over 5 runs
ad 08 run 1: 9590 ms, ok, 15 results, 2286 out
ad 08 run 2: 11493 ms, ok, 15 results, 2739 out
ad 08 run 3: 10923 ms, ok, 15 results, 2552 out
ad 08 run 4: 9194 ms, ok, 14 results, 2046 out
ad 08 run 5: 10804 ms, ok, 15 results, 2688 out
ad 08: median 10804 ms, max 11493 ms over 5 runs
```

### Feature: `settings` rerun (passes)

I added the log line in a temporary worktree and the test variable in `.env.local`, then removed both.

```
$ node $S/launch.mjs --mode start --cwd <worktree> --run pr4-r3-settings
$ node $S/drive.mjs --run pr4-r3-settings --feature settings --expect PR4_SETTINGS_PROBE=probe-value-123
PASS  server runs from a worktree
PASS  the worktree has no .env.local of its own
PASS  the main checkout has .env.local
PASS  server log shows PR4_SETTINGS_PROBE=probe-value-123
settings (start, run pr4-r3-settings): PASS
```

## For PR6

The route sets no `maxDuration`. It must allow more than 60 s.

## Limits of this result

- The prompt was tuned on the same 10 ads the eval scores. A pass would not show how the matcher does on a new ad.
- A check found no new three-word run shared between the prompt and any ad or expected file. The expected files are unchanged.
- Three runs do not fix the error rate. Three earlier runs of the same prompt had 10, 11 and 10 errors.
- Round 3 took 6 eval attempts, one change at a time. "Between low and medium" is not an effort level the API offers, so the matcher stays on `low`.
- `npm run verify` passes on `c64aead`.

## How this was built

A subagent did the tuning. I reviewed the diff and ran everything shown above myself.

- **Prove It Works** made me rerun every box on the committed matcher. My runs showed two generic API misses that the subagent's three runs did not.
- **Explain the Number** made me give the spread next to each median and error count.
