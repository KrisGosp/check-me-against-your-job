import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { createMatcher, MODEL } from "@/ai/matcher";
import { loadSource } from "@/source/load";

const TONE = /\b(tone|humou?r\w*|funny|fun|joke\w*|witty|wit|playful\w*|friendly|friendliness|sarcas\w*|cheerful|casual|light-?hearted|emoji\w*|persona|voice)\b/i;
const AD = "Made-up shop wants a person for Hammer work.";

function reply(stopReason: string, text: string) {
	return {
		id: "msg_test",
		type: "message",
		role: "assistant",
		model: MODEL,
		content: [
			{ type: "thinking", thinking: "", signature: "sig" },
			{ type: "text", text },
		],
		stop_reason: stopReason,
		stop_sequence: null,
		usage: { input_tokens: 1200, output_tokens: 300 },
	};
}

const answer = JSON.stringify({ language: "en", claims: [{ term: "Hammer", niceToHave: false, quotes: ["MySQL"] }] });

function capture(body = reply("end_turn", answer)) {
	const requests: string[] = [];
	const client = new Anthropic({
		apiKey: "test-key-not-real",
		maxRetries: 0,
		fetch: async (_url, init) => {
			requests.push(String(init?.body));
			return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
		},
	});
	return { requests, matcher: createMatcher(client) };
}

// The request with the source text and the ad cut out, so only our own instructions remain.
function instructions(request: string, sourceText: string, ad: string): string {
	const cut = (text: string) => JSON.stringify(text).slice(1, -1);
	return request.replace(cut(sourceText), "").replace(cut(ad), "");
}

describe("createMatcher", () => {
	it("sends one request with the whole source file, the ad as data, and an enum of skill names", async () => {
		const source = loadSource();
		const { requests, matcher } = capture();
		const matching = await matcher(AD, source);
		expect(requests).toHaveLength(1);
		const body = JSON.parse(requests[0]);
		expect(body.model).toBe("claude-haiku-5-5");
		expect(body.output_config.effort).toBe("low");
		expect(body.system).toContain(source.text);
		expect(body.messages).toEqual([{ role: "user", content: `<job_ad>\n${AD}\n</job_ad>` }]);
		expect(requests[0]).toContain(JSON.stringify([...source.skills.keys()]));
		expect(matching).toEqual({
			language: "en",
			claims: [{ term: "Hammer", niceToHave: false, quotes: ["MySQL"] }],
			usage: { inputTokens: 1200, outputTokens: 300 },
		});
	});

	it("carries no tone or humour instruction", async () => {
		const source = loadSource();
		const { requests, matcher } = capture();
		await matcher(AD, source);
		expect(instructions(requests[0], source.text, AD)).not.toMatch(TONE);
	});

	it("has a tone check that catches a planted instruction", async () => {
		const source = loadSource();
		const { requests, matcher } = capture();
		await matcher(AD, source);
		const body = JSON.parse(requests[0]);
		body.system += "\nKeep the answer light-hearted.";
		expect(instructions(JSON.stringify(body), source.text, AD)).toMatch(TONE);
	});

	it("makes one attempt only, so a failed request is not retried after a long wait", async () => {
		let calls = 0;
		const client = new Anthropic({
			apiKey: "test-key-not-real",
			fetch: async () => {
				calls++;
				return new Response(JSON.stringify({ type: "error", error: { type: "overloaded_error", message: "busy" } }), {
					status: 529,
					headers: { "content-type": "application/json" },
				});
			},
		});
		await expect(createMatcher(client)(AD, loadSource())).rejects.toThrow();
		expect(calls).toBe(1);
	});

	it.each([
		["a refusal", reply("refusal", "")],
		["a cut-off answer", reply("max_tokens", '{"language":"en","cla')],
		["an answer that is not JSON", reply("end_turn", "not json")],
		["an answer that breaks the schema", reply("end_turn", JSON.stringify({ language: "fr", claims: [] }))],
	])("throws on %s", async (_, body) => {
		const { matcher } = capture(body);
		await expect(matcher(AD, loadSource())).rejects.toThrow();
	});
});
