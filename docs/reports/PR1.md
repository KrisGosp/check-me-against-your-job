# PR1 report

Goal. A foundation where `npm run verify` enforces the folder boundaries and repo rules.

PR1 is done on the local branch `pr1/foundation`. All 21 PR1 boxes in `docs/PLAN.md` are ticked. The branch is not pushed and no PR is open. `gh` is not installed, and the repo is public, so publishing is your call.

## What you get

- `npm run verify` runs the type check, ESLint, the 89 tests, and `check-repo`.
- One table in `eslint.config.mjs` says what each `src/` folder may import. Every other import is an error.
- `check-repo` fails on an unignored `.env.local`, on the skill file's name outside `src/source/load.ts`, and on an absolute personal path.
- `scripts/load-env.mjs` loads the main checkout's `.env.local`, also from a worktree.

## Your three corrections

| Correction | Result |
|------------|--------|
| URLs pass the personal-path check | `http://localhost:3000` has a unit case. Web URLs with `/home/` or `/Users/` in them pass too. A `file:` URL to a personal path fails. |
| `..` ban only under `src/` | A script that imports `../load-env.mjs` lints clean. |
| `@/` alias in `vitest.config.ts` | A test imports `@/domain/types` at run time. The subagent broke the alias on purpose and saw the suite fail. |

## Evidence

I ran these at commit `b828396`, in a new worktree unless the row says otherwise.

| Box | Result |
|-----|--------|
| `npm ci && npm run verify` | exit 0, 89 tests passed, `check-repo: 14 files clean` |
| Same in a fresh local clone | exit 0 |
| `import "node:fs"` in `src/domain/types.ts` | exit 1, ESLint named the file |
| Skill file's name in `src/server/probe.ts` | exit 1, `check-repo` named the file |
| Made-up home path in `scripts/probe.mjs` | exit 1, `check-repo` named the file |
| Variable from the main checkout's `.env.local` | printed `from-main-checkout`. I created the file for this box and removed it. |
| First commit `9f9dadd` alone | exit 0, 60 tests passed |

Perf passes. The median of three runs is 14.0 s against a limit of 60 s, with a range of 13.9 to 16.0 s. Vitest took 8 to 10 s of each run. All three runs exited 0 with 89 tests.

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

Push the branch and open the PR.

	git push -u origin pr1/foundation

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

- One Opus subagent wrote the code at medium effort. A second fixed the path check at low effort. I ran the live and perf boxes myself.
- Throughput checkpoint. The branch came first. The work had no independent streams, because the lint config, scripts, and tests share `package.json`. Only one agent wrote to the checkout at a time. One builder was the smallest safe split.
- The comment review deleted 25 comments. I restored the 4 in `types.ts`, which the plan specifies. I declined its 12 reshape suggestions.
- Skipped `architect`, because the approved plan fixes the types and folders. Skipped `interrogate`, because no design point was in dispute.
- Skipped in Claude Code: `/deslop` and `control-cli`. The `cursor-team-kit` plugin is not installed.

Principles that changed a choice.

- Prove It Works. I ran the real `check-repo` on probe strings, which confirmed the three path holes.
- Model the Domain. The folder rules and the repo rules are tables, not branches.
- Laziness Protocol. I declined the reshapes, because tests already cover the lint and path behavior.
- Separate Before Serializing Shared State. The fix and the comment review ran one after the other.
