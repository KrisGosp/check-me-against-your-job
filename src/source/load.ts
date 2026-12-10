import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Level, Skill, SkillSource } from "@/domain/types";

const LEVELS: Readonly<Record<string, Level>> = { "1": 1, "2": 2, "3": 3 };

export function parseSource(raw: string): SkillSource {
	const text = raw.replace(/\r\n/g, "\n");
	const skills = new Map<string, Skill>();
	let category: string | undefined;
	text.split("\n").forEach((line, index) => {
		const fail: (problem: string) => never = (problem) => {
			throw new Error(`Skill list line ${index + 1}: ${problem}`);
		};
		if (line.trim() === "") return;
		const fields = line.split("\t");
		if (fields.length > 2) fail("has more than one tab");
		const name = fields[0].trim();
		const level = fields[1] ?? "";
		if (level === "") {
			if (/ \d$/.test(fields[0])) fail("ends in a space and a digit; separate a skill's level with a tab");
			category = name;
			return;
		}
		if (!Object.hasOwn(LEVELS, level)) fail(`level "${level}" is not 1, 2 or 3`);
		if (name === "") fail("has a level but no skill name");
		if (category === undefined) fail("has a skill before any category heading");
		if (skills.has(name)) fail(`repeats the skill "${name}"`);
		skills.set(name, { name, category, level: LEVELS[level] });
	});
	if (skills.size === 0) throw new Error("Skill list has no skills");
	return { text, skills };
}

export function loadSource(): SkillSource {
	return parseSource(readFileSync(join(process.cwd(), "docs", "career_capital.md"), "utf8"));
}
