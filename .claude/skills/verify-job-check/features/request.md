# Request

The app sends the AI one request per check. It holds the ad and the app's own instructions, and nothing about the person: no skill name, no alias, and no tone instruction. The visitor sees nothing of this. The proof is the stub AI's request log of the earlier drives.

## Sub-features

- `one-per-check`: the log has exactly one request for each check that reached the AI.
- `shape`: each request is `POST /v1/messages`, and its only user turn is one ad of the stub's table between `<job_ad>` tags.
- `no-leak`: with that ad cut out, no skill name, no alias and no tone word is left in the request as a whole word.

## How to get to it (user POV)

- A visitor's check sends the request. The visitor never sees it.

## Driving it with drive.mjs

Preconditions:

- A server from `launch.mjs --ai stub` (start mode, dev acceptable), with or without `--stray`. On a real AI run the driver fails and names the flag.
- At least one drive on that server that made checks, for example `results` or `limits`.

- **Drive.** `node $S/drive.mjs --run <id> --feature request --source docs/career_capital.md --aliases docs/skill_aliases.json`. Both flags are required. The driver submits nothing and uses none of the 10 checks per hour.
- **One per check.** The driver counts the `/api/check` responses with status 200 or 503 in every `responses.json` of the run folder. Those are the checks that reached the AI. Pass: the count is above 0, and `ai-requests.jsonl` has the same number of lines.
- **Shape.** Pass: every line is `POST /v1/messages`, and every user turn is exactly `<job_ad>`, a line break, the ad, a line break, `</job_ad>`.
- **No leak.** `scripts/request-rules.mjs` holds the rule, and `npm test` applies the same one. Pass: 0 leaks. `result.md` gives the number of requests, skill names and aliases, and names each leak.
- **Proof.** `.verify/<id>/request-<timestamp>/result.md`, next to `.verify/<id>/ai-requests.jsonl`.

## Gotchas

- Run it last. A drive that is still running has not written its `responses.json`, so its checks do not count yet.
- Do not run it after `stub`. That feature sends an ad that is not in the stub's table, so the shape check fails.
- A check sent without `drive.mjs`, for example with `curl`, leaves a request in the log and no response in the evidence. The counts then differ.
- The names are looked for in the parsed JSON, keys included. In the raw text a line break is written `\n`, so `\nReact` would read as one word.
- Broader terms of the alias file are not looked for. They are ordinary words such as "databases". The test that compares the request with the real files and with two invented ones covers them.
- The driver takes the two file names from the flags, because `check-repo.mjs` lets only each file's own loader name it.
