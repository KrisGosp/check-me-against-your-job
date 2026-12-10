import type { Claim, Result, Skill, SkillSource } from "@/domain/types";

export function verify(claims: Claim[], source: SkillSource): { results: Result[]; rejected: string[] } {
	const rejected: string[] = [];
	const results = claims.map(({ term, niceToHave, quotes }): Result => {
		const lines: Skill[] = [];
		for (const quote of quotes) {
			const skill = source.skills.get(quote);
			if (skill === undefined) rejected.push(quote);
			else if (!lines.includes(skill)) lines.push(skill);
		}
		const [first, ...rest] = lines.sort((a, b) => b.level - a.level);
		return first ? { status: "yes", term, niceToHave, lines: [first, ...rest] } : { status: "missing", term, niceToHave, friendly: "" };
	});
	return {
		results: [...results.filter((r) => r.status === "yes"), ...results.filter((r) => r.status === "missing")],
		rejected,
	};
}
