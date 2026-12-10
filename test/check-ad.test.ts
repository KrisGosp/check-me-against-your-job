import Anthropic from "@anthropic-ai/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Matcher } from "@/domain/types";
import { checkAd, type CheckDeps } from "@/server/check-ad";
import { parseSource } from "@/source/load";

const source = parseSource("Tools\nHammer\t1\nSaw\t3\n");
const usage = { inputTokens: 10, outputTokens: 5 };

function deps(matcher: Matcher): CheckDeps {
	return { matcher, loadSource: () => source };
}

afterEach(() => vi.restoreAllMocks());

describe("checkAd", () => {
	it("sends every verified result, the language, the rejected quotes, and the usage", async () => {
		const seen: unknown[] = [];
		const checked = await checkAd(
			"ad text",
			deps(async (ad, given) => {
				seen.push(ad, given);
				return {
					language: "bg",
					claims: [
						{ term: "glue", niceToHave: true, quotes: ["Glue"] },
						{ term: "cutting", niceToHave: false, quotes: ["Saw", "Tools"] },
					],
					usage,
				};
			}),
		);
		expect(seen).toEqual(["ad text", source]);
		expect(checked).toEqual({
			outcome: {
				ok: true,
				language: "bg",
				results: [
					{ status: "yes", term: "cutting", niceToHave: false, lines: [{ name: "Saw", category: "Tools", level: 3 }] },
					{ status: "missing", term: "glue", niceToHave: true, friendly: "" },
				],
			},
			rejected: ["Glue", "Tools"],
			usage,
		});
	});

	it("gives unavailable when the matcher fails, and logs only the error name and status", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		const error = new Anthropic.AuthenticationError(401, undefined, "bad key sk-ant-secret", new Headers());
		const checked = await checkAd("ad", deps(() => Promise.reject(error)));
		expect(checked).toEqual({ outcome: { ok: false, reason: "unavailable" }, rejected: [] });
		expect(log.mock.calls).toEqual([["Matching failed: AuthenticationError HTTP 401"]]);
	});

	it("lets a broken source file fail loudly", async () => {
		const broken: CheckDeps = {
			matcher: () => Promise.reject(new Error("not called")),
			loadSource: () => parseSource("Tools\nHammer\t9\n"),
		};
		await expect(checkAd("ad", broken)).rejects.toThrow("line 2");
	});
});
