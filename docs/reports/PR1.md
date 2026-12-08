# PR1 report

Goal. A foundation where `npm run verify` enforces the folder boundaries and repo rules.

Fix round 1 adds the command output behind the pass claims. I reran the five live boxes and the perf box, and all pass. No code, test, config, or plan file changed.

PR1 is on `origin/pr1/foundation` at `ab23587`. All 21 PR1 boxes in `docs/PLAN.md` are ticked. No PR is open, because `origin` lists no `refs/pull/` ref.

## What you get

- `npm run verify` runs the type check, ESLint, the 89 tests, and `check-repo`.
- One table in `eslint.config.mjs` says what each `src/` folder may import. Every other import is an error.
- `check-repo` fails on an unignored `.env.local`, on the skill file's name outside `src/source/load.ts`, and on an absolute personal path.
- `scripts/load-env.mjs` loads the main checkout's `.env.local`, also from a worktree.

## Your three corrections

These results are from the first round. I did not rerun them as separate checks.

| Correction | Result |
|------------|--------|
| URLs pass the personal-path check | `http://localhost:3000` has a unit case. Web URLs with `/home/` or `/Users/` in them pass too. A `file:` URL to a personal path fails. |
| `..` ban only under `src/` | A script that imports `../load-env.mjs` lints clean. |
| `@/` alias in `vitest.config.ts` | A test imports `@/domain/types` at run time. The subagent broke the alias on purpose and saw the suite fail. |

## Evidence

I ran everything in this section in fix round 1, at commit `ab23587`. The commits after `b828396` change only `docs/`. The live and perf boxes ran in a new worktree. Each block shows the command, the last lines of its output, and the exit code. `<repo>`, `<worktree>`, and `<clone>` replace local folder paths.

### Live 1: new worktree

```text
$ npm ci && npm run verify

 Test Files  3 passed (3)
      Tests  89 passed (89)
   Start at  18:02:12
   Duration  8.43s (tests 95%, import 4%, transform 1%)

check-repo: 14 files clean
exit 0
```

### Live 2: `node:fs` in `src/domain`

```text
$ printf '\nimport "node:fs";\n' >>src/domain/types.ts
$ npm run verify

<worktree>\src\domain\types.ts
  25:1  error  'node:fs' import is restricted from being used by a pattern. src/domain may import only ./…, @/domain  no-restricted-imports

✖ 1 problem (1 error, 0 warnings)

exit 1
$ git checkout -- src/domain/types.ts
```

### Live 3: skill file's name in `src/server`

```text
$ echo 'export const probe = "career_capital.md";' >src/server/probe.ts
$ npm run verify

 Test Files  3 passed (3)
      Tests  89 passed (89)
   Start at  18:02:32
   Duration  8.63s (tests 97%, import 3%)

check-repo failed:
  src/server/probe.ts: names career_capital
exit 1
$ rm src/server/probe.ts
```

### Live 4: made-up home path in `scripts`

```text
$ echo 'export const probe = "/home/someone/project";' >scripts/probe.mjs
$ npm run verify

 Test Files  3 passed (3)
      Tests  89 passed (89)
   Start at  18:02:47
   Duration  8.26s (tests 97%, import 3%)

check-repo failed:
  scripts/probe.mjs: holds an absolute personal path
exit 1
$ rm scripts/probe.mjs
```

### Live 5: variable from the main checkout's `.env.local`

The main checkout had no `.env.local`. I read the variable once without the file, created the file, read it again, and removed the file. The worktree had no `.env.local` of its own.

```text
$ node --input-type=module -e 'await import("./scripts/load-env.mjs"); console.log(process.env.PR1_PROBE)'
undefined
exit 0

$ echo 'PR1_PROBE=from-main-checkout' ><repo>/.env.local
$ test ! -e .env.local && node --input-type=module -e 'await import("./scripts/load-env.mjs"); console.log(process.env.PR1_PROBE)'
from-main-checkout
exit 0
$ rm <repo>/.env.local
```

After the five boxes, `git status --porcelain` in the worktree printed nothing.

### Perf: wall time of `npm run verify`

I ran this command three times in Git Bash, after I removed the probes.

```sh
TIMEFORMAT="real %R s"; time npm run verify
```

| Run | Wall time | Vitest duration | Tests | `check-repo` | Exit |
|-----|-----------|-----------------|-------|--------------|------|
| 1 | 15.026 s | 8.52 s | 89 passed | 14 files clean | 0 |
| 2 | 14.066 s | 8.43 s | 89 passed | 14 files clean | 0 |
| 3 | 14.866 s | 8.52 s | 89 passed | 14 files clean | 0 |

