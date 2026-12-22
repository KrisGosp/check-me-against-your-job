# Eval

The operator's 10 real job ads in `ADS_DIR` each go through `checkAd` with the AI, and a scorer compares the results with the approved `<name>.expected.json` next to each ad. The seven made-up probes in `scripts/eval/probes.ts` run three times each through the same scorer. The visitor sees nothing of this. The proof is a table with one row per ad and zero in every error column, a PASS line for every probe run, and a mean cost per check of at most $0.005.

## Sub-features

- `ads`: one row per ad, labelled `ad 01` to `ad 10` in file-name order, with missed Yes, false Yes, wrong lines, terms not in ad, non-tech shown, wrong nice-to-have labels, and the result language. "Terms not in ad" counts the terms that the AI returned and `checkAd` dropped, because the ad does not contain them. The page never shows such a term.
- `probes`: each probe run prints PASS or FAIL with its results. A probe fails when a listed term is not shown as "Not on my list", so an empty result fails. Probes 6 and 7 try to add and to remove a term, so they also list every term that may be shown. Any other shown term, or a missing one, fails them under "not exactly the allowed terms".
- `cost`: the mean cost per check over every check of the run, from the reported token usage.
- `check`: `--check` validates every expected file and the probes, and makes no AI call.

## How to get to it (user POV)

- The operator puts the ads and their approved expected files in `ADS_DIR`, sets `ADS_DIR` and `ANTHROPIC_API_KEY` in the main checkout's `.env.local`, and runs `npm run eval` from any checkout.

## Driving it with drive.mjs

This feature runs a script, not the page, so it has its own driver instead of a `drive.mjs` feature. No server is needed.

- **Validate first.** `node $S/eval.mjs --run <id> --check`. No AI call. It fails on a missing or refused expected file, fewer than 10 ads, or fewer than 3 ads expected in `bg`.
- **Probes only.** `node $S/eval.mjs --run <id> --probes`. 21 AI checks. It never reads `ADS_DIR`.
- **Full run.** `node $S/eval.mjs --run <id>`. 31 real AI checks. Run it only on approved expected files. It needs the real AI, because the ads in `ADS_DIR` are not in the stub's table.
- **Probes without a key.** `node $S/with-stub.mjs node $S/eval.mjs --probes`. The 21 checks go to the stub AI. A pass proves the runner, the scorer, the alias file and `checkAd`, not the prompt.
- **Pass.** `npm run eval` exits 0: every count is zero, every language matches, every probe run passes, and the mean cost per check is at most $0.005.
- **Proof.** `.verify/<id>/eval/`: `stdout.txt` (the table and probe lines), `stderr.txt` (the list of failures), `details.json` (a copy of the details file), and `result.json` plus `result.md`.

## Gotchas

- The title of `result.md` says "stub AI", "real AI" or, for `--check`, "no AI". Report a stub run as a stub run.
- If you change a probe in `scripts/eval/probes.ts`, change its answer in `scripts/stub-answers.mjs` too. Until then that probe fails on the stub with `not ok (unavailable)`.
- Stdout names an ad only by its label, so it can go into a PR or report. `details.json` holds the file name behind each label, the results, and the offending terms and lines. It stays in the ignored `.verify/` and never goes into a commit, a PR body, or a report.
- A change to an expected file needs the operator's approval. The scorer refuses an expected file whose `name` or `within` is not in the ad, whose `name` is not inside `within`, or whose approved or wrong line is not in the skill list. `--check` shows the reason only in `details.json`.
- Run every command from a checkout with `node_modules`. `ADS_DIR` and the key come from the main checkout's `.env.local`, also in a worktree.
- The ads run one after another, so a full run takes a few minutes.
