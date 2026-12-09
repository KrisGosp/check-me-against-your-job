// Start a fresh server for one verification run and record it under .verify/<run-id>/.
// Usage: node .claude/skills/verify-job-check/scripts/launch.mjs [--mode start|dev] [--cwd <checkout>] [--run <id>] [--no-build]
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, relative } from "node:path";
import { git, isAlive, listenerPid, mainCheckout, parseArgs, stamp, targetCheckout, verifyRoot, writeJson } from "./lib.mjs";

const args = parseArgs();
const mode = args.mode ?? "start";
if (mode !== "start" && mode !== "dev") throw new Error(`--mode must be start or dev, not ${mode}`);
const cwd = targetCheckout(args.cwd);
const id = typeof args.run === "string" ? args.run : `${stamp()}-${mode}`;
const dir = join(verifyRoot(), id);
if (existsSync(join(dir, "server.json"))) throw new Error(`.verify/${id} already has a server. Pick a new --run id.`);
mkdirSync(dir, { recursive: true });

const nextBin = join(cwd, "node_modules", "next", "dist", "bin", "next");
if (!existsSync(nextBin)) throw new Error(`No node_modules in ${cwd}. Run npm ci there first.`);

function freePort() {
	return new Promise((done, fail) => {
		const probe = createServer();
		probe.once("error", fail);
		probe.listen(0, "127.0.0.1", () => {
			const { port } = probe.address();
			probe.close(() => done(port));
		});
	});
}

if (mode === "start" && !args["no-build"]) {
	console.log(`Building in ${cwd} (log: .verify/${id}/build.log)`);
	const build = spawnSync(process.execPath, [nextBin, "build"], { cwd, encoding: "utf8", windowsHide: true });
	writeFileSync(join(dir, "build.log"), build.stdout + build.stderr);
	if (build.status !== 0) {
		console.error((build.stdout + build.stderr).split("\n").slice(-30).join("\n"));
		throw new Error(`next build failed with exit ${build.status}`);
	}
}

const port = await freePort();
const log = join(dir, "server.log");
const out = openSync(log, "a");
// Detached so the server outlives launch, and elsewhere so cleanup can kill its process group.
// On Windows serve.mjs gives Next a hidden console, so Next's own children open no windows.
const nextArgs = [nextBin, mode, "-p", String(port), "-H", "127.0.0.1"];
const serve = join(import.meta.dirname, "serve.mjs");
const child = spawn(process.execPath, process.platform === "win32" ? [serve, ...nextArgs] : nextArgs, {
	cwd,
	detached: true,
	stdio: ["ignore", out, out],
	windowsHide: true,
});
child.unref();

const url = `http://127.0.0.1:${port}`;
const server = {
	run: id,
	pid: child.pid,
	port,
	url,
	mode,
	cwd,
	worktree: cwd !== mainCheckout(cwd),
	commit: git(cwd, "rev-parse", "HEAD"),
	log: relative(mainCheckout(), log).replaceAll("\\", "/"),
	startedAt: new Date().toISOString(),
};
writeJson(join(dir, "server.json"), server);
writeFileSync(join(verifyRoot(), "latest"), id);

// Ready means the page renders, not just that the port answers.
const deadline = Date.now() + 180_000;
let ready = false;
while (Date.now() < deadline && isAlive(child.pid)) {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
		if (response.ok && (await response.text()).includes("Check me against your job ad")) {
			ready = true;
			break;
		}
	} catch {
		// not listening yet
	}
	await new Promise((wait) => setTimeout(wait, 500));
}

// A dev server started from Git Bash has been seen to exit right after ready. Fail loudly if it does.
if (ready) {
	await new Promise((wait) => setTimeout(wait, 5_000));
	ready = isAlive(child.pid) && listenerPid(port) !== undefined;
	if (!ready) {
		const hint = mode === "dev" ? " Launch dev mode from PowerShell, not Git Bash." : "";
		console.error(`Server exited within 5 s of ready.${hint}`);
	}
}

writeJson(join(dir, "server.json"), { ...server, ready, readyAt: ready ? new Date().toISOString() : undefined });
if (!ready) {
	console.error(readFileSync(log, "utf8").split("\n").slice(-30).join("\n"));
	console.error(`Server not ready. Run cleanup.mjs --run ${id}.`);
	process.exit(1);
}
console.log(JSON.stringify({ run: id, pid: child.pid, port, url, mode, log: server.log }));