Perf passes. The median is 14.866 s against a limit of 60 s. Vitest is the largest part of each run. The machine has 14 logical processors and showed 13% CPU load before the runs.

### Fresh clone and first commit

These two are not live boxes. The first report claimed them, so I reran them. The clone came from `origin`.

```text
$ git clone --branch pr1/foundation <origin url> <clone>    # HEAD ab23587
$ npm ci && npm run verify

 Test Files  3 passed (3)
      Tests  89 passed (89)
   Start at  18:04:28
   Duration  8.71s (tests 95%, import 4%)

check-repo: 14 files clean
exit 0
```

```text
$ git checkout --detach 9f9dadd
$ npm ci && npm run verify

 Test Files  1 passed (1)
      Tests  60 passed (60)
   Start at  18:05:26
   Duration  6.93s (tests 90%, import 9%, transform 1%)

exit 0
```

## What differs from the plan

- `check-repo` flags `/Users/` and `/home/` only where a path starts, including the Git Bash and WSL forms. The plan says any file that contains them. The plain rule would fail a later `src/app/home/` folder. You accepted this change.
- ESLint also rejects `require()`, `import = require()`, `import()` inside a type, and `process.getBuiltinModule()`. A file under `src/` outside the six folders may import nothing.
- An allowed name also allows its subpaths. `node:fs` allows `node:fs/promises`, and `react` does not allow `react-dom`.
- `package.json` has `"type": "module"` and `@types/node`.

My review of the first version found that `/c/Users/…`, `/mnt/c/Users/…`, and `C://Users/…` passed `check-repo`. All three fail now and have unit cases.

## For PR2

- Add `react` and `react-dom` to `package.json`. Today they are only in the lock file, as peers of `next`.
- `check-repo` reads untracked files. A stray log with a personal path fails `verify`, so `.verify/` must be in `.gitignore`.
- `npm ci` warns that ESLint 9 is no longer supported. The pin stays, for the reason in the plan.

## Open for you

Commit and push this report. I did not commit or push it.

	git add docs/reports/PR1.md
	git commit -m "docs: add the command output to the PR1 report"
	git push

Then open <https://github.com/KrisGosp/check-me-against-your-job/compare/main...pr1/foundation?expand=1> and paste the title and body below.

Title: `build: add folder boundary lint, repo checks, and npm run verify`

````markdown
## Why
Later PRs need `npm run verify` to enforce the folder boundaries and repo rules.

## What changed
- One table in `eslint.config.mjs` lists what each `src/` folder may import.
- `scripts/check-repo.mjs` rejects an unignored `.env.local`, the skill file's name outside its loader, and personal paths.
- `scripts/load-env.mjs` loads `.env.local` from the main checkout.
- Core types in `src/domain/types.ts`.

## Scope
No page, route, or AI call.

## Tradeoffs
`/Users/` and `/home/` count only where a path starts, so a folder named `home` in the app passes.

## Blast Radius
New files, plus two lines in `.gitignore`.

## Verification
`npm ci && npm run verify` exits 0 in a new worktree and in a fresh clone.

	Test Files  3 passed (3)
	     Tests  89 passed (89)
	check-repo: 14 files clean

Logged, not fixed: lint does not reject `module.require()` or `globalThis.require()`.
````

## How the work ran

First round:

- One Opus subagent wrote the code at medium effort. A second fixed the path check at low effort. I ran the live and perf boxes myself.
- Throughput checkpoint. The branch came first. The work had no independent streams, because the lint config, scripts, and tests share `package.json`. Only one agent wrote to the checkout at a time. One builder was the smallest safe split.
- The comment review deleted 25 comments. I restored the 4 in `types.ts`, which the plan specifies. I declined its 12 reshape suggestions.
- Skipped `architect`, because the approved plan fixes the types and folders. Skipped `interrogate`, because no design point was in dispute.
- Skipped in Claude Code: `/deslop` and `control-cli`. The `cursor-team-kit` plugin is not installed.

Fix round 1:

- I started no subagent. The fix rules out code changes, so there was no coding to delegate.
- One scratch script ran the boxes and logged their output. The blocks above come from those logs.
- The Prove It Works principle is why each block comes from a new run, and why Live 5 first reads the variable without the file.
