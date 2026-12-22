# Manager log

Owner: manager. Nobody else edits this file.

## Schedule

The plan is `docs/PLAN.md` from 2026-12-22. PR numbers from PR5 on are the new plan's. Older rows and log lines that say PR5 or PR6 mean the old plan: old PR4 is now PR6 and PR8, old PR5 is PR7, old PR6 is PR9.

Estimates are the manager's own, with about 25% buffer. They are session time, based on what PR1 and PR3 took by commit times. They leave out fix rounds and waiting for the user.

| PR | Goal | Estimate (with buffer) | Actual | Verdict |
|----|------|------------------------|--------|---------|
| PR1 | Foundation: folders, lint boundaries, tests, `npm run verify` | 2 h | about 0.7 h, fix round included (commit times) | VERIFIED (after fix round 1) |
| PR2 | Page, route, input limits, verify skill | 3 h | not measured (3 fix rounds) | VERIFIED (after fix round 3) |
| PR3 | A pasted ad gets checked results | 3.5 h | at least 0.8 h, fix round included (commit times, start unknown) | VERIFIED (after fix round 1) |
| PR4 | The 10 ads pass, old design | 5 h | not measured (two rounds and fix round 1) | NOT VERIFIED, merged on 2026-12-16 with the eval failing. Superseded by PR6 and PR8 |
| PR5 | The checks run on macOS, and without an API key | 1 h | about 0.25 h (hand-out to report) | VERIFIED, merged (GitHub PR #5) |
| PR6 | Code matches terms through the alias file | 2 h | about 0.4 h over two sessions (loop log) | VERIFIED, merged (GitHub PR #6) |
| PR7 | Result layout, Bulgarian, friendly lines, sample | 1.25 h | about 0.3 h (loop log) | VERIFIED, merged (GitHub PR #7) |
| PR8 | The 10 ads pass with the real AI | 2.5 h | | |
| PR9 | Public Vercel URL | 1.5 h | | |

Total 8.25 h of sessions, plus about 2 h of the user's own time (approve the aliases, copy the inputs, set up Vercel). About 27 h are available until the deadline, 10 January 2027. It fits, and nothing moves to the later list. The real risk is waiting: PR8 needs its inputs by 2 January.

## Conditions

From plan review 1 of the new plan. They override `PLAN.md` where the two differ. Put each one into the hand-out of its PR.

**Every PR**
- Hand out in the order PR5, PR6, PR7, PR8, PR9, each after the one before is merged.
- The lead opens the GitHub PR and does not merge it. The manager merges.

**Fewer tests** (the user asked for this on 2026-12-22; it overrides the boxes of PR6 to PR9 and applies to leads and reviewers)
- Write only the tests that the PR's unit boxes name. Add no others.
- While working, run only the tests a change affects. Run the full `npm run verify` once, on the final commit, not after each commit.
- Run each remaining box once, on the final commit. Rerun a box only after a failure or a change that affects it. This replaces every "three times", "three runs" and "10 runs" in the plan.
- Skip these boxes: PR6 L4, P1, P2. PR7 P1. PR8 L4, P1. PR9 P1 is one check on the production domain, under 30 s, with no baseline.
- PR8 L1 is one full eval run, which is what `docs/PROJECT.md` asks for. P2 and P3 are read from that run.
- A skipped box stays unticked and the report says 'skipped, user decision'. It is not a failed box and does not make a verdict INCONCLUSIVE.
- The manager's reviewer runs `npm run verify` once and at most two live boxes, the ones closest to the PR's goal. It checks the other boxes from the evidence in the report.
- Not reduced: everything under Must fix in `docs/PROJECT.md`, and PR9 L1, L2, L3 and the rollback.

**PR6**
1. L3 checks the request with the ad text cut out, and matches whole words only, for absent skill lines, aliases and tone words. The byte comparison stays in U7.
2. The L3 driver does not name the two source files. It gets their paths as flags, as `results.mjs --source` does.
3. The prompt rules that are kept contain "REST API" and "CI/CD". Reword them in `extractor.ts`. Do not drop an alias to make U7 pass.
4. Adapt `scripts/measure.ts` and `scripts/eval/**` in the same commit that replaces the matcher, so `npm run verify` stays green after each commit.
5. Probes 6 and 7 check the exact set of shown terms. A unit test shows that "TypeScript" maps to its line.
6. (PR5 review) Two `with-stub` runs that start in the same second crash. Run them one after the other. Fix it in `with-stub.mjs` only if a PR6 box hits it.
7. The question about the alias draft goes under "For the user to approve" in the report, not under "Needs the user". It does not stop the PR.

**PR7**
1. PR7 replaces text that the `results` driver reads. Keep that driver correct on the new page and run it once on the final commit, because PR8 L2 uses it.
2. Write each stub answer for a new ad as a careful extractor would answer: only technical terms, spelled as in the ad. Do not change `match.ts` or `docs/skill_aliases.json` to make a box pass.

**PR8**
1. Add the seconds column first and use it for the parent's baseline run as well.
2. Tests may change when an approved alias requires it. Report a bug in `match.ts` or `text.ts` to the manager, do not tune around it.
3. For the stop rule, "the same kind of error" means the same cause and the same term, counted with the trial aliases applied.
4. (PR5 review) A key is on the machine from here on. Write `--ai stub` with a space: `--ai=stub` silently starts the real AI. Check that `launch` prints the AI you meant before you drive it.
5. (PR6 review) `findWords` accepts a fragment of a dotted or slashed name: if the AI returns "JS" for "Vue.js", or "SQL" for "PL/SQL", the page shows a false "Yes". If the eval or a probe shows this, report it to the manager with the ad label and the term. `HTML/CSS` must still split.
6. (PR6 review) Put the entries named under "Needed from the user" into the one list of alias changes, unless the user has already decided them.
7. (PR7 review) The `languages-and-sample` driver accepts any text as a friendly line. When you run L3, look at one English and one Bulgarian screenshot and say in the report that the friendly lines are the ones in `src/domain/friendly.ts`.

**PR9**
1. If the user decides to go on under PR8's stop rule, PR8 is merged with the approved alias file before the repo is imported into Vercel.
2. If the preview needs a change to `next.config.ts` or `package.json`, make it, change nothing under `src/`, and name it in the report.

## Needed from the user

| What | Before |
|------|--------|
| `.env.local` on the Mac with `ANTHROPIC_API_KEY` and `ADS_DIR`, the 10 ads and their expected files | PR8 starts, by 2 January at the latest |
| Approve or correct `docs/skill_aliases.json` (on `main` since PR6), and say whether MySQL and PostgreSQL also prove "SQL". `docs/reports/PR6.md` lists the entries to look at first. The PR6 review adds these. Missing: "бази от данни", "релационни бази от данни", "БД" on the database lines, and "CD" next to "CI". Too broad: "third-party API" for LLM APIs, "AI assistant" for Claude Code, "tracing" for Arize Phoenix, "UI компоненти" for shadcn/ui | PR8 is accepted |
| Vercel: import, API key, production domain, bypass secret in `.env.local`, CLI login. Import only after PR8 is merged | PR9 starts |

## Look at when done

- The wording of the Bulgarian labels (PR7).
- The look of the page, the friendly lines and the sample ad (PR7).

## Issue list

Found but not fixed. Revisit after the MVP.

| Found in | Issue | Severity | Decision |
|----------|-------|----------|----------|
| PROJECT review 3 | Manual Bulgarian and German steps have no fixed input ad | MINOR | the plan names them |
| PROJECT review 3 | Injection cases are single AI runs | MINOR | plan review: put them in the eval |
| PROJECT review 3 | Worktree settings loading must not put a personal path into committed code | MINOR | plan review: check in PR1 |
| PROJECT review 3 | Sample ad content (English, fictional, mixed skills) has no explicit check | MINOR | plan review: add to the page PR |
| PROJECT review 2 | "Broader term never proves a specific skill" has no direct test | MINOR | plan review: add a case to the matching PR |
| PROJECT review 2 | "relational databases" step does not say whether SQL or pgvector may also show | MINOR | left open on purpose: user accepts any approved line |
| PROJECT review 2 | Rate limit edges: 10,000 characters accepted, whether refused ads count | MINOR | the plan decides |
| PROJECT review 2 | PR names in the inputs table are defined only once the plan exists | MINOR | map them at plan review |
| PROJECT review 1 | Loading `.env.local` from a git worktree has no named mechanism | MINOR | plan review: PR1 must provide one |
| PROJECT review 1 | "Visitor" for the rate limit is not defined (IP or cookie) | MINOR | the plan decides |
| PROJECT review 1 | 20 h total is tight if tuning to zero misses runs long | MINOR | check when estimating the plan |
| PR1 review | URL exemption in `check-repo` hides a path after a comma or in a query string | MINOR | log only |
| PR1 review | `check-repo` false positives: `${root}/home/app`, `{a:/re/}` | MINOR | fix only if a later PR hits it |
| PR1 review | `check-repo` misses `/var/home/`, UNC `Users` shares and `/root/` | MINOR | log only |
| PR1 review | A name like `a.test.helper.ts` escapes both the lint and `check-repo` | MINOR | revisit after the MVP |
| PR1 review | Lint misses `process["getBuiltinModule"]()` and `require.resolve()` | MINOR | log only |
| PR1 review | `.next/` is not ignored, so `verify` will fail once PR2 adds `next build` | MINOR | resolved in PR2 (`.next/` ignored) |
| PR1 review | `load-env` finds no `.env.local` with a bare repo or separate git dir | MINOR | log only |
| PR1 review 2 | Report has stale text (old commit, "commit this report", a plan difference already settled) | MINOR | log only |
| PR1 review 2 | The drafted PR body leaves out the `docs/` changes and the logged lint gaps | MINOR | log only |
| PR1 review 2 | `check-repo` matches `/Users/` case-sensitively | MINOR | log only |
| PR2 review | Dev mode launched from Git Bash exits after ready (skill `launch.mjs`) | MINOR | in fix round 1: fix or document |
| PR2 review | `hits` map in `rate-limit.ts` never drops a visitor | MINOR | log only |
| PR2 review | `npm run verify` takes about 53 s, PR1 limit is 60 s | MINOR | watch in PR3; raise the limit if it breaks |
| PR2 review 2 | Report perf and Live 1-3 blocks are condensed, the trees line is hedged, launch guard message prints in start mode | MINOR | in fix round 2 |
| PR2 review 3 | Report: `detached: true` still set on Windows (relay `serve.mjs` is the fix; report says "inferred"), Live 1 block is stale and mislabelled, Live 4 not rerun, `verify` evidence thin, `$` prompts | MINOR | in fix round 3 |
| PR2 review 3 | `npm run verify` took 50.6 s against PR1's 60 s limit | MINOR | watch in PR3; raise the limit if it breaks |
| PR2 review 4 | Report line 32 says head is `50a18ec` (now 8a9bac6); line 440 verbose-reporter claim has no saved output | MINOR | log only |
| PR2 review 4 | `npm run verify` medians 60.7 s (reviewer) and 71.9 s (report) against PR1's 60 s limit | MINOR | PR3 hand-out: rerun 3 times on an idle machine; raise the limit if it breaks |
| PR2 review | Rate limiter is in-process memory; `x-forwarded-for` can be forged locally | MINOR | log only (known, in report) |
| PR3 review | The report shows the `results` drive as five commands; it is one, and its `.verify/` folders are not cited | MINOR | log only |
| PR3 review | The "no technical skills" check used a throwaway script, not the verify skill (behaviour is correct) | MINOR | add a case when a later PR touches `results.mjs` |
| PR3 review | The `settings` feature was not rerun, and its drive now makes a real AI call | MINOR | rerun in PR4 |
| PR3 review | `verify()` does not check that a `term` comes from the ad | MINOR | PR4's scorer counts it |
| PR3 review | The tone-instruction test catches only the words on its list | MINOR | log only |
| PR3 review | `npm run verify` took 16.6 s, under PR1's 60 s limit | MINOR | closes the PR2 timing watch |
| PR3 review 2 | On the real ad, 1 of 2 runs gave a "Yes" term that is the skill-list name, not text from the ad (`src/ai/matcher.ts`); the report does not mention it | MINOR | PR4 hand-out: known case to tune against |
| PR3 review 2 | The real-ad judgment in the report rests on one run | MINOR | log only |
| PR3 review 2 | The real-ad command block in the report is condensed | MINOR | log only |
| PR3 review 2 | `./docs/*.md` ships `MANAGER.md`, `PLAN.md` and `PROJECT.md` in the route bundle (public anyway) | MINOR | PR6 or later: narrow the glob |
| PR3 review 2 | The real-ad "line is on the list" check is close to automatic | MINOR | log only |
| PR4 review | Tuned on the same 10 ads the eval scores; a pass does not show how the matcher does on a new ad | MINOR | after the MVP: hold out new ads |
| PR4 review | The committed matcher took up to 21 s on ad 02; a longer ad could pass the 30 s limit even without a change | MINOR | covered by fix round 1 timing |
| PROJECT review 4 | Deadline 22 December leaves about 11 h at 10 h a week for the PR4 rewrite, alias approval, PR5 and PR6; PLAN.md lines 94, 224, 238 still describe the old design | MINOR | the new plan run replaces them; re-estimate at plan review and move scope to the later list if it does not fit |
| PROJECT review 4 | Whether a broader term (e.g. MySQL proves "SQL") may equal another skill line's name is not stated | MINOR | settle in the alias file review |
| PR4 review | The route's `maxDuration` must fit the final matcher timeout on Vercel | MINOR | PR6 hand-out: check |
| PR5 review | Two `with-stub` runs started in the same second crash with `EEXIST` (`with-stub.mjs`, run id has one-second resolution) | MINOR | PR6 condition 6 |
| PR5 review | `kill` on `with-stub` leaves its command running; no signal is forwarded | MINOR | log only |
| PR5 review | `launch.mjs --ai=stub` silently starts the real AI, because unknown argument names are not refused | MINOR | PR8 condition 4 |
| PR5 review | `measure` lines and the eval details file from a stub run carry no "stub AI" label; only the last `with-stub` line says it | MINOR | log only |
| PR5 review | A client that aborts mid-request crashes the stub (`stub-ai.mjs`) | MINOR | log only |
| PR5 review | The stub checks only the ad text, not the model, system prompt or schema of the request | MINOR | PR6 U7 and L3 check the request; PR8 uses the real AI |
| PR5 review | The report's L4 command leaves out `ADS_DIR` | MINOR | log only |
| PR5 report | `PLAN.md` still says not to edit the five live ads before PR5; out of date now | MINOR | next plan run |
| PR5 report | A changed live ad does not make its stub answer fail by itself | MINOR | log only, documented in `features/results.md` |
| PR5 report | `with-stub` on Windows would break an argument with a space (inferred, not run) | MINOR | log only |
| PR6 review | `findWords` (`src/domain/text.ts`) counts "JS" in "Vue.js" and "SQL" in "PL/SQL" as whole words; a false "Yes" only if the AI returns the fragment | MINOR | PR8 condition 5 |
| PR6 review | Alias draft lacks common Bulgarian database forms and has a few broad entries | MINOR | the user decides with the draft, PR8 condition 6 |
| PR6 review | The report says the draft covers German; it covers German only for database terms | MINOR | log only |
| PR6 review | `.verify/` run paths appear in pasted command output in the report | MINOR | log only, the folder is ignored and holds nothing public |
| PR6 report | `findWords` shows a letter plus accent as one composed character | MINOR | log only |
| PR7 review | `checkLabels` in `languages-and-sample.mjs` accepts any non-empty text of the right alphabet as a friendly line | MINOR | PR8 condition 7 |
| PR7 review | The stub now imports `src/domain/sample-ad.ts` in plain Node, which needs a Node version that strips types; `package.json` has no `engines` field | MINOR | log only, works on this Mac (v26.11.1) |
| PR7 review | "Try a sample" replaces a pasted ad without a warning (`src/ui/check-form.tsx`) | MINOR | log only |
| PR7 report | While a check runs, only the disabled buttons show it; there is no "checking" text | MINOR | log only |
| PR7 report | A screen reader is not told when results appear | MINOR | log only |
| PR7 report | Two ads are written in both `scripts/eval/probes.ts` and the stub's table | MINOR | log only |

## For the plan review

Settled: the table "Open MINOR items" in the new `PLAN.md` says where each one went. Kept as history, with the old plan's PR numbers.

MINOR findings from plan review 2. There is no further plan run, so add each to the hand-out of the PR named here: PR1 gets 2, 3, 13. PR3 gets 1, 4, 9. PR4 gets 5, 6, 11, 12. PR5 gets 7, 8. PR6 gets 14. Item 11 also holds for every PR. Item 10 is settled: the user confirmed that terms stay as the ad wrote them.

1. No PR3 box checks that Yes results are above the rest on the JS ad, and no unit test covers either sort order in `verify()`.
2. The personal-path check as worded also matches `http://` and `https://`. Add a unit case where a URL passes.
3. The `..` lint ban clashes with `run.ts` importing `../load-env.mjs`. Limit the ban to `src/`.
4. `SkillSource.text` does not say raw or normalized. `career_capital.md` is CRLF here and LF in git.
5. Scorer: say that only "Yes" results match expected mentions.
6. The probes need a "must be Not on my list" field that the expected-file format lacks.
7. PR5's file list misses `src/app/**`.
8. PR5's perf box: 1.2x on AI latency is noise, and `measure` does not count AI requests.
9. The "no tone or humour instruction" test has no concrete predicate.
10. The copied-term rule (German terms stay German in English results) needs the user's sign-off before PR3.
11. PR bodies are public: no ad names, no links into `.verify/`.
12. PR4's cost limit has no Change item that makes the eval read `usage`.
13. Vitest needs the `@/` alias set up.
14. PR6's perf baseline breaks the parent-branch rule. State the exception.

## For every hand-out from PR2

Ask for the command and its output under each live and perf box in the report (missed in PR1).

## Cut or deferred

## Log

One line per event: plan approved, verdict for a PR, fix round opened, cut.

- 2026-12-08: intake complete, PROJECT.md written.
- 2026-12-08: PROJECT.md approved by the user.
- 2026-12-08: plan review 1 failed (2 blocking: live boxes outside the verify skill, eval matches "Yes" by unstable term text). New plan run requested.
- 2026-12-08: plan review 2 failed (2 blocking: PR4 and PR5 both edit the verify skill feature index, PR6 preview box cannot fail). New plan run requested.
- 2026-12-08: user declined another plan revision and confirmed that skill terms stay as written in the ad.
- 2026-12-08: (superseded on 2026-12-22, see below) old plan approved with two conditions (see "Approval conditions"). The two blocking findings are handled by those conditions, not by a plan change.
- 2026-12-08: PR1 INCONCLUSIVE (all boxes passed on rerun, report lacks the output). Fix round 1 opened.
- 2026-12-08: PR1 VERIFIED (fresh reviewer reran every box, all passed, no blocking findings).
- 2026-12-09: PR2 INCONCLUSIVE (fresh reviewer reran every box, all passed; report lacks evidence for the dev-page box and the unit boxes). Fix round 1 opened (docs/fixes/PR2-1.md).
- 2026-12-09: PR2 NOT VERIFIED after fix round 1. Reviewer reran every box and all passed, and the round-1 evidence is in. Blocking: the stray-window item was not delivered (`windowsHide` missing in `lib.mjs`, `cleanup.mjs`, `launch.mjs`; real cause is `detached: true` in `launch.mjs`). Fix round 2 opened (docs/fixes/PR2-2.md).
- 2026-12-09: PR2 INCONCLUSIVE after fix round 2. Fresh reviewer reran every box and all passed; the stray-window fix works (watcher saw no console window on the current code, and both on the old launch.mjs). One blocking item: the Live 2 and 3 block in the report has no commands. Fix round 3 opened (docs/fixes/PR2-3.md), evidence only.
- 2026-12-09: PR2 VERIFIED after fix round 3. Fresh reviewer reran every box (Live 1-4, perf, dev page, unit, verify), all passed, all round-3 items delivered, no blocking findings.
- 2026-12-10: PR3 INCONCLUSIVE (fresh reviewer reran every unit, live and perf box, all passed; the real-ad box was not run, and the report does not account for files outside the plan's list). Fix round 1 opened (docs/fixes/PR3-1.md), waiting for a real ad from the user.
- 2026-12-10: the user put the real ad in place and confirmed the $10 key limit. Fix round 1 handed out.
- 2026-12-10: PR3 VERIFIED after fix round 1 (fresh reviewer reran every box, real ad included, all passed, no blocking findings). PR4 not handed out: only 1 of the 10 ads is in `ADS_DIR`, and none in Bulgarian.
- 2026-12-10: user reviewed and merged PR3 (GitHub PR #2). `ADS_DIR` now holds 10 ads, but none is written in Bulgarian and `ADS_DIR` is not set in `.env.local`. PR4 still not handed out.
- 2026-12-10: inputs in place (13 ads, 3 in Bulgarian; `ADS_DIR` set). PR4 handed out. Recommended moving 3 non-Bulgarian ads out first, since the bar is 10.
- 2026-12-10: at the user's request the manager corrected the draft answer key (2 missed API entries added, 3 mentions added, 1 name shortened, non-tech strings shortened; all 18 repeated answers kept). All 10 files parse. The user's approval of the corrected key is still open.
- 2026-12-10: the user approved the corrected answer key (all 10 expected files).
- 2026-12-14: PR4 NOT VERIFIED. The report says `npm run eval` fails after two tuning rounds (best: 14 errors against 22 baseline; round 1 makes ad 02 time out at 31-38 s). No reviewer rerun: the report itself fails the bar, so a rerun cannot change the verdict. Answer key unchanged.
- 2026-12-14: the user allowed a third round and a longer AI timeout (at most 60 s per check, no retry above 30 s). Fix round 1 opened (docs/fixes/PR4-1.md).
- 2026-12-14: fix round 1 failed (eval 7, 12, 9 errors; lead stopped under the stop rule and recommended a cut). The user rejected the cut and proposed a skill-name and alias table with code-side matching. Decided: aliases in `docs/skill_aliases.json`, unmatched terms read "Not on my list" with no AI, new plan run for PR4. PROJECT.md updated (points 6, 10, 12, sections 3, 4, 6). Review round 1: 4 BLOCKING, all fixed. Rounds 2 and 3 fixed (3 blocking: old tests, deadline call, one reviewer finding was already answered by the user). Final fix check PASS. Waiting for the user to approve PROJECT.md.
- 2026-12-16: the user merged PR4 (GitHub PR #4) with the eval still failing. `main` has the prompt-based matcher, not the alias design. The verdict stays NOT VERIFIED.
- 2026-12-22: PROJECT.md approved by the user, alias redesign included. Deadline moved to 10 January 2027. Windows paths in PROJECT.md replaced, because work moved to a Mac.
- 2026-12-22: the approval of the current PLAN.md is withdrawn: its PR4 to PR6 describe the old matching design. Next step: a new plan run for the PR4 redo, PR5 and PR6 from PROJECT.md, then a plan review. PR1 to PR3 stay VERIFIED. No PR is handed out before the new plan is approved.
- 2026-12-22: inputs missing on the Mac when checked: `.env.local`, the 10 ads and their expected files. The user was asked to copy them. Check they are in place before handing out the PR4 redo.
- 2026-12-22: plan run handed out (auto): plan the work left (matching redesign, layout and languages, public URL) from PROJECT.md. PR1 to PR3 stay as history, PR4 is recorded as superseded, new PRs are numbered from PR5. Asked for work that needs no key or ads first, and for macOS to be covered. `.env.local` and the ads are still missing on the Mac; planning does not need them, the first PR that calls the AI does.
- 2026-12-22: the plan run finished and pushed the new PLAN.md (PR5 to PR9).
- 2026-12-22: plan approved. Plan review 1: PASS, no blocking findings, 10 MINOR (all written as conditions). The reviewer ran `npm ci` and `npm run verify` on a scratch copy on the Mac: exit 0, 144 tests. Old approval conditions replaced: the order is in the plan, the preview and rollback rules are in PR9.
- 2026-12-22: PR5 handed out (auto). It needs no key, no ads and no other input.
- 2026-12-22: PR5 VERIFIED. Head 03599d8, checked against main f0398fe. A fresh reviewer reran every box (U1, U2, L1 to L4, P1) in its own clone, all passed, no blocking findings, 7 MINOR logged. `npm run verify` median 8.45 s against the 60 s limit.
- 2026-12-22: PR5 merged (GitHub PR #5, merge commit ff909cc). Nothing landed on main in between, and main is identical to the reviewed head. PR5 has no post-merge boxes.
- 2026-12-22: PR6 handed out (auto). It needs no key, no ads and no other input. PR7 needs none either; PR8 is where the missing inputs stop the work.
- 2026-12-22: the PR6 lead was cut off by the usage limit at 20:54, before it wrote a report. This is not an error stop. Its work is in the worktree `../check-me-against-your-job-pr6`, branch `pr6/alias-matching`, head edb2762, clean, 5 commits, not pushed. Hand PR6 out again to a fresh lead that continues in that worktree and does not start over.
- 2026-12-22: the user asked to continue with fewer tests. Recorded under Conditions, 'Fewer tests'. Put it into every hand-out and every reviewer brief from PR6 on.
- 2026-12-22: PR6 handed out again (auto), because the first lead never reported. A fresh lead continues in `../check-me-against-your-job-pr6` at edb2762. Checked before the hand-out: all five planned changes are committed, the worktree is clean, and `npm run verify` passes there in 10.5 s. Left to do: check the code against the unit boxes and conditions, run live boxes L1, L2, L3, L5 and L6, write the report, tick the boxes, open the GitHub PR. This is not a fix round.
- 2026-12-22: PR6 VERIFIED. Head 0b51fc7, checked against main ec8affa. A fresh reviewer ran `npm run verify` (exit 0, 225 tests), L1 and L3 in its own clone, and checked L2, L5 and L6 from the evidence. L4, P1 and P2 are skipped by the user's decision. No blocking findings, 5 MINOR logged.
- 2026-12-22: PR6 merged (GitHub PR #6, merge commit 990b729). Nothing landed on main after the verdict, and main differs from the reviewed head only in this file. PR6 has no post-merge boxes. The remote branch is deleted; the local branch stays because its worktree still uses it.
- 2026-12-22: PR7 handed out (auto). It needs no key, no ads and no other input. PR8 is next and does need them: `.env.local` is still missing on the Mac, so the loop stops after PR7 unless it is there by then.
- 2026-12-22: PR7 VERIFIED. Head 56aaece, checked against main dedddcd. A fresh reviewer ran `npm run verify` (exit 0, 232 tests), the `languages-and-sample` drive (L1 to L6) and the `results` drive in its own clone, all passed, and looked at the English and Bulgarian pages. For U3 it matched its own recorded request to the parent hash in the report. P1 is skipped by the user's decision. No blocking findings, 3 MINOR logged.
- 2026-12-22: PR7 merged (GitHub PR #7, merge commit c056097). Nothing landed on main after the verdict, and main is identical to the reviewed head. PR7 has no post-merge boxes. The remote branch is deleted; the local branch stays because its worktree still uses it.
- 2026-12-22: stopped (product-call). PR8 not handed out: `.env.local` is still missing on the Mac, so there is no `ANTHROPIC_API_KEY` and no `ADS_DIR`, and the 10 ads and their expected files cannot be checked. The approval of `docs/skill_aliases.json` is also open; it is needed before PR8 is accepted, not before it starts.
