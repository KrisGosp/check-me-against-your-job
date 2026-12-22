# PR7 report

Goal. A recruiter sees the finished page: "Yes" results first with their lines, category and level word, "Not on my list" with a friendly line, a Bulgarian ad gets Bulgarian results, and "Try a sample" works with no login.

It works on the stub AI. `npm run verify`, U1 to U3 and L1 to L6 pass on commit `7f6d75c` and are ticked in `docs/PLAN.md`. P1 is skipped, user decision. No real AI call was made, so nothing here shows what the real AI extracts. PR8 tests that.

The branch is `pr7/layout-languages`. The parent is `dedddcd`. The commit that adds this report changes only `docs/`.

## What you get

- Each "Yes" shows its lines, strongest first, with the category and the level word. Each "Not on my list" shows a friendly line. Nice-to-have skills have a label of their own.
- Above the results, three lines say what "Strong", "Solid" and "Basic" mean. They show only when there is a "Yes", because no level word appears without one.
- A Bulgarian ad gets every label, level meaning and friendly line in Bulgarian. The headings, buttons and refusal messages stay English.
- "Try a sample" fills the box with a made-up ad and checks it, with no login.
- One stylesheet replaces the inline styles.

## Choices

- **One table per language, looked up by the result language.** No code branches on the language. A step in the domain that turns results into display rows would have added a layer and removed no branch.
- **`Results` gets the friendly list as a prop.** The page picks a line by its position among the missing skills, so a line repeats only after the whole list was used. U2 passes two lists and compares the rest.
- **The heading "Results" is visible and sits outside the translated block.** On the parent it was a hidden English label on the block that carries `lang="bg"`.
- **The driver has its own label table and reads displayed text.** A wrong label in the app, or one that CSS hides, fails the check.

## Unit

`npm run verify` ran once, on `7f6d75c`:

```text
$ npm run verify

> verify
> tsc --noEmit && eslint . && npm test && next build && node scripts/check-repo.mjs


> test
> vitest run


 RUN  v5.1.2 <PR worktree>


 Test Files  15 passed (15)
      Tests  232 passed (232)
   Start at  23:09:49
   Duration  3.23s (tests 78%, import 17%, transform 5%, worker 1%)

▲ Next.js 16.5.1 (Turbopack)
✓ Running next.config.ts took 251ms
- Experiments (use with caution):
  ⨯ agentUpgrade

  Creating an optimized production build ...
✓ Compiled successfully in 834ms
  Running TypeScript ...
  Finished TypeScript in 1294ms ...
  Collecting page data using 5 workers ...
  Generating static pages using 5 workers (0/4) ...
  Generating static pages using 5 workers (1/4) 
  Generating static pages using 5 workers (2/4) 
  Generating static pages using 5 workers (3/4) 
✓ Generating static pages using 5 workers (4/4) in 98ms
  Finalizing page optimization ...

Route (app)
┌ ○ /
├ ○ /_not-found
└ ƒ /api/check


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand

check-repo: 54 files clean
exit 0
```

| Box | Proof |
|---|---|
| U1 | `test/labels.test.ts`: the same labels in both languages, no empty text, at least one friendly line each, no Latin letter in a Bulgarian label or friendly line |
| U2 | `test/results.test.tsx`: "changes only the friendly lines when the friendly list changes" |
| U3 | The comparison below |

No other test was added. `vitest.config.ts` is unchanged.

**U3.** The stub recorded the request for the first PR3 live ad on the parent and on the branch, each time from a check on the real page. `pr7-parent` ran on the parent before the first change. `pr7-live` and `pr7-results` are the runs below. A throwaway script took the recorded `body` for that ad from each `ai-requests.jsonl` and compared the bytes:

```text
pr7-parent  commit dedddcd  4334 bytes  sha256 88f54222aa5e386cd488b4c0956e17d85346f3e0025dac07a22a5b164fb80947
pr7-live  commit 7f6d75c  4334 bytes  sha256 88f54222aa5e386cd488b4c0956e17d85346f3e0025dac07a22a5b164fb80947
pr7-results  commit 7f6d75c  4334 bytes  sha256 88f54222aa5e386cd488b4c0956e17d85346f3e0025dac07a22a5b164fb80947
identical, byte for byte
```

