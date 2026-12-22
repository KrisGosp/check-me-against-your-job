import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const SKILL_FILE = ["career", "capital"].join("_");
const ALIAS_FILE = ["skill", "aliases"].join("_");
const PERSONAL_PATH = new RegExp(["(?<![A-Za-z0-9])[A-Za-z]:[\\\\/]", "(?<![\\w.@~-])(?:/mnt)?(?:/[A-Za-z])?/(?:Users|home)/"].join("|"));
const WEB_URL = /\b(?!file:)[a-z][a-z0-9+.-]+:\/\/[^\s"'`<>()]*/gi;

const skipped = [/(^|\/)[^/]*\.test\.[^/]*$/, /^docs\//, /\.md$/, /^package-lock\.json$/];

const namedOnlyIn = (reader, name) => ({
	problem: `names ${name}`,
	applies: (file) => file !== reader,
	found: (text) => text.includes(name),
});

const fileRules = [
	namedOnlyIn("src/source/load.ts", SKILL_FILE),
	namedOnlyIn("src/source/aliases.ts", ALIAS_FILE),
	{
		problem: "holds an absolute personal path",
		applies: () => true,
		found: (text) => PERSONAL_PATH.test(text.replace(WEB_URL, "")),
	},
];

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

const ignoresEnvFile = () => {
	try {
		git("check-ignore", "-q", ".env.local");
		return true;
	} catch {
		return false;
	}
};

const files = git("ls-files", "--cached", "--others", "--exclude-standard", "-z")
	.split("\0")
	.filter((file) => file && existsSync(file) && !skipped.some((pattern) => pattern.test(file)));

const problems = ignoresEnvFile() ? [] : [".env.local: is not ignored by Git"];
for (const file of files) {
	const text = readFileSync(file, "utf8");
	for (const rule of fileRules) {
		if (rule.applies(file) && rule.found(text)) problems.push(`${file}: ${rule.problem}`);
	}
}

if (problems.length > 0) {
	console.error(`check-repo failed:\n${problems.map((problem) => `  ${problem}`).join("\n")}`);
	process.exit(1);
}
console.log(`check-repo: ${files.length} files clean`);
