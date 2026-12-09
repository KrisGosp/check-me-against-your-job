import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const loadEnv = resolve("scripts/load-env.mjs");
const temps: string[] = [];

afterEach(() => {
	for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function tempDir() {
	const dir = mkdtempSync(join(tmpdir(), "load-env-"));
	temps.push(dir);
	return dir;
}

function git(cwd: string, ...args: string[]) {
	execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args], {
		cwd,
		stdio: "ignore",
	});
}

function importAndPrint(script: string, env: NodeJS.ProcessEnv) {
	const code = `await import(${JSON.stringify(pathToFileURL(script).href)}); console.log(process.env.LOAD_ENV_TEST ?? "unset");`;
	return execFileSync(process.execPath, ["--input-type=module", "-e", code], { cwd: dirname(script), env, encoding: "utf8" }).trim();
}

function testEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
	const replaced = ["LOAD_ENV_TEST", ...Object.keys(extra)].map((key) => key.toUpperCase());
	const kept = Object.entries(process.env).filter(([key]) => !replaced.includes(key.toUpperCase()));
	return { ...Object.fromEntries(kept), ...extra } as NodeJS.ProcessEnv;
}

function repoWithWorktree() {
	const main = tempDir();
	git(main, "init", "-q");
	writeFileSync(join(main, ".gitignore"), ".env*.local\n");
	mkdirSync(join(main, "scripts"));
	copyFileSync(loadEnv, join(main, "scripts", "load-env.mjs"));
	git(main, "add", ".");
	git(main, "commit", "-q", "-m", "init");
	writeFileSync(join(main, ".env.local"), "LOAD_ENV_TEST=from-main\n");
	const worktree = join(tempDir(), "wt");
	git(main, "worktree", "add", "-q", worktree);
	return join(worktree, "scripts", "load-env.mjs");
}

describe("load-env.mjs", () => {
	it("loads .env.local from the main checkout when imported in a worktree", () => {
		expect(importAndPrint(repoWithWorktree(), testEnv())).toBe("from-main");
	});

	it("keeps a variable that is already set", () => {
		expect(importAndPrint(repoWithWorktree(), testEnv({ LOAD_ENV_TEST: "from-shell" }))).toBe("from-shell");
	});

	it("does nothing outside a repository", () => {
		const script = join(tempDir(), "load-env.mjs");
		copyFileSync(loadEnv, script);
		writeFileSync(join(dirname(script), ".env.local"), "LOAD_ENV_TEST=outside\n");
		expect(importAndPrint(script, testEnv())).toBe("unset");
	});

	it("does nothing when git is not on PATH", () => {
		expect(importAndPrint(repoWithWorktree(), testEnv({ PATH: dirname(process.execPath) }))).toBe("unset");
	});
});
