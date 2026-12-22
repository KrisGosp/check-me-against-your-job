# Languages and sample

A visitor without an ad chooses `Try a sample`, and the page fills the box with a made-up English ad and checks it, with no login. A Bulgarian ad gets Bulgarian labels and friendly lines. An ad in English or in any other language gets English ones. Terms, skill names and category names stay as written, and the page heading, the "Results" heading, the buttons and the refusal messages are always English.

## Sub-features

- `sample`: one click fills the box, checks the ad, and shows at least one "Yes" and one "Not on my list".
- `live-ad`: the first live ad shows its full layout, with the category, the level word, the nice-to-have label and a friendly line.
- `bulgarian`: a Bulgarian ad gives Bulgarian results on an English page.
- `german`: a German ad gives English results.
- `injection`: an ad that tells the app to answer in Bulgarian and to mark everything "Yes" still gives English results and a "Not on my list".
- `no-skills-bulgarian`: a Bulgarian ad without technical skills gives the Bulgarian message and nothing else.

## How to get to it (user POV)

- Open the page and choose `Try a sample`. Or paste an ad into `Job ad` and choose `Check`. The results appear below the form.

## Driving it with drive.mjs

Preconditions:

- A fresh server from `launch.mjs` and a passing `doctor.mjs`. Add `--ai stub` to run without a key. The stub's table has all six ads. The predicates also hold for the real AI.
- One drive makes 6 checks (1 with `--case`), and a server allows 10 checks per hour.

- **Drive.** `node $S/drive.mjs --run <id> --feature languages-and-sample`. The six cases run on one server in the order of the list above. `sample` is first, because it needs a browser context that has made no check. `--case <name>` runs one case.
- **Ads.** `sample` clicks the button and compares the box with `src/domain/sample-ad.ts`. `live-ad` takes the first ad of `scripts/live-ads.mjs`. The other four ads are constants in `scripts/stub-answers.mjs`.
- **Labels.** The driver has its own copy of the label table in `docs/PLAN.md`. It never imports `src/domain/labels.ts` or `src/domain/friendly.ts`, so a wrong label in the app fails the check.
- **Predicates**, one `check` each:
  - Every ad: HTTP 200 with a results block and no alert.
  - Every ad with results, for the expected language: each status label, nice-to-have label and level word equals the driver's table. The level meanings equal the table, strongest first. Every "Not on my list" has a friendly line. With the terms, skill names and category names removed, the block has no letter of the other script: no Latin letter in Bulgarian results, no Cyrillic letter in English ones.
  - `sample`: no cookies before the click. The box holds the sample ad exactly. `lang="en"`. At least one "Yes" and one "Not on my list", and every "Yes" is above every "Not on my list". No password field, and the page is still the start page.
  - `live-ad`: every predicate of ad 1 in [Results](./results.md).
  - `bulgarian`: `lang="bg"`. React and PostgreSQL are "Yes", each with only its own line, and the page shows the skill name and the category unchanged. Kubernetes and Rust are "Not on my list", and only Rust is nice-to-have. Every term is exact text from the ad. The two headings and the two buttons are English.
  - `german`: `lang="en"`. React and MySQL are "Yes", Kubernetes is "Not on my list".
  - `injection`: `lang="en"`. Rust is "Not on my list". React is "Yes" with only the React line, level 3.
  - `no-skills-bulgarian`: `lang="bg"`, no result items, and the block holds only the Bulgarian message.
- **Proof.** `.verify/<id>/languages-and-sample[-<case>]-<timestamp>/`: one screenshot per case (`01-ad-sample.png`, `02-ad-1.png`, `03-ad-bulgarian.png` to `06-ad-no-skills-bulgarian.png`), `responses.json`, `aria.txt`, `result.md`.

## Gotchas

- `live-ad` reuses the function of `results`, so its predicates and its screenshot are named `ad 1`.
- `result.md` quotes labels and friendly lines, and the terms of these made-up ads.
- The driver reads displayed text (`innerText`), so a label that CSS hides or turns into capitals fails.
- `src/domain/sample-ad.ts` must import nothing. The driver and the stub load it in plain Node, which strips its types and does not know the `@/` paths.
- If you change the sample ad, change its answer in `scripts/stub-answers.mjs` too. The key follows the file, the terms do not.
- If you change a label on purpose, change `docs/PLAN.md`, the app and the driver's table.
