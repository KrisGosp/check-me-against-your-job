// Run one command against the stub AI, for a script that calls the AI without a server.
// Usage: node .claude/skills/verify-job-check/scripts/with-stub.mjs <command...>
// Example: node .claude/skills/verify-job-check/scripts/with-stub.mjs npm run measure
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { stamp, verifyRoot } from "./lib.mjs";
import { startStub, stubEnv } from "./stub-ai.mjs";

const [command, ...args] = process.argv.slice(2);
if (!command) throw new Error("Usage: with-stub.mjs <command...>");
const id = `${stamp()}-with-stub`;
const log = join(verifyRoot(), id, "ai-requests.jsonl");
mkdirSync(join(verifyRoot(), id), { recursive: true });
const stub = await startStub(log);

const child = spawn(command, args, {
	stdio: "inherit",
	env: { ...process.env, ...stubEnv(stub.url) },
	shell: process.platform === "win32",
	windowsHide: true,
});
process.exitCode = await new Promise((done) => {
	child.once("error", (error) => {
		console.error(String(error));
		done(1);
	});
	child.once("exit", (code) => done(code ?? 1));
});
stub.close();

const requests = readFileSync(log, "utf8").split("\n").length - 1;
console.log(`with-stub: exit ${process.exitCode}, ${requests} requests to the stub AI, evidence: .verify/${id}/ai-requests.jsonl`);