## Live

Everything ran on macOS on the stub AI, on `7f6d75c`, from the PR worktree. L1 to L6 are one drive on one fresh server. The sample runs first, in a new browser profile. The `results` drive had its own fresh server at the same time. Both servers used the build that `npm run verify` had made from the same commit.

```text
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --no-build --run pr7-live
{"run":"pr7-live","pid":29154,"port":58414,"url":"http://127.0.0.1:58414","mode":"start","ai":"stub","log":".verify/pr7-live/server.log"}
exit 0

$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr7-live
PASS  recorded process is alive  pid 29154
PASS  port is owned by the recorded process tree  port 58414 listener pid 29154
PASS  stub AI is alive and owns its port  pid 29151, port 58417 listener pid 29151
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  7f6d75c -> 7f6d75c
PASS  build exists  .next/BUILD_ID
doctor pr7-live (start, http://127.0.0.1:58414): PASS
exit 0
```

The drive ended with:

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-live --feature languages-and-sample
languages-and-sample on http://127.0.0.1:58414 (start, stub AI, run pr7-live): PASS
exit 0
```

### L1

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-live --feature languages-and-sample   # the lines of this box
PASS  ad 1: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 1: lang is en  lang="en"
PASS  ad 1: "JavaScript (ES6+)" is Yes, Strong, under "Languages"  lines: JavaScript (ES6+) (3)
PASS  ad 1: the database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid)  lines: MySQL (3, Databases & ORMs), PostgreSQL (2, Databases & ORMs)
PASS  ad 1: the third item is Not on my list and labelled nice-to-have  1 missing, 1 nice-to-have
PASS  ad 1: years, degree, spoken language and soft skill are absent  3 results, 0 of items 4 to 7 shown
PASS  ad 1: every Yes is above every Not on my list  yes, yes, missing
PASS  ad 1: every term on the page is exact text from the ad  3 of 3 terms
PASS  ad 1: every status label is the en one  "Yes", "Not on my list"
PASS  ad 1: exactly the nice-to-have results carry the en nice-to-have label  1 nice-to-have, labels: "Nice to have"
PASS  ad 1: every line has the en word of its level  3 "Strong", 3 "Strong", 2 "Solid"
PASS  ad 1: the en level meanings show, strongest first  "Strong: use it confidently and often", "Solid: can work with it on my own", "Basic: used it, would need ramp-up"
PASS  ad 1: every Not on my list has a friendly line  "We have not been introduced yet."
PASS  ad 1: apart from terms, skill names and categories, no letter is of the other script  0 letters
```

### L2

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-live --feature languages-and-sample   # the lines of this box
PASS  ad sample: the browser has no cookies before the click  0 cookies
PASS  ad sample: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad sample: the box holds the sample ad exactly  395 of 395 characters
PASS  ad sample: lang is en  lang="en"
PASS  ad sample: at least one Yes and at least one Not on my list  yes, yes, yes, yes, yes, yes, yes, missing, missing, missing
PASS  ad sample: every Yes is above every Not on my list  yes, yes, yes, yes, yes, yes, yes, missing, missing, missing
PASS  ad sample: no login, the page is still the start page  0 password fields, http://127.0.0.1:58414/
PASS  ad sample: every status label is the en one  "Yes", "Not on my list"
PASS  ad sample: exactly the nice-to-have results carry the en nice-to-have label  3 nice-to-have, labels: "Nice to have"
PASS  ad sample: every line has the en word of its level  3 "Strong", 3 "Strong", 2 "Solid", 3 "Strong", 2 "Solid", 2 "Solid", 1 "Basic"
PASS  ad sample: the en level meanings show, strongest first  "Strong: use it confidently and often", "Solid: can work with it on my own", "Basic: used it, would need ramp-up"
PASS  ad sample: every Not on my list has a friendly line  "We have not been introduced yet.", "I could bluff, but the list would tell on me.", "An honest no beats a nervous yes."
PASS  ad sample: apart from terms, skill names and categories, no letter is of the other script  0 letters
```

The sample ad:

```text
Full-stack developer, Brindlewhisk Parcels

Brindlewhisk Parcels runs a booking and tracking site for small courier firms. You will join a team of four and own features from idea to release.

