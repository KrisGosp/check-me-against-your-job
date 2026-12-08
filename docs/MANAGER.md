# Manager log

Owner: manager. Nobody else edits this file.

## Schedule

Estimates are the manager's own, with 20-30% buffer.

| PR | Goal | Estimate (with buffer) | Actual | Verdict |
|----|------|------------------------|--------|---------|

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

## For the plan review

MINOR findings from plan review 1. A new plan run settles them.

1. PR3 does not say the matcher returns `language` (en/bg) and holds the language rule, so PR4 and PR5 may both edit `matcher.ts`.
2. PR4 changes matching behaviour but does not list the verify skill, which PR5 also edits. Say whether PR5's live boxes run on PR4's tuned prompt.
3. `npm test` is never defined (PROJECT section 3 needs it).
4. No box checks that no personal path is committed (PR1).
5. `load-env.mjs` must not break a build with no git (Vercel). Add a test.
6. The `career_capital` check must cover all tracked non-test, non-docs files and allow only the loader module.
7. The eval does not say how it loads settings or which runner it uses.
8. Perf baselines in PR4 and PR6 do not compare like with like.
9. Smaller: PR5 bundles four changes; the "no technical skills" message has no stated language; local `x-forwarded-for` spoofing belongs under "Logged"; Vercel Preview needs the API key too; the plan's issue table misses the worktree `.env.local` row; the eval could also report non-tech requirements and nice-to-have labels.

## Cut or deferred

## Log

One line per event: plan approved, verdict for a PR, fix round opened, cut.

- 2026-12-08: intake complete, PROJECT.md written.
- 2026-12-08: PROJECT.md approved by the user.
- 2026-12-08: plan review 1 failed (2 blocking: live boxes outside the verify skill, eval matches "Yes" by unstable term text). New plan run requested.
