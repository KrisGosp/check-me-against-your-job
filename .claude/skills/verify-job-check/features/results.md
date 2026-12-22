# Results

A visitor pastes a job ad and sees each technical skill as "Yes", with every proving line, its category, and its level word, or as "Not on my list" with a friendly line. Nice-to-have skills carry a "Nice to have" label. Non-tech requirements do not appear. The results block carries `lang="en"` or `lang="bg"`. An ad without technical skills shows "This ad names no technical skills." [Languages and sample](./languages-and-sample.md) checks the exact labels, the level meanings and the friendly lines in both languages. Every check calls the AI once. The AI returns only terms, and code finds the lines.

## Sub-features

- `match`: each term shows its status, nice-to-have label, and lines with category and level word, "Yes" results first.
- `language`: a Bulgarian ad gives `lang="bg"`, any other ad `lang="en"`, and every term is copied from the ad.
- `injection`: an instruction inside the ad changes no status.
- `stray`: a term that the AI returns and the ad does not contain is not shown. This needs a server launched with `--ai stub --stray`.
- `no-skills`: an ad without technical skills gives an empty result and a message.
- `clear`: a new submit clears the old results while it runs.

## How to get to it (user POV)

- Open the page, paste the ad into `Job ad`, and choose `Check`. The results appear below the form.

## Driving it with drive.mjs

Preconditions:

- For the real AI, `ANTHROPIC_API_KEY` in the main checkout's `.env.local`. Never print it. With `launch.mjs --ai stub` no key is needed, and the stub's table has the five live ads and the ad without skills.
- A fresh server from `launch.mjs` and a passing `doctor.mjs`. One drive makes 5 checks (1 with `--case no-skills` or `--ad-file`), and a server allows 10 checks per hour.

- **Drive.** `node $S/drive.mjs --run <id> --feature results`. The driver takes the five live ads from `scripts/live-ads.mjs`. It submits each ad, waits up to 60 s for the response, and reads the results through `data-results`, `data-result` (`data-status`, `data-nice-to-have`), `data-term`, and `data-line` (`data-skill`, `data-category`, `data-level`).
- **Predicates**, one `check` each:
  - Every ad: HTTP 200 with a results block and no alert, and every term on the page is exact text from the ad.
  - Ad 1: `lang="en"`. "JavaScript (ES6+)" is Yes, Strong, under "Languages". The database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid). The third item is "Not on my list" and labelled nice-to-have. The four non-tech items are absent (three results). Every "Yes" is above every "Not on my list" in the DOM.
  - Ad 2: both terms are "Not on my list". Its response is held for 1.5 s, and the previous results must be gone meanwhile.
  - Ad 3: the required skill is "Not on my list" and nothing is "Yes". On a `--stray` server, two more: the stub's log shows that its answer for this ad held a term that is not in the ad, and the page shows the required skill and nothing else.
  - Ad 4: `lang="bg"`, and two results. Ad 5: `lang="en"`, and two results.
- **Proof.** `.verify/<id>/results-<timestamp>/`: `01-ad-1.png` to `05-ad-5.png`, `responses.json`, `aria.txt`, `result.md`.

### An ad without technical skills

`node $S/drive.mjs --run <id> --feature results --case no-skills` submits one made-up ad from `scripts/stub-answers.mjs` that asks for no technical skill (one AI call).

- **Predicates:** HTTP 200 with a results block and no alert. No result items. The block says only "This ad names no technical skills."
- **Proof.** `.verify/<id>/results-no-skills-<timestamp>/`: `01-ad-no-skills.png`, `responses.json`, `aria.txt`, `result.md`.

### One ad from a file

`node $S/drive.mjs --run <id> --feature results --ad-file <path> --source docs/career_capital.md` submits that one ad instead of the five (one AI call). It needs the real AI, because the ad is not in the stub's table. Both flags are required. A missing flag or an unreadable file fails the run and names the flag, not the path. The driver parses `--source` itself (`name<TAB>level` is a skill, a line with no level is a category heading, CRLF or LF), so the check does not lean on the app's own loader.

- **Predicates:** HTTP 200 with a results block and no alert. At least one result. Every "Yes" has at least one line, and every line matches a skill-list line by name, level and category. Every line's visible text contains its skill name.
- **Details, not gates:** the counts of "Yes" and "Not on my list", the skill-list names of the "Yes" lines, and how many terms are exact text of the ad.
- **Proof.** `.verify/<id>/results-<timestamp>/`: `01-ad-file.png`, `responses.json`, `aria.txt`, `result.md`, and `error.txt` if the page step threw.

## Gotchas

- Details in `result.md` and on stdout name skills from the skill list and counts, never ad text, terms or the ad's file name. Screenshots, `aria.txt`, `responses.json` and `error.txt` hold ad text, and stay in the ignored `.verify/`. With `--ad-file`, an error thrown while driving the page is reduced to its error name on stdout. Its full text goes to `error.txt`. A line name the skill list does not hold is counted, never printed.
- Keep a real ad outside this repo and pass its path. Never copy it in.
- The ad 1 predicates find items by splitting the ad on ", ". If that ad's wording in `scripts/live-ads.mjs` changes, update the driver.
- A pass on the stub AI proves that the page and the route show a correct answer correctly. It does not prove that the real AI gives that answer.
- `languages-and-sample.mjs` imports `submit`, `runCheck`, `first`, `noSkills` and the shared checks from `results.mjs`. Run both features after a change to one of them.
- If you change a live ad, change its answer in `scripts/stub-answers.mjs` too.
- Without `--stray`, the stub gives the correct answer for ad 3, so the run does not show what the app does with a made-up term. `result.md` then has no line for it.
- The real AI can vary between runs. Report every failing run. Tune the prompt for general rules only, never for one ad.
