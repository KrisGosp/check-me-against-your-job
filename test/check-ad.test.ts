import Anthropic from "@anthropic-ai/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Extractor } from "@/domain/types";
import { checkAd, type CheckDeps } from "@/server/check-ad";
import { parseAliases } from "@/source/aliases";
import { parseSource } from "@/source/load";

const index = parseAliases('[{ "skill": "Saw", "aliases": [], "broader": ["cutting"] }]', parseSource("Tools\nHammer\t1\nSaw\t3\n"));
const usage = { inputTokens: 10, outputTokens: 5 };

function deps(extractor: Extractor): CheckDeps {
	return { extractor, loadTermIndex: () => index };
}

afterEach(() => vi.restoreAllMocks());

describe("checkAd", () => {
	it("gives the extractor only the ad, and returns the results, the language, the dropped terms and the usage", async () => {
		const seen: unknown[][] = [];
		const checked = await checkAd(
			"glue and cutting",
			deps(async (...given) => {
				seen.push(given);
				return {
					language: "bg",
					terms: [
						{ term: "glue", niceToHave: true },
						{ term: "Hammer", niceToHave: false },
						{ term: "cutting", niceToHave: false },
					],
					usage,
				};
			}),
		);
		expect(seen).toEqual([["glue and cutting"]]);
		expect(checked).toEqual({
			outcome: {
				ok: true,
				language: "bg",
				results: [
					{ status: "yes", term: "cutting", niceToHave: false, lines: [{ name: "Saw", category: "Tools", level: 3 }] },
					{ status: "missing", term: "glue", niceToHave: true },
				],
			},
			dropped: ["Hammer"],
			usage,
		});
	});

	it("gives unavailable when the extractor fails, and logs only the error name and status", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		const error = new Anthropic.AuthenticationError(401, undefined, "bad key sk-ant-secret", new Headers());
		const checked = await checkAd("ad", deps(() => Promise.reject(error)));
		expect(checked).toEqual({ outcome: { ok: false, reason: "unavailable" }, dropped: [] });
		expect(log.mock.calls).toEqual([["Extraction failed: AuthenticationError HTTP 401"]]);
	});

	it("lets a broken alias file fail loudly, before any AI call", async () => {
		const extractor = vi.fn<Extractor>();
		const broken: CheckDeps = { extractor, loadTermIndex: () => parseAliases('[{ "skill": "Saw" }]', parseSource("Tools\nSaw\t3\n")) };
		await expect(checkAd("ad", broken)).rejects.toThrow("Alias file");
		expect(extractor).not.toHaveBeenCalled();
	});
});
