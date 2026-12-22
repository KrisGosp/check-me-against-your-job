// Read-only: is the recorded server worth driving?
// Usage: node .claude/skills/verify-job-check/scripts/doctor.mjs [--run <id>|latest]
import { existsSync } from "node:fs";
import { join } from "node:path";
import { git, isAlive, listenerPid, parseArgs, processTree, readServer, runDir, writeResult } from "./lib.mjs";

const { id, dir } = runDir(parseArgs().run);
const server = readServer(dir);
const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass, detail });

check("recorded process is alive", isAlive(server.pid), `pid ${server.pid}`);

const listener = listenerPid(server.port);
check(
	"port is owned by the recorded process tree",
	listener !== undefined && processTree(server.pid).has(listener),
	`port ${server.port} listener pid ${listener ?? "none"}`,
);

if (server.stub) {
	const { pid, port } = server.stub;
	const owner = listenerPid(port);
	check("stub AI is alive and owns its port", isAlive(pid) && owner === pid, `pid ${pid}, port ${port} listener pid ${owner ?? "none"}`);
}

try {
	const response = await fetch(server.url, { signal: AbortSignal.timeout(15_000) });
	const html = await response.text();
	check("page renders", response.ok && html.includes("Check me against your job ad"), `GET / -> ${response.status}`);
} catch (error) {
	check("page renders", false, String(error));
}

const head = git(server.cwd, "rev-parse", "HEAD");
check("checkout is still at the launched commit", head === server.commit, `${server.commit.slice(0, 7)} -> ${head.slice(0, 7)}`);
if (server.mode === "start") check("build exists", existsSync(join(server.cwd, ".next", "BUILD_ID")), ".next/BUILD_ID");

const ok = writeResult(join(dir, "doctor"), `doctor ${id} (${server.mode}, ${server.url})`, checks);
process.exit(ok ? 0 : 1);
