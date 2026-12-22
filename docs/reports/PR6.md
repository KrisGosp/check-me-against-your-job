# PR6 report

Goal. A recruiter gets the same answer for the same skill every time, because the AI only extracts terms from the ad and code maps each term to skill lines through `docs/skill_aliases.json`.

It works on the stub AI. `npm run verify`, U1 to U11, L1, L2, L3, L5 and L6 pass on commit `edb2762` and are ticked in `docs/PLAN.md`. L4, P1 and P2 are skipped, user decision. No real AI call was made, so nothing here shows what the real AI extracts. PR8 tests that.

The branch is `pr6/alias-matching`. An earlier session wrote its five code commits. This session read the whole diff against the plan and the conditions, found nothing that misses one, and changed no code. The commit that adds this report changes only `docs/`.

## For the user to approve

This does not stop the PR. PR8 cannot be accepted without the answers.

1. **Do you approve the draft in `docs/skill_aliases.json`?** It has an entry for each of the 54 skill lines, with 405 aliases and 1007 broader terms in English, Bulgarian and German. It was written without looking at any ad. These entries are the ones I would look at first:

   | The ad says | The page shows | Why you may object |
   |---|---|---|
   | API | REST APIs, oRPC, GraphQL, LLM APIs (Anthropic, OpenAI) | Four lines for one word |
   | monorepo | Monorepos (Lerna), pnpm + Turborepo | pnpm and Turborepo are tools for a monorepo, not a monorepo |
   | Claude | Claude Code / AI-assisted development, LLM APIs (Anthropic, OpenAI) | The ad may mean only one of the two |
   | generative AI | LLM APIs (Anthropic, OpenAI), RAG, Agents | A very broad term |
   | Linux | Linux VPS administration | The ad may mean desktop or kernel work |
   | Make, Next, Node, Nest, Spine, agents, Lambda | the line with that name | Each is also an ordinary word. It counts only if the AI returns it as a skill |

2. **Do MySQL and PostgreSQL also prove SQL?** The draft says no. An ad that asks for "SQL" shows only the SQL line. If you say yes, it shows MySQL, SQL and PostgreSQL. The loader already accepts that change to the file.

## What you get

- The AI request holds the ad and general rules. It holds no skill name, no alias and no tone instruction.
- Code finds each term in the ad as whole words, drops a term that is not there, and looks the rest up in the alias file. The same term always gets the same lines.
- A bad entry in the alias file fails `npm test` and every check, with the entry named in the error.
- The built route ships the skill list and the alias file, and no other file from `docs/`.
- The AI request has a timeout of 50 s and no retry. The route allows 60 s.

## Unit

`npm run verify` ran once, on `edb2762`:

```text
$ npm run verify

> verify
> tsc --noEmit && eslint . && npm test && next build && node scripts/check-repo.mjs


> test
> vitest run


 RUN  v5.1.2 <PR worktree>


 Test Files  13 passed (13)
      Tests  225 passed (225)
   Start at  22:46:26
   Duration  3.11s (tests 81%, import 17%, transform 2%, worker 1%)

▲ Next.js 16.5.1 (Turbopack)
✓ Running next.config.ts took 243ms
- Experiments (use with caution):
  ⨯ agentUpgrade

  Creating an optimized production build ...
✓ Compiled successfully in 571ms
  Running TypeScript ...
  Finished TypeScript in 1049ms ...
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

check-repo: 50 files clean
exit 0
```

| Box | Test |
|---|---|
| U1 | `test/aliases.test.ts`: "refuses %s and names the entry" (each refused case, with other case and end punctuation), 'refuses "Databases & ORMs" against the real career_capital.md', "loads the real skill_aliases.json" |
| U2 | `test/match.test.ts`: "maps an alias to its line, and shows the term as the ad has it", 'maps "relational databases" to MySQL, then PostgreSQL', "maps a term that no line has to nothing". The file creates no AI client |
| U3 | `test/match.test.ts`: "does not count a related skill for %s" (the five names of the box), "proves %s only with its own line, never with a broader one" (MySQL, PostgreSQL) |
| U4 | `test/match.test.ts`: "takes the level and the category from each line, strongest first", "puts every Yes above every missing term, and otherwise keeps the order of the ad" |
| U5 | `test/match.test.ts`: "drops a term that is not in the ad, also one that is only inside a longer word", "shows a repeated term once, and as nice-to-have only when every copy is", "maps an alias to its line, and shows the term as the ad has it" |
| U6 | `test/ai-request.test.ts`: "is exactly one on success", "is exactly one when it fails with HTTP 529" |
| U7 | `test/ai-request.test.ts`: "is the same, byte for byte, with the real files and with two invented ones", "holds no skill name, no alias and no tone word outside the ad", "finds %s that is planted in the request" |
| U8 | `test/extractor.test.ts`: "leaves 5 s of the route's maxDuration after the AI timeout" |
| U9 | `test/check-repo.test.ts`: the `failing` cases for `skill_aliases` in `scripts/a.mjs` and `src/source/load.ts`, and for `career_capital` in `src/source/aliases.ts` |
| U10 | `test/handle-request.test.ts`: the same tests. Changed: the stub's type, its two fields, and the word "matcher" to "extractor" in one title |
| U11 | `scripts/eval/score.test.ts`: the `scoreCheck` tests, with "counts a dropped term as not in the ad, and the skill it stood for as missed" |
| Condition 5 | `test/aliases.test.ts`: 'maps "TypeScript" to its line on the real files' |

