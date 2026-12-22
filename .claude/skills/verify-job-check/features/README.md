# Job-check verification map

This folder is the maintained source for verifying what a visitor can do on the job-check page. Read this index before you drive the app, then use the feature file as the recipe. Each `<name>.md` has a driver `<name>.mjs` that `scripts/drive.mjs --feature <name>` runs.

## Baseline preconditions

- A fresh server from `scripts/launch.mjs` for each run. The rate limit lives in server memory, so a reused server carries earlier checks.
- `scripts/doctor.mjs` passes for that run.
- The real AI needs `ANTHROPIC_API_KEY` in the main checkout's `.env.local`. `launch.mjs --ai stub` needs no key. See "Stub AI" in `../SKILL.md`.
- An installed Chrome or Edge. `playwright-core` drives it and downloads nothing.
- Never drive a server this run did not start.

## Driving conventions

- Start every recipe from a freshly loaded page.
- Use the accessible names: the `Job ad` textbox, the `Check` and `Try a sample` buttons, and the `alert` inside the form. Read results through the `data-` attributes that `../SKILL.md` lists under "Drive".
- Use made-up ad text only. No real ad, company, or ad name goes into a command, a script, or evidence. The `results` feature reads the five made-up ads in `scripts/live-ads.mjs`, the made-up ad without skills in `scripts/stub-answers.mjs`, or one real ad from `--ad-file` outside the repo, and never prints ad text. The `languages-and-sample` feature reads only made-up ads: the sample ad, the first live ad, and four ads in `scripts/stub-answers.mjs`. Screenshots and responses stay in the ignored `.verify/`. The `eval` feature reads the real ads in `ADS_DIR`, prints them only as `ad 01` to `ad 10`, and keeps their file names and terms in the ignored `.verify/`.
- Each check in a recipe is one `check(...)` predicate in the driver, so `result.md` lists it as PASS or FAIL.

## Proof and skip reporting

- Capture the action and the resulting state: a screenshot after each action, the ARIA snapshot of the final page, and the `/api/check` status and body.
- Settings proof reads `server.log` in the run folder, because a value the server loaded is visible only there.
- Say which AI answered. A pass on the stub AI proves the code, not what the real AI extracts from an ad. The full `eval` and `results --ad-file` need the real AI.
- Report a box you could not run with the command you tried and the precondition that was missing. Do not count a box as passed through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph about the visible behavior, then four H2 sections in this order: `Sub-features`, `How to get to it (user POV)`, `Driving it with drive.mjs`, `Gotchas`.

## Features

- [Input limits](./limits.md) covers the length refusal and the hourly rate refusal, and on the stub AI the number of AI requests.
- [Settings](./settings.md) covers a worktree server reading the main checkout's `.env.local`.
- [Results](./results.md) covers the checked results for the five live ads in `scripts/live-ads.mjs`, for an ad without technical skills, or for one ad from a file.
- [Languages and sample](./languages-and-sample.md) covers "Try a sample", and the labels, level meanings and friendly lines in the language of the ad.
- [Request](./request.md) covers what the app sent to the AI in the earlier drives of a stub run: one request per check, and nothing about the person's skills in it.
- [Stub](./stub.md) covers the stub AI refusing an ad that is not in its table.
- [Build trace](./build-trace.md) covers the skill list and the alias file shipping with the built route, and no other file from `docs/`. It reads a build output through `scripts/build-trace.mjs`, not the page.
- [Eval](./eval.md) covers the scored run over the real ads in `ADS_DIR` and the made-up probes. It runs `npm run eval` through `scripts/eval.mjs`, not the page.
