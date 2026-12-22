import Anthropic from "@anthropic-ai/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AI_TIMEOUT_MS, createExtractor } from "@/ai/extractor";
import { maxDuration } from "@/app/api/check/route";
import { message, stubClient } from "./stub-client";

const AD = "Made-up shop wants a person for Hammer work.";

afterEach(() => vi.useRealTimers());

describe("createExtractor", () => {
	it("sends the ad as data in the user turn, and returns the language, the terms and the usage", async () => {
		const terms = [{ term: "Hammer", niceToHave: false }];
		const { client, requests } = stubClient(message("end_turn", JSON.stringify({ language: "en", terms })));
		expect(await createExtractor(client)(AD)).toEqual({ language: "en", terms, usage: { inputTokens: 1200, outputTokens: 300 } });
		expect(requests).toHaveLength(1);
		const body = JSON.parse(requests[0]);
		expect(body.model).toBe("claude-haiku-5-5");
		expect(body.output_config.effort).toBe("low");
		expect(body.messages).toEqual([{ role: "user", content: `<job_ad>\n${AD}\n</job_ad>` }]);
	});

	it.each([
		["a refusal", message("refusal", "")],
		["a cut-off answer", message("max_tokens", '{"language":"en","ter')],
		["an answer that is not JSON", message("end_turn", "not json")],
		["an answer that breaks the schema", message("end_turn", JSON.stringify({ language: "fr", terms: [] }))],
	])("throws on %s", async (_, body) => {
		await expect(createExtractor(stubClient(body).client)(AD)).rejects.toThrow();
	});

	it("gives up when the AI timeout is over, with no second request", async () => {
		vi.useFakeTimers();
		let requests = 0;
		const client = new Anthropic({
			apiKey: "test-key-not-real",
			fetch: (_url, init) =>
				new Promise((_, fail) => {
					requests++;
					init?.signal?.addEventListener("abort", () => fail(new Error("aborted")));
				}),
		});
		const settled = vi.fn();
		createExtractor(client)(AD).catch(settled);
		await vi.advanceTimersByTimeAsync(AI_TIMEOUT_MS - 1000);
		expect(settled).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(2000);
		expect(settled).toHaveBeenCalledOnce();
		expect(requests).toBe(1);
	});

	it("leaves 5 s of the route's maxDuration after the AI timeout", () => {
		expect(AI_TIMEOUT_MS + 5_000).toBeLessThanOrEqual(maxDuration * 1000);
	});
});
