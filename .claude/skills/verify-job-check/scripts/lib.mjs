import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export function parseArgs(argv = process.argv.slice(2)) {
	const args = {};
	for (let i = 0; i < argv.length; i++) {
		const key = argv[i].replace(/^--/, "");
		const next = argv[i + 1];
		if (next === undefined || next.startsWith("--")) args[key] = true;
		else args[key] = argv[++i];
	}
	return args;
}

export const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", windowsHide: true }).trim();

// The checkout the server runs from: --cwd, or the git top level of the shell's folder.
export const targetCheckout = (cwd) => resolve(cwd ?? git(process.cwd(), "rev-parse", "--show-toplevel"));

// Evidence always lands in the main checkout, also when the server runs from a worktree.
export const mainCheckout = (cwd = process.cwd()) =>
	resolve(dirname(git(cwd, "rev-parse", "--path-format=absolute", "--git-common-dir")));

export const verifyRoot = () => join(mainCheckout(), ".verify");

export function runDir(id) {
	const root = verifyRoot();
	const run = id === undefined || id === true || id === "latest" ? readFileSync(join(root, "latest"), "utf8").trim() : id;
	const dir = join(root, run);
	if (!existsSync(join(dir, "server.json"))) throw new Error(`No server.json in .verify/${run}. Run launch.mjs first.`);
	return { id: run, dir };
}

export const readServer = (dir) => JSON.parse(readFileSync(join(dir, "server.json"), "utf8"));

export function writeJson(file, data) {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, `${JSON.stringify(data, null, "\t")}\n`);
}

export const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);

export function isAlive(pid) {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return error.code === "EPERM";
	}
}

// PID listening on 127.0.0.1:<port>, or undefined.
export function listenerPid(port) {
	if (process.platform === "win32") {
		const lines = execFileSync("netstat", ["-ano", "-p", "TCP"], { encoding: "utf8", windowsHide: true }).split(/\r?\n/);
		for (const line of lines) {
			const [, local, , state, pid] = line.trim().split(/\s+/);
			if (state === "LISTENING" && local?.endsWith(`:${port}`)) return Number(pid);
		}
		return undefined;
	}
	try {
		const out = execFileSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8", windowsHide: true });
		return Number(out.trim().split("\n")[0]) || undefined;
	} catch {
		return undefined;
	}
}

// The recorded PID and every process below it.
export function processTree(root) {
	const pairs =
		process.platform === "win32"
			? execFileSync(
					"powershell",
					[
						"-NoProfile",
						"-Command",
						"Get-CimInstance Win32_Process | ForEach-Object { \"$($_.ProcessId) $($_.ParentProcessId)\" }",
					],
					{ encoding: "utf8", windowsHide: true },
				)
			: execFileSync("ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8", windowsHide: true });
	const children = new Map();
	for (const line of pairs.split(/\r?\n/)) {
		const [pid, ppid] = line.trim().split(/\s+/).map(Number);
		if (!pid) continue;
		children.set(ppid, [...(children.get(ppid) ?? []), pid]);
	}
	const tree = new Set([root]);
	const queue = [root];
	while (queue.length > 0) {
		for (const child of children.get(queue.shift()) ?? []) {
			if (!tree.has(child)) {
				tree.add(child);
				queue.push(child);
			}
		}
	}
	return tree;
}

export function writeResult(dir, title, predicates, extra = {}) {
	const pass = predicates.length > 0 && predicates.every((p) => p.pass);
	writeJson(join(dir, "result.json"), { title, pass, predicates, ...extra });
	const rows = predicates.map((p) => `| ${p.pass ? "PASS" : "FAIL"} | ${p.name} | ${String(p.detail ?? "").replace(/\|/g, "/")} |`);
	writeFileSync(
		join(dir, "result.md"),
		[`# ${title}`, "", `Verdict: ${pass ? "PASS" : "FAIL"}`, "", "| Result | Predicate | Detail |", "|---|---|---|", ...rows, ""].join("\n"),
	);
	for (const p of predicates) console.log(`${p.pass ? "PASS" : "FAIL"}  ${p.name}  ${p.detail ?? ""}`);
	console.log(`${title}: ${pass ? "PASS" : "FAIL"}`);
	return pass;
}