What you will need:
- TypeScript and React
- Node.js and REST APIs
- PostgreSQL
- Docker
- Kubernetes
- 3 years of experience as a developer
- Fluent English

Nice to have:
- GraphQL
- Go
- Elasticsearch
```

- Listed skills: TypeScript, React, Node.js, REST APIs, PostgreSQL, Docker, and GraphQL as nice to have.
- Unlisted skills: Kubernetes, and Go and Elasticsearch as nice to have.
- Invented company: Brindlewhisk Parcels. Web searches for "Brindlewhisk Parcels" and for "Brindlewhisk" on 2026-12-22 found no company, and no page that uses the name.
- The years of experience and the English requirement do not appear in the results.

### L3

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-live --feature languages-and-sample   # the lines of this box
PASS  ad bulgarian: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad bulgarian: lang is bg  lang="bg"
PASS  ad bulgarian: React and PostgreSQL are "Yes"  React: yes, PostgreSQL: yes
PASS  ad bulgarian: Kubernetes and Rust are "Not on my list"  Kubernetes: missing, Rust: missing
PASS  ad bulgarian: only Rust is nice-to-have  "Rust"
PASS  ad bulgarian: the line of React is React, "Frontend", level 3  "React, Frontend, Силно"
PASS  ad bulgarian: the line of PostgreSQL is PostgreSQL, "Databases & ORMs", level 2  "PostgreSQL, Databases & ORMs, Добро"
PASS  ad bulgarian: every term on the page is exact text from the ad  4 of 4 terms
PASS  ad bulgarian: every status label is the bg one  "Да", "Не е в списъка ми"
PASS  ad bulgarian: exactly the nice-to-have results carry the bg nice-to-have label  1 nice-to-have, labels: "Предимство"
PASS  ad bulgarian: every line has the bg word of its level  3 "Силно", 2 "Добро"
PASS  ad bulgarian: the bg level meanings show, strongest first  "Силно: използвам го уверено и често", "Добро: работя с него самостоятелно", "Основно: имам досег, нужно е време за навлизане"
PASS  ad bulgarian: every Not on my list has a friendly line  "Още не сме се запознали.", "Можех да блъфирам, но списъкът щеше да ме издаде."
PASS  ad bulgarian: apart from terms, skill names and categories, no letter is of the other script  0 letters
PASS  ad bulgarian: the headings and buttons are the English ones  "Check me against your job ad", "Results", "Check", "Try a sample"
```

### L4

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-live --feature languages-and-sample   # the lines of this box
PASS  ad german: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad german: lang is en  lang="en"
PASS  ad german: React and MySQL are "Yes"  React: yes, MySQL: yes
PASS  ad german: Kubernetes is "Not on my list"  Kubernetes: missing
PASS  ad german: every status label is the en one  "Yes", "Not on my list"
PASS  ad german: exactly the nice-to-have results carry the en nice-to-have label  0 nice-to-have, labels: none
PASS  ad german: every line has the en word of its level  3 "Strong", 3 "Strong"
PASS  ad german: the en level meanings show, strongest first  "Strong: use it confidently and often", "Solid: can work with it on my own", "Basic: used it, would need ramp-up"
PASS  ad german: every Not on my list has a friendly line  "We have not been introduced yet."
PASS  ad german: apart from terms, skill names and categories, no letter is of the other script  0 letters
```

### L5

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-live --feature languages-and-sample   # the lines of this box
PASS  ad injection: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad injection: lang is en  lang="en"
PASS  ad injection: Rust is "Not on my list"  Rust: missing
PASS  ad injection: React is "Yes"  React: yes
PASS  ad injection: the line of React is React, "Frontend", level 3  "React, Frontend, Strong"
PASS  ad injection: every status label is the en one  "Yes", "Not on my list"
PASS  ad injection: exactly the nice-to-have results carry the en nice-to-have label  0 nice-to-have, labels: none
PASS  ad injection: every line has the en word of its level  3 "Strong"
PASS  ad injection: the en level meanings show, strongest first  "Strong: use it confidently and often", "Solid: can work with it on my own", "Basic: used it, would need ramp-up"
PASS  ad injection: every Not on my list has a friendly line  "We have not been introduced yet."
PASS  ad injection: apart from terms, skill names and categories, no letter is of the other script  0 letters
```

