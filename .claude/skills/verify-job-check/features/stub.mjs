// stub: an ad that is not in the stub AI's table gets HTTP 503, so the stub cannot pass a box by accident.
import { SHORT_AD } from "../scripts/stub-answers.mjs";
import { submit } from "./limits.mjs";

const UNAVAILABLE = "Checking is not available right now. Try again later.";
const UNKNOWN_AD = SHORT_AD.replace("tidy", "neat");

export default async function stub({ page, server, check, shot, aiRequests }) {
	if (!server.stub) throw new Error("This feature needs a stub run: launch with --ai stub");
	const box = page.getByRole("textbox", { name: "Job ad" });

	const before = aiRequests().length;
	await box.fill(UNKNOWN_AD);
	const unknown = await submit(page);
	await shot("unknown-ad");
	check("an ad one word away from a known ad gets HTTP 503", unknown.status === 503, `HTTP ${unknown.status}`);
	check(`the page shows "${UNAVAILABLE}" and no results`, unknown.message === UNAVAILABLE && unknown.results === 0, `"${unknown.message}", ${unknown.results} results blocks`);
	const made = aiRequests().slice(before);
	check(
		"the stub got exactly one request, for this ad, and answered 500",
		made.length === 1 && made[0].status === 500 && made[0].body.includes(UNKNOWN_AD),
		`${made.length} requests, status ${made.map((request) => request.status).join(", ") || "none"}`,
	);

	await box.fill(SHORT_AD);
	const known = await submit(page);
	await shot("known-ad");
	check("the known ad on the same server shows results", known.status === 200 && known.message === "" && known.results === 1, `"${known.message}" HTTP ${known.status}, ${known.results} results blocks`);
}
