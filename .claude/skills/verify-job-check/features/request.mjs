// request: every AI request that this run recorded holds the ad and our instructions, and nothing about the person's skills.
// Needs --source <skill list> --aliases <alias file>. Run it after the drives whose requests it checks. It makes no check.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { requestLeaks } from "../scripts/request-rules.mjs";
import { STUB_ANSWERS, userTurn } from "../scripts/stub-answers.mjs";
import { parseSource, readFlag } from "./results.mjs";

// The checks that reached the AI, from the evidence of every drive of this run.
function acceptedChecks(run) {
	return readdirSync(run)
		.map((name) => join(run, name, "responses.json"))
		.filter((file) => existsSync(file))
		.flatMap((file) => JSON.parse(readFileSync(file, "utf8")))
		.filter(({ url, status }) => url.endsWith("/api/check") && (status === 200 || status === 503)).length;
}

function adOf(body) {
	const { messages } = JSON.parse(body);
	if (messages.length !== 1 || messages[0].role !== "user") return undefined;
	return [...STUB_ANSWERS.keys()].find((ad) => userTurn(ad) === messages[0].content);
}

export default async function request({ server, dir, args, check, aiRequests }) {
	if (!server.stub) throw new Error("This feature needs a stub run: launch with --ai stub");
	const skills = [...parseSource(readFlag(args, "source")).keys()];
	const aliases = JSON.parse(readFlag(args, "aliases")).flatMap((entry) => entry.aliases);
	if (skills.length === 0 || aliases.length === 0) throw new Error("--source or --aliases holds no names");

	const requests = aiRequests();
	const accepted = acceptedChecks(dirname(dir));
	check("one AI request for each accepted check of this run", accepted > 0 && requests.length === accepted, `${requests.length} requests, ${accepted} accepted checks`);

	const toMessages = requests.filter(({ method, path }) => method === "POST" && path === "/v1/messages");
	check("every request is POST /v1/messages", toMessages.length === requests.length, `${toMessages.length} of ${requests.length} requests`);

	const known = toMessages.map(({ body }) => ({ body, ad: adOf(body) })).filter(({ ad }) => ad !== undefined);
	check("every user turn is exactly one ad of the stub's table inside <job_ad> tags", known.length === requests.length, `${known.length} of ${requests.length} requests`);

	const leaks = [...new Set(known.flatMap(({ body, ad }) => requestLeaks(body, ad, [...skills, ...aliases])))];
	check(
		"outside the ad, no request holds a skill name, an alias or a tone word",
		known.length > 0 && leaks.length === 0,
		`${known.length} requests, ${skills.length} skill names, ${aliases.length} aliases, ${leaks.length} leaks${leaks.length > 0 ? `: ${leaks.join(", ")}` : ""}`,
	);
}
