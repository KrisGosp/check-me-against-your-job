import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const checkRepo = resolve("scripts/check-repo.mjs");
const temps: string[] = [];

afterEach(() => {
	for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function runInRepo(files: Record<string, string>, gitignore = ".env*.local\n") {
	const repo = mkdtempSync(join(tmpdir(), "check-repo-"));
	temps.push(repo);
	spawnSync("git", ["init", "-q"], { cwd: repo });
	writeFileSync(join(repo, ".gitignore"), gitignore);
	for (const [path, text] of Object.entries(files)) {
		mkdirSync(dirname(join(repo, path)), { recursive: true });
		writeFileSync(join(repo, path), text);
	}
	const run = spawnSync(process.execPath, [checkRepo], { cwd: repo, encoding: "utf8" });
	return { status: run.status, output: run.stdout + run.stderr };
}

const skillFile = "career_capital.md";
const aliasFile = "skill_aliases.json";

const failing: [string, string][] = [
	["scripts/a.mjs", `const file = "docs/${skillFile}";`],
	["notes.txt", skillFile],
	["src/server/a.ts", skillFile],
	["src/source/aliases.ts", skillFile],
	["scripts/a.mjs", `const file = "docs/${aliasFile}";`],
	["src/source/load.ts", aliasFile],
	["scripts/a.mjs", String.raw`const dir = "C:\Users\someone\project";`],
	["scripts/a.mjs", 'const dir = "D:/work/project";'],
	["scripts/a.mjs", 'const dir = "/Users/someone/project";'],
	["scripts/a.mjs", 'const dir = "/home/someone/project";'],
	["scripts/a.mjs", 'const url = "file:///C:/Users/someone/a.txt";'],
	["scripts/a.mjs", 'const url = "file:///home/someone/a.txt";'],
	["scripts/a.mjs", 'see http://localhost:3000 and /home/someone/a.txt'],
	["scripts/a.mjs", 'const dir = "/c/Users/someone/a";'],
	["scripts/a.mjs", 'const dir = "/mnt/c/Users/someone/a";'],
	["scripts/a.mjs", 'const dir = "C://Users/someone/a";'],
];

const passing: [string, string][] = [
	["docs/notes.txt", skillFile],
	["docs/notes.txt", "C:\\Users\\someone /home/someone"],
	["src/source/load.ts", `const file = "${skillFile}";`],
	["src/source/aliases.ts", `const file = "${aliasFile}";`],
	["scripts/a.test.ts", aliasFile],
	["README.md", "/home/someone"],
	["scripts/a.test.ts", `${skillFile} /home/someone`],
	["package-lock.json", "/home/someone"],
	["scripts/a.mjs", 'const url = "http://localhost:3000";'],
	["scripts/a.mjs", 'const url = "https://example.com/home/about";'],
	["scripts/a.mjs", 'const url = "https://example.com/Users/someone";'],
	["scripts/a.mjs", 'const relative = "./home/a.txt"; const ratio = "16:9";'],
	["src/app/page.tsx", 'import { Hero } from "@/ui/home/hero";'],
];

describe("check-repo.mjs", () => {
	it.each(failing)("fails for %s holding %s", (path, text) => {
		const { status, output } = runInRepo({ [path]: text });
		expect(status).toBe(1);
		expect(output).toContain(path);
	});

	it.each(passing)("passes for %s holding %s", (path, text) => {
		expect(runInRepo({ [path]: text })).toMatchObject({ status: 0 });
	});

	it("fails when .env.local is not ignored", () => {
		const { status, output } = runInRepo({}, "");
		expect(status).toBe(1);
		expect(output).toContain(".env.local");
	});
});