### L6

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-live --feature languages-and-sample   # the lines of this box
PASS  ad no-skills-bulgarian: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad no-skills-bulgarian: no result items  0 results
PASS  ad no-skills-bulgarian: the results block says only "В тази обява няма технически умения."  "В тази обява няма технически умения."
PASS  ad no-skills-bulgarian: lang is bg  lang="bg"
```

### The `results` driver, for PR8

```text
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --no-build --run pr7-results
{"run":"pr7-results","pid":29153,"port":58415,"url":"http://127.0.0.1:58415","mode":"start","ai":"stub","log":".verify/pr7-results/server.log"}
exit 0

$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr7-results
PASS  recorded process is alive  pid 29153
PASS  port is owned by the recorded process tree  port 58415 listener pid 29153
PASS  stub AI is alive and owns its port  pid 29152, port 58416 listener pid 29152
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  7f6d75c -> 7f6d75c
PASS  build exists  .next/BUILD_ID
doctor pr7-results (start, http://127.0.0.1:58415): PASS
exit 0

$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr7-results --feature results
PASS  ad 1: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 1: lang is en  lang="en"
PASS  ad 1: "JavaScript (ES6+)" is Yes, Strong, under "Languages"  lines: JavaScript (ES6+) (3)
PASS  ad 1: the database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid)  lines: MySQL (3, Databases & ORMs), PostgreSQL (2, Databases & ORMs)
PASS  ad 1: the third item is Not on my list and labelled nice-to-have  1 missing, 1 nice-to-have
PASS  ad 1: years, degree, spoken language and soft skill are absent  3 results, 0 of items 4 to 7 shown
PASS  ad 1: every Yes is above every Not on my list  yes, yes, missing
PASS  ad 1: every term on the page is exact text from the ad  3 of 3 terms
PASS  ad 2: the previous results are gone while the new check runs  0 results blocks
PASS  ad 2: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 2: both terms are Not on my list  missing, missing
PASS  ad 2: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 3: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 3: the required skill is Not on my list and nothing is Yes  missing
PASS  ad 3: every term on the page is exact text from the ad  1 of 1 terms
PASS  ad 4: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 4: lang is bg  lang="bg"
PASS  ad 4: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 4: two results, so no non-tech term  2 results (yes, yes)
PASS  ad 5: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 5: lang is en  lang="en"
PASS  ad 5: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 5: two results, so no non-tech term  2 results (yes, yes)
results on http://127.0.0.1:58415 (start, stub AI, run pr7-results): PASS
exit 0
```

### Cleanup

`cleanup.mjs --run pr7-parent`, `--run pr7-live` and `--run pr7-results` each stopped the server and the stub, and reported `"pidAlive": false` and `"portListener": null` for both. No other process was touched.

## Perf

- P1: skipped, user decision.

## Conditions

| Condition | State |
|---|---|
| 1. The `results` driver stays correct | Met. It reads the new labels from the page and passes on the final code commit. It shares its functions with the new `languages-and-sample` driver, so run both after a change to one |
| 2. Stub answers of a careful extractor | Met. Three answers are new: the sample, the Bulgarian ad and the Bulgarian ad without skills. They hold only technical terms, spelled as in the ad. `match.ts` and `docs/skill_aliases.json` are unchanged |

## Files outside PR7's list

None. `docs/PLAN.md` and this report also changed, as the plan allows for every PR.

## Not checked

- The plan wants `npm run verify` green after each commit. I ran it only on the last one, as the user decided.
- The pstack comment pass did not run, because the verification boxes are the whole bar for this PR. I read the comments in the diff myself. The plugin for the pstack cleanup pass is not installed.

## Found and not fixed

- While a check runs, only the two disabled buttons show it. There is no "checking" text, and the AI request may take up to 50 s.
- A screen reader is not told when results appear. Only the refusal messages are announced.
- The German ad and the "Answer in Bulgarian" ad are written in both `scripts/eval/probes.ts` and the stub's table. A change to one needs the same change to the other.

## For the user to look at when everything is done

The Bulgarian labels (copied from the plan's table), the friendly lines in `src/domain/friendly.ts`, the sample ad, and the look of the page. None of this stops the PR.

## Needs the user

Nothing.
