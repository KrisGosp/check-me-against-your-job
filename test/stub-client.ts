import Anthropic from "@anthropic-ai/sdk";

export function message(stopReason: string, text: string) {
	return {
		id: "msg_test",
		type: "message",
		role: "assistant",
		model: "claude-haiku-5-5",
		content: [
			{ type: "thinking", thinking: "", signature: "sig" },
			{ type: "text", text },
		],
		stop_reason: stopReason,
		stop_sequence: null,
		usage: { input_tokens: 1200, output_tokens: 300 },
	};
}

// A real SDK client with its default retries. It records each request body and gives every request the same reply.
export function stubClient(body: object, status = 200) {
	const requests: string[] = [];
	const client = new Anthropic({
		apiKey: "test-key-not-real",
		fetch: async (_url, init) => {
			requests.push(String(init?.body));
			return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
		},
	});
	return { client, requests };
}
