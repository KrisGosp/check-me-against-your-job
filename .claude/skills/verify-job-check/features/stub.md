# Stub

On a server launched with `--ai stub`, an ad that the stub AI does not know shows "Checking is not available right now. Try again later." and no results. An ad that it knows shows results. This proves that the stub cannot pass a box by accident.

## Sub-features

- `unknown`: an ad that differs from a known ad by one word gets HTTP 503. The stub received exactly one request for it and answered HTTP 500.
- `known`: the known ad on the same server gets HTTP 200 with results, so the 503 came from the table and not from a broken server.

## How to get to it (user POV)

- Open the page, paste the ad into `Job ad`, and choose `Check`. A visitor sees the same message when the real AI fails.

## Driving it with drive.mjs

Preconditions:

- A fresh server from `launch.mjs --ai stub` (start mode, dev acceptable) and a passing `doctor.mjs`. On a real AI run the driver fails and names the flag.

- **Drive.** `node $S/drive.mjs --run <id> --feature stub`. The driver submits the unknown ad, then the known ad. It uses 2 of the 10 checks per hour.
- **Unknown ad.** Pass: HTTP 503, the "not available" message, no results block, and one new line in `ai-requests.jsonl` that holds this ad and status 500.
- **Known ad.** Pass: HTTP 200, one results block, and an empty alert.
- **Proof.** `.verify/<id>/stub-<timestamp>/`: `01-unknown-ad.png`, `02-known-ad.png`, `responses.json`, `aria.txt`, `result.md`. The request log is `.verify/<id>/ai-requests.jsonl`.

## Gotchas

- A 503 alone proves little. The page also shows it when the server never reached the stub, so the driver reads the stub's log.
- The known ad is `SHORT_AD` in `scripts/stub-answers.mjs`. The driver changes one word of it, so keep the word "tidy" in it.
