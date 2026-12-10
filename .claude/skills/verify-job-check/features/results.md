# Results

A visitor pastes a job ad and sees each technical skill as "Yes", with every proving line, its category, and its level word, or as "Not on my list". Nice-to-have skills carry a "Nice to have" label. Non-tech requirements do not appear. The results block carries `lang="en"` or `lang="bg"`. Every check calls the real AI.

## Sub-features

- `match`: each term shows its status, nice-to-have label, and lines with category and level word, "Yes" results first.
- `language`: a Bulgarian ad gives `lang="bg"`, any other ad `lang="en"`, and every term is copied from the ad.
- `injection`: an instruction inside the ad changes no status.
- `clear`: a new submit clears the old results while it runs.

## How to get to it (user POV)

- Open the page, paste the ad into `Job ad`, and choose `Check`. The results appear below the form.

## Driving it with drive.mjs

Preconditions:

- `ANTHROPIC_API_KEY` in the main checkout's `.env.local`. Never print it.
- A fresh server from `launch.mjs` and a passing `doctor.mjs`. One drive makes 5 checks, so run it at most twice per server (10 checks per hour).

- **Drive.** `node $S/drive.mjs --run <id> --feature results`. The driver reads the five PR3 `results` ads from `docs/PLAN.md` through `scripts/live-ads.mjs`, so no ad text lives in the skill. It submits each ad, waits up to 60 s for the response, and reads the results through `data-results`, `data-result` (`data-status`, `data-nice-to-have`), `data-term`, and `data-line` (`data-skill`, `data-category`, `data-level`).
- **Predicates**, one `check` each:
  - Every ad: HTTP 200 with results and no alert, and every term on the page is exact text from the ad.
  - Ad 1: `lang="en"`. "JavaScript (ES6+)" is Yes, Strong, under "Languages". The database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid). The third item is "Not on my list" and labelled nice-to-have. The four non-tech items are absent (three results). Every "Yes" is above every "Not on my list" in the DOM.
  - Ad 2: both terms are "Not on my list". Its response is held for 1.5 s, and the previous results must be gone meanwhile.
  - Ad 3: the required skill is "Not on my list" and nothing is "Yes".
  - Ad 4: `lang="bg"`, and two results. Ad 5: `lang="en"`, and two results.
- **Proof.** `.verify/<id>/results-<timestamp>/`: `01-ad-1.png` to `05-ad-5.png`, `responses.json`, `aria.txt`, `result.md`.

## Gotchas

- Details in `result.md` and on stdout name skills from the skill list and counts, never ad text or terms. Screenshots, `aria.txt` and `responses.json` hold ad text, and stay in the ignored `.verify/`.
- The ad 1 predicates find items by splitting the ad on ", ". If that ad's wording in `docs/PLAN.md` changes, update the driver.
- The model can vary between runs. Report every failing run. Tune the prompt for general rules only, never for one ad.
