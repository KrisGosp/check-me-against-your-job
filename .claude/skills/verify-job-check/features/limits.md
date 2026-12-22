# Input limits

A visitor who pastes more than 10,000 characters sees a length message and the ad is not cut. A visitor who checks an 11th time within an hour sees a rate message. An accepted ad shows its results with HTTP 200 and no alert, and costs one AI call.

## Sub-features

- `long` refuses a pasted ad of 10,001 characters with "This ad is too long. Paste at most 10,000 characters." The box keeps every character, because it has no `maxLength`.
- `rate` accepts 10 checks per visitor per hour and refuses the 11th with "You have used all 10 checks for this hour. Try again later."
- A refused long ad does not use up one of the 10 checks.
- On the stub AI, `long` makes no AI request, and the 11 submissions of `rate` make exactly 10.

## How to get to it (user POV)

- Open the page, paste the ad into `Job ad`, and choose `Check`.

## Driving it with drive.mjs

Preconditions:

- A fresh server from `launch.mjs` (start mode for PR boxes, dev mode is fine for a quick look) and a passing `doctor.mjs`. Add `--ai stub` to run without a key and to check the number of AI requests.
- No check has run on that server yet. A rerun of `rate` needs a new launch.

- **Long ad.** `node $S/drive.mjs --run <id> --feature limits --case long`. The driver writes 10,001 made-up ASCII characters to the clipboard, pastes them into `Job ad` with Ctrl+V (Cmd+V on macOS), and checks that the box holds all 10,001. Then it chooses `Check`. Pass: the form's alert reads the length message and the route answers 400 `{"ok":false,"reason":"too_long"}`. On the stub AI, the case adds no line to `ai-requests.jsonl`.
- **Rate.** `node $S/drive.mjs --run <id> --feature limits --case rate`. The driver fills a short made-up ad and chooses `Check` 11 times, waiting each time for the response and for the button to be enabled again. Submissions 1 to 10 each make one AI call. Pass: submissions 1 to 10 show results with HTTP 200 and an empty alert, and the 11th shows the rate message with HTTP 429 and no results. On the stub AI, `ai-requests.jsonl` has 10 new lines after submission 10, and still 10 after submission 11.
- **Both.** With no `--case`, the driver runs `long` and then `rate` on the same server. A pass there also proves that the refused long ad did not use up a check.
- **Proof.** `.verify/<id>/limits[-<case>]-<timestamp>/`: `01-long-pasted.png`, `02-long-refused.png`, `NN-rate-01.png` to `NN-rate-11.png`, `responses.json`, `aria.txt`, `result.md`.

## Gotchas

- Next.js renders its own empty `role="alert"` route announcer. An unscoped `getByRole("alert")` fails in strict mode, so scope it to the form.
- The real AI records nothing, so the driver leaves out the request checks there. `result.md` then has no line for them.
- On the real AI, submissions 1 to 10 each take a few seconds. Wait for the `/api/check` response and for `Check` to be enabled before you read the message, or you read the previous state.
- A dev server launched from Git Bash once exited seconds after ready. That has not happened again, but `launch.mjs` still re-checks the pid and port 5 s after ready and fails if the server is gone. If it trips in dev mode, launch from PowerShell.
- Without `x-forwarded-for`, every local request shares one visitor bucket, so any earlier request on the same server counts. Launch fresh.
- If the clipboard paste puts nothing in the box, the driver falls back to `fill` and says so in the predicate detail. Treat that as a weaker proof of the paste path.