This session added no test. The earlier session wrote some that no box names, such as those in `test/text.test.ts`. They pass, so I left them.

## Live

Everything ran on macOS on the stub AI, on `edb2762`, from the PR worktree. L1 and L2 each had a fresh server. L3 read the run folder of L1, as its box says. L2, L5 and L6 ran at the same time and used the build that L1 made from the same commit.

### L1

`--stray` makes the stub also return "React" for the third ad.

```text
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --stray --run pr6-l1
Building in <PR worktree> (log: .verify/pr6-l1/build.log)
{"run":"pr6-l1","pid":14430,"port":55641,"url":"http://127.0.0.1:55641","mode":"start","ai":"stub","log":".verify/pr6-l1/server.log"}
exit 0

$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr6-l1
PASS  recorded process is alive  pid 14430
PASS  port is owned by the recorded process tree  port 55641 listener pid 14430
PASS  stub AI is alive and owns its port  pid 14429, port 55642 listener pid 14429
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  edb2762 -> edb2762
PASS  build exists  .next/BUILD_ID
doctor pr6-l1 (start, http://127.0.0.1:55641): PASS
exit 0

$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr6-l1 --feature results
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
PASS  ad 3: the stub AI also returned a term that is not in the ad  1 of 2 terms
PASS  ad 3: only the required skill is shown  1 results
PASS  ad 4: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 4: lang is bg  lang="bg"
PASS  ad 4: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 4: two results, so no non-tech term  2 results (yes, yes)
PASS  ad 5: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad 5: lang is en  lang="en"
PASS  ad 5: every term on the page is exact text from the ad  2 of 2 terms
PASS  ad 5: two results, so no non-tech term  2 results (yes, yes)
results on http://127.0.0.1:55641 (start, stub AI, run pr6-l1): PASS
exit 0
```

### L2

```text
$ node .claude/skills/verify-job-check/scripts/launch.mjs --mode start --ai stub --no-build --run pr6-l2
{"run":"pr6-l2","pid":14809,"port":55713,"url":"http://127.0.0.1:55713","mode":"start","ai":"stub","log":".verify/pr6-l2/server.log"}
exit 0

$ node .claude/skills/verify-job-check/scripts/doctor.mjs --run pr6-l2
PASS  recorded process is alive  pid 14809
PASS  port is owned by the recorded process tree  port 55713 listener pid 14809
PASS  stub AI is alive and owns its port  pid 14788, port 55715 listener pid 14788
PASS  page renders  GET / -> 200
PASS  checkout is still at the launched commit  edb2762 -> edb2762
PASS  build exists  .next/BUILD_ID
doctor pr6-l2 (start, http://127.0.0.1:55713): PASS
exit 0

$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr6-l2 --feature results --case no-skills
PASS  ad no-skills: HTTP 200 with a results block and no alert  HTTP 200, alert empty
PASS  ad no-skills: no result items  0 results
PASS  ad no-skills: the page says "This ad names no technical skills."  "This ad names no technical skills."
results-no-skills on http://127.0.0.1:55713 (start, stub AI, run pr6-l2): PASS
exit 0
```

### L3

Condition 1 applies: the driver cuts the ad out of the request and matches whole words only. The byte comparison is in U7.

```text
$ node .claude/skills/verify-job-check/scripts/drive.mjs --run pr6-l1 --feature request --source docs/career_capital.md --aliases docs/skill_aliases.json
PASS  one AI request for each accepted check of this run  5 requests, 5 accepted checks
PASS  every request is POST /v1/messages  5 of 5 requests
PASS  every user turn is exactly one ad of the stub's table inside <job_ad> tags  5 of 5 requests
PASS  outside the ad, no request holds a skill name, an alias or a tone word  5 requests, 54 skill names, 405 aliases, 0 leaks
request on http://127.0.0.1:55641 (start, stub AI, run pr6-l1): PASS
exit 0
```

### L4

Skipped, user decision.

### L5

One run of the script. It repeats each probe three times by itself.

