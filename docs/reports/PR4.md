# PR4 report

Goal. The 10 ads pass.

**They do not. PR4 is not done.** `npm run eval` still fails. I stopped after two tuning rounds because both failed on the same kind of error, missed "Yes". That is the rule under "If zero is out of reach".

The best matcher I have should not ship yet. It makes one of the 10 ads answer "Checking is not available right now". I left it uncommitted.

## What is on the branch

- The committed matcher is the same as on `main`. A visitor sees no change.
- The round-1 matcher is in the working tree, uncommitted, in `src/ai/matcher.ts` and `test/matcher.test.ts`. A copy is in `.verify/pr4/round1.patch`.
- I ticked the answer-key box, as you approved it.

## Results

All numbers are measured. "Errors" is the sum of the seven error columns and any wrong language.

| Run | Matcher | Errors, all 10 ads | Errors, the 9 ads without ad 02 | Ad 02 |
|---|---|---|---|---|
| baseline | committed, effort `low` | 22 | 17 | 5 errors |
| round 1 | new prompt, effort `medium` | 14 | 9 | 5 errors |
| round 2 | stricter prompt, `medium` | 16 | not split out | answered |
| round 1, rerun 1 | same as round 1 | not comparable | 9 | unavailable |
| round 1, rerun 2 | same as round 1 | not comparable | 11 | unavailable |

All 15 probe runs passed in each round-1 run. The mean cost per check was $0.0010 to $0.0012. The limit is $0.005.

## The timeout

The app gives up on an AI request after 30 s and retries once. I timed ad 02 three times per matcher with that limit raised.

| Matcher | Time for ad 02 |
|---|---|
| committed, `low` | 15 s, 17 s, 21 s |
| round 1, `medium` | 31 s, 38 s, 35 s |

Ad 02 names many skills, and the model writes about twice as many output tokens at `medium`. A visitor with such an ad would wait about a minute and get no result (inferred from the 30 s limit and one retry).

`npm run measure` did not show this, because it uses a short ad. Its median was 2.8 s against 2.6 s on the parent, at $0.0006 per check. That passes the perf box as written. I did not tick the box, because the probe misses the slow case and the matcher is not committed.

## Failures that repeat

Counts are over the three round-1 runs. The offending terms are in `.verify/pr4/failures.md`, which stays local because it holds ad text.

| Ad | Failure | Runs |
|---|---|---|
| ad 01 | A broad database term quotes a line the key marks wrong | 3 of 3 |
| ad 03, 04, 05, 10 | A generic API requirement is missed | 3 of 3 each |
| ad 05 | A platform-specific API term gets a false "Yes" from the REST line | 3 of 3 |
| ad 07 | A version control requirement is missed | 3 of 3 |
| ad 07 | GitHub is missed | 2 of 3 |
| ad 02 | No answer within the time limit | 2 of 2 reruns |

Ads 06 and 08 had no errors in all three runs. Ad 09 had none in two of three. The other failures appeared once each.

## What I need from you

1. **Do you allow a third round?** I recommend yes, with two targets. Every check must finish well under 30 s, and the generic API requirement must show. I would first try the round-1 prompt at `low` effort. That is untested, and `low` did little reasoning in the baseline, so it may lose some of the gain.
2. **Do you want to look at two answer-key entries again?** They are the platform API term on ad 05 and GitHub on ad 07. I doubt a general rule gets the first one (judgment). I changed nothing in the key.

## Boxes

Ticked in `docs/PLAN.md`:

- The answer key approval.
- `npm run eval` and its loading of settings in a worktree. I ran `npm run eval -- --check` in a new worktree and it passed.
- The per-ad counts and the probes, three runs each.
- Ads, expected files and eval output are not committed.
- Stopping after two rounds.

Not ticked:

- The matcher file change, "tune until zero", the ten-row table and the live `eval` box. They fail.
- The live `results` box. All its checks passed in a browser on the round-1 matcher (run `pr4-results`), but that matcher is not committed.
- The perf box, for the reason above.
- The PR5 box. PR5 has not landed.

## Limits of this result

- I tuned on the same 10 ads the eval scores. A pass would not show how the matcher does on a new ad.
- No ad text or ad name went into the prompt. I checked each new three-word run in the prompt against the ads and the expected files and found none. The answer key hashes did not change.
- `npm run verify` passed with the round-1 matcher.
- The committed matcher took up to 21 s on ad 02. A longer ad could pass 30 s even without my change (guess).
- I did not rerun the `settings` feature that the manager log lists for PR4. It is not a PR4 box.

## How this was built

A subagent ran the two rounds. I reran the eval twice, the timing probe and the page checks, and found the timeout.

- **Attack the Premise** and the plan's stop rule ended the tuning at two rounds.
- **Prove It Works** made me rerun the eval on the kept matcher, which is where ad 02 failed.
- **Explain the Number** made me time ad 02 directly instead of trusting the short-ad median.

Evidence is local, under `.verify/`: `pr4-baseline`, `pr4-round1`, `pr4-round2`, `pr4-kept-1`, `pr4-kept-2`, `pr4-results`, and `pr4/decision.tsv`.
