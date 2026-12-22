# Manager log

Owner: manager. Nobody else edits this file.

## Schedule

Estimates are the manager's own, with 20-30% buffer.

| PR | Goal | Estimate (with buffer) | Actual | Verdict |
|----|------|------------------------|--------|---------|
| PR1 | Foundation: folders, lint boundaries, tests, `npm run verify` | 2 h | about 0.7 h, fix round included (commit times) | VERIFIED (after fix round 1) |
| PR2 | Page, route, input limits, verify skill | 3 h | not measured (3 fix rounds) | VERIFIED (after fix round 3) |
| PR3 | A pasted ad gets checked results | 3.5 h | at least 0.8 h, fix round included (commit times, start unknown) | VERIFIED (after fix round 1) |
| PR4 | The 10 ads pass (includes correcting the expected files) | 5 h | not measured (two rounds and fix round 1) | NOT VERIFIED, merged on 2026-12-16 with the eval failing. To be redone under the new plan |
| PR5 | Result layout, Bulgarian, friendly lines, sample | 2.5 h | | |
| PR6 | Public Vercel URL | 2 h | | |

**This schedule belongs to the old plan.** Re-estimate PR4 to PR6 when the new plan is reviewed. Deadline: 10 January 2027.

Old plan: total 18 h, buffer included. Available: 20 h (8 to 22 December, about 10 h a week). Nothing moved to the later list. The 2 h left is all the room for fix rounds beyond the buffer.

## Approval conditions

These were set for the old plan, which is no longer approved (see the log, 2026-12-22). Check each one against the new plan at plan review and keep those that still apply.

The plan is approved as written, with these. They override `PLAN.md` where the two differ.

1. **PR4 before PR5, never in parallel.** Hand out PR5 only after PR4 is VERIFIED and merged. PR5 branches from `main` with PR4 in it.
2. **PR6 is handed out with the command below**, which adds the preview pass condition, the protection bypass and the rollback step. Before handing it out, check that `VERCEL_AUTOMATION_BYPASS_SECRET` is in `.env.local`.

```
/pstack:poteto-mode Goal: the public Vercel URL checks an ad with no login. Do PR6 from docs/PLAN.md. The bar is its verification boxes, with these three additions. (1) The preview box passes only if, on the preview deployment, "Try a sample" gives at least one "Yes" and at least one "Not on my list" with "Yes" first, and the "JS, relational databases" ad passes the PR3 and PR5 predicates. Do not merge until it passes; a login page is a fail, not a skip. (2) To get past preview protection, use Vercel's Protection Bypass for Automation: send VERCEL_AUTOMATION_BYPASS_SECRET from .env.local in the x-vercel-protection-bypass header. Never commit, print or log it. (3) If the post-merge production box fails, roll production back to the previous deployment in Vercel at once, then run the same box on the rolled-back URL, report both results and stop. If that fails too, tell the operator so they can decide whether to take the URL down. Out of scope: accounts, a database or counter store, a CV source, non-tech checks, Bulgarian page text, fetching an ad from a link. Delegate the coding to subagents. Tick your PR's boxes in docs/PLAN.md as they pass. Write your reply to docs/reports/PR6.md when done.
```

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

## For the plan review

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
