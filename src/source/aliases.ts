import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { comparable } from "@/domain/text";
import type { AliasEntry, Skill, SkillSource, TermIndex } from "@/domain/types";
import { loadSource } from "./load";

const entriesSchema: z.ZodType<AliasEntry[]> = z.array(
	z.object({ skill: z.string(), aliases: z.array(z.string()), broader: z.array(z.string()) }).strict(),
);

function parseEntries(raw: string): AliasEntry[] {
	const parsed = entriesSchema.safeParse(JSON.parse(raw));
	if (parsed.success) return parsed.data;
	const problems = parsed.error.issues.map(({ path: [entry, ...field], message }) =>
		typeof entry === "number" ? `entry ${entry + 1}${field.map((key) => `.${String(key)}`).join("")}: ${message}` : message,
	);
	throw new Error(`Alias file: ${problems.join("; ")}`);
}

function refuse(skill: string, problem: string): never {
	throw new Error(`Alias entry "${skill}": ${problem}`);
}

function keyOf(skill: string, term: string): string {
	const key = comparable(term);
	return key === "" ? refuse(skill, `"${term}" has no letter or digit`) : key;
}

export function parseAliases(raw: string, source: SkillSource): TermIndex {
	const owners = new Map<string, string>();
	const own = (skill: string, term: string) => {
		const key = keyOf(skill, term);
		const owner = owners.get(key) ?? skill;
		if (owner !== skill) refuse(skill, `"${term}" already belongs to "${owner}"`);
		owners.set(key, skill);
	};
	for (const name of source.skills.keys()) own(name, name);

	const entries = new Map<string, AliasEntry>();
	for (const entry of parseEntries(raw)) {
		if (!source.skills.has(entry.skill)) refuse(entry.skill, "is not a skill in the list");
		if (entries.has(entry.skill)) refuse(entry.skill, "has two entries");
		entries.set(entry.skill, entry);
		for (const alias of entry.aliases) own(entry.skill, alias);
	}

	const index = new Map<string, [Skill, ...Skill[]]>();
	const strongestFirst = [...source.skills.values()].sort((a, b) => b.level - a.level);
	for (const skill of strongestFirst) {
		const { aliases, broader } = entries.get(skill.name) ?? { aliases: [], broader: [] };
		const keys = new Set([skill.name, ...aliases, ...broader].map((term) => keyOf(skill.name, term)));
		for (const key of keys) {
			const lines = index.get(key);
			if (lines) lines.push(skill);
			else index.set(key, [skill]);
		}
	}
	return index;
}

export function loadTermIndex(): TermIndex {
	return parseAliases(readFileSync(join(process.cwd(), "docs", "skill_aliases.json"), "utf8"), loadSource());
}
