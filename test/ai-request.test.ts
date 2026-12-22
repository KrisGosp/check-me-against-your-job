import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createExtractor } from "@/ai/extractor";
import type { AliasEntry } from "@/domain/types";
import { checkAd } from "@/server/check-ad";
import { loadTermIndex, parseAliases } from "@/source/aliases";
import { loadSource, parseSource } from "@/source/load";
import { requestLeaks } from "../.claude/skills/verify-job-check/scripts/request-rules.mjs";
import { message, stubClient } from "./stub-client";

// The ad names a skill, an alias and a tone word, and only the ad may.
const AD = "Made-up shop wants React, Hammer work, JS and a casual voice.";
const answer = message("end_turn", JSON.stringify({ language: "en", terms: ["React", "Hammer"].map((term) => ({ term, niceToHave: false })) }));

const aliasEntries = JSON.parse(readFileSync("docs/skill_aliases.json", "utf8")) as AliasEntry[];
const names = [...loadSource().skills.keys(), ...aliasEntries.flatMap((entry) => entry.aliases)];
const inventedIndex = () => parseAliases('[{ "skill": "Hammer", "aliases": ["Mallet"], "broader": ["hand tool"] }]', parseSource("Tools\nHammer\t1\n"));

async function fullCheck(loadIndex = loadTermIndex, reply = stubClient(answer)) {
	const { outcome } = await checkAd(AD, { extractor: createExtractor(reply.client), loadTermIndex: loadIndex });
	return { outcome, requests: reply.requests };
}

afterEach(() => vi.restoreAllMocks());

describe("the AI request of a full check", () => {
	it("is exactly one on success", async () => {
		const { outcome, requests } = await fullCheck();
		expect(outcome.ok).toBe(true);
		expect(requests).toHaveLength(1);
	});

	it("is exactly one when it fails with HTTP 529", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const overloaded = stubClient({ type: "error", error: { type: "overloaded_error", message: "busy" } }, 529);
		const { outcome, requests } = await fullCheck(loadTermIndex, overloaded);
		expect(outcome).toEqual({ ok: false, reason: "unavailable" });
		expect(requests).toHaveLength(1);
	});

	it("is the same, byte for byte, with the real files and with two invented ones", async () => {
		const real = await fullCheck();
		const invented = await fullCheck(inventedIndex);
		const yesTerms = ({ outcome }: typeof real) => outcome.ok && outcome.results.filter((r) => r.status === "yes").map((r) => r.term);
		expect(yesTerms(real)).toEqual(["React"]);
		expect(yesTerms(invented)).toEqual(["Hammer"]);
		expect(invented.requests).toEqual(real.requests);
	});

	it("holds no skill name, no alias and no tone word outside the ad", async () => {
		const { requests } = await fullCheck();
		expect(names).toEqual(expect.arrayContaining(["Odoo CRM", "React", "JS", "Postgres"]));
		expect(requestLeaks(requests[0], AD, names)).toEqual([]);
	});
});

describe("requestLeaks", () => {
	type Body = { system: string; output_config: { format: { schema: { properties: Record<string, unknown> } } } };

	it.each<[string, (body: Body) => void, string]>([
		["a tone word", (body) => (body.system += "\nKeep the answer light-hearted."), 'tone word "light-hearted"'],
		["an alias", (body) => (body.system += " For example Postgres."), 'skill or alias "Postgres"'],
		["a skill line", (body) => (body.system += " For example Odoo CRM."), 'skill or alias "Odoo CRM"'],
		["a skill line at the start of a line", (body) => (body.system += "\nReact"), 'skill or alias "React"'],
		["a skill line as a JSON key", (body) => (body.output_config.format.schema.properties.MongoDB = {}), 'skill or alias "MongoDB"'],
		["a copy of the ad outside the user turn", (body) => (body.system += AD), 'skill or alias "React"'],
	])("finds %s that is planted in the request", async (_, plant, leak) => {
		const { requests } = await fullCheck();
		const body = JSON.parse(requests[0]) as Body;
		plant(body);
		expect(requestLeaks(JSON.stringify(body), AD, names)).toContain(leak);
	});
});
