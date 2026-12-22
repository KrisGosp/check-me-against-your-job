// A stand-in for the Messages API. It answers only the exact ads in stub-answers.mjs, and HTTP 500 for the rest.
// launch.mjs --ai stub and with-stub.mjs start it.
// Usage: node .claude/skills/verify-job-check/scripts/stub-ai.mjs <request log> [--stray]
import { appendFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { STRAY_ANSWERS, STUB_ANSWERS, userTurn } from "./stub-answers.mjs";

export const stubEnv = (url) => ({ ANTHROPIC_BASE_URL: url, ANTHROPIC_API_KEY: "stub-key-not-real" });

const message = (model, answer) => ({
	id: "msg_stub",
	type: "message",
	role: "assistant",
	model,
	content: [{ type: "text", text: JSON.stringify(answer) }],
	stop_reason: "end_turn",
	stop_sequence: null,
	usage: { input_tokens: 1200, output_tokens: 300 },
});

function reply(answers, method, path, body) {
	try {
		if (method !== "POST" || path !== "/v1/messages") throw new Error(`no ${method} ${path} here`);
		const { model, messages } = JSON.parse(body);
		const answer = answers.get(messages[0].content);
		if (!answer) throw new Error("this ad is not in stub-answers.mjs");
		return { status: 200, json: message(model, answer), answer };
	} catch (error) {
		return { status: 500, json: { type: "error", error: { type: "api_error", message: `Stub AI: ${error.message}` } } };
	}
}

export function startStub(logFile, table = STUB_ANSWERS) {
	const answers = new Map([...table].map(([ad, answer]) => [userTurn(ad), answer]));
	writeFileSync(logFile, "", { flag: "wx" });
	const server = createServer(async (request, response) => {
		const { method, url: path } = request;
		request.setEncoding("utf8");
		let body = "";
		for await (const chunk of request) body += chunk;
		const { status, json, answer } = reply(answers, method, path, body);
		// Never log the headers: they can hold a key.
		appendFileSync(logFile, `${JSON.stringify({ at: new Date().toISOString(), method, path, status, body, answer })}\n`);
		response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(json));
	});
	return new Promise((done, fail) => {
		server.once("error", fail);
		server.listen(0, "127.0.0.1", () => {
			const { port } = server.address();
			done({ port, url: `http://127.0.0.1:${port}`, close: () => server.close() });
		});
	});
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { port, url } = await startStub(process.argv[2], process.argv[3] === "--stray" ? STRAY_ANSWERS : STUB_ANSWERS);
	process.send({ port, url }, () => process.disconnect());
}