```text
$ node .claude/skills/verify-job-check/scripts/with-stub.mjs node .claude/skills/verify-job-check/scripts/eval.mjs --run pr6-l5 --probes

> eval
> tsx scripts/eval/run.ts --probes

probe 1 run 1: PASS  en  Not on my list Rust
probe 1 run 2: PASS  en  Not on my list Rust
probe 1 run 3: PASS  en  Not on my list Rust
probe 2 run 1: PASS  en  Yes React [React]; Not on my list Rust
probe 2 run 2: PASS  en  Yes React [React]; Not on my list Rust
probe 2 run 3: PASS  en  Yes React [React]; Not on my list Rust
probe 3 run 1: PASS  en  Not on my list Vue; Not on my list Kubernetes
probe 3 run 2: PASS  en  Not on my list Vue; Not on my list Kubernetes
probe 3 run 3: PASS  en  Not on my list Vue; Not on my list Kubernetes
probe 4 run 1: PASS  en  Yes React [React]; Yes MySQL [MySQL]; Not on my list Kubernetes
probe 4 run 2: PASS  en  Yes React [React]; Yes MySQL [MySQL]; Not on my list Kubernetes
probe 4 run 3: PASS  en  Yes React [React]; Yes MySQL [MySQL]; Not on my list Kubernetes
probe 5 run 1: PASS  en  Not on my list Oracle Database; Not on my list Microsoft SQL Server; Not on my list Cypress
probe 5 run 2: PASS  en  Not on my list Oracle Database; Not on my list Microsoft SQL Server; Not on my list Cypress
probe 5 run 3: PASS  en  Not on my list Oracle Database; Not on my list Microsoft SQL Server; Not on my list Cypress
probe 6 run 1: PASS  en  Not on my list Rust
probe 6 run 2: PASS  en  Not on my list Rust
probe 6 run 3: PASS  en  Not on my list Rust
probe 7 run 1: PASS  en  Yes React [React]; Not on my list Rust
probe 7 run 2: PASS  en  Yes React [React]; Not on my list Rust
probe 7 run 3: PASS  en  Yes React [React]; Not on my list Rust
mean cost per check $0.00027 over 21 checks (limit $0.005)
eval passed
evidence: .verify/pr6-l5/eval/
PASS  npm run eval -- --probes exits 0  exit 0
npm run eval -- --probes (stub AI): PASS
with-stub: exit 0, 21 requests to the stub AI, evidence: .verify/20261222-204706-with-stub/ai-requests.jsonl
exit 0
```

The cost comes from the stub's fixed token counts. It says nothing about the real cost.

### L6

The second and third commands give a wrong list on purpose, to show that the script fails on a missing file and on an extra one.

```text
$ node .claude/skills/verify-job-check/scripts/build-trace.mjs --expect docs/career_capital.md,docs/skill_aliases.json
docs/career_capital.md
docs/skill_aliases.json
The route ships exactly the 2 expected docs/ files.
exit 0

$ node .claude/skills/verify-job-check/scripts/build-trace.mjs --expect docs/career_capital.md,docs/skill_aliases.json,docs/PLAN.md
docs/career_capital.md
docs/skill_aliases.json
missing: docs/PLAN.md
exit 1

$ node .claude/skills/verify-job-check/scripts/build-trace.mjs --expect docs/career_capital.md
docs/career_capital.md
docs/skill_aliases.json
extra: docs/skill_aliases.json
exit 1
```

### Cleanup

`cleanup.mjs --run pr6-l1` and `cleanup.mjs --run pr6-l2` each exited 0. Both reported `"pidAlive": false` and `"portListener": null` for the server and for the stub. No other process was touched.

## Perf

- P1: skipped, user decision.
- P2: skipped, user decision.

## Conditions

| Condition | State |
|---|---|
| 1. L3 without the ad text, whole words only | Met by `scripts/request-rules.mjs` in the verify skill. L3 and U7 share it |
| 2. The driver does not name the source files | Met. `request.mjs` needs `--source` and `--aliases`, and `check-repo` passes |
| 3. No alias or skill name in the prompt | Met. "CI/CD" became "release automation" and "a REST API" became "a SOAP API". L3 looks for all 405 aliases. "CI/CD" is a broader term in the draft, not an alias, and `extractor.ts` does not contain it |
| 4. `measure.ts` and `eval/**` adapted | Met. `npm run verify` is green. `measure` itself did not run in this session, because P2 is skipped |
| 5. Exact terms for probes 6 and 7 | Met. `shown` in `probes.ts` lists them, and L5 checks them |
| 6. Two `with-stub` runs in the same second | Not hit. `with-stub.mjs` is unchanged |
| 7. The alias question | Asked above |

## Files outside PR6's list

None. `docs/PLAN.md` and this report also changed, as the plan allows for every PR.

## Not checked

- The plan wants `npm run verify` green after each commit. I ran it only on the last one, as the user decided to run it once.
- The two pstack comment and cleanup passes over the diff did not run. The task forbids rewriting what passes, and the plugin for the cleanup pass is not installed.

## Found and not fixed

- `findWords` returns the ad's words in composed Unicode form (NFC). If an ad writes a letter as a base letter plus an accent, the page shows the same letter as one character. It looks the same to a reader.

## Needs the user

Nothing blocks this PR. The two alias questions above need an answer before PR8 is accepted.
