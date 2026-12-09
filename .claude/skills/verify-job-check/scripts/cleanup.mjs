// Stop the process tree this run recorded. Never kills by name, never deletes .verify/ evidence.
// Usage: node .claude/skills/verify-job-check/scripts/cleanup.mjs [--run <id>|latest]
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { isAlive, listenerPid, parseArgs, readServer, runDir, writeJson } from "./lib.mjs";

const { id, dir } = runDir(parseArgs().run);
const { pid, port } = readServer(dir);
const wasAlive = isAlive(pid);
let kill;
if (wasAlive) {
	kill =
		process.platform === "win32"
			? spawnSync("taskkill", ["/T", "/F", "/PID", String(pid)], { encoding: "utf8", windowsHide: true })
			: spawnSync("kill", ["-TERM", `-${pid}`], { encoding: "utf8", windowsHide: true });
}

const deadline = Date.now() + 15_000;
while (Date.now() < deadline && (isAlive(pid) || listenerPid(port) !== undefined)) {
	await new Promise((wait) => setTimeout(wait, 250));
}

const result = {
	run: id,
	pid,
	port,
	wasAlive,
	kill: kill && { status: kill.status, output: (kill.stdout + kill.stderr).trim() },
	pidAlive: isAlive(pid),
	portListener: listenerPid(port) ?? null,
	at: new Date().toISOString(),
};
writeJson(join(dir, "cleanup.json"), result);
console.log(JSON.stringify(result, null, "\t"));
const clean = !result.pidAlive && result.portListener === null;
console.log(clean ? `cleanup ${id}: stopped, evidence kept in .verify/${id}` : `cleanup ${id}: something is still running`);
process.exit(clean ? 0 : 1);
