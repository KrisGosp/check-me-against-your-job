export type Level = 1 | 2 | 3;
export type Skill = { name: string; category: string; level: Level };
export type SkillSource = { skills: ReadonlyMap<string, Skill> };
export type Language = "en" | "bg";

// The alias file is an array of these, so a repeated skill line can be refused.
export type AliasEntry = { skill: string; aliases: string[]; broader: string[] };
// comparable() of a skill name, an alias or a broader term, to the lines that prove it, strongest first.
export type TermIndex = ReadonlyMap<string, readonly [Skill, ...Skill[]]>;

// What the model said. Nothing here is trusted.
export type ExtractedTerm = { term: string; niceToHave: boolean };
export type Usage = { inputTokens: number; outputTokens: number };
export type Extraction = { language: Language; terms: ExtractedTerm[]; usage: Usage };
// Takes only the ad, so the skill list and the aliases cannot reach the AI request.
export type Extractor = (ad: string) => Promise<Extraction>;

// What the page may show. Only match() builds a "yes". term is the ad's own spelling.
export type Result =
	| { status: "yes"; term: string; niceToHave: boolean; lines: readonly [Skill, ...Skill[]] }
	| { status: "missing"; term: string; niceToHave: boolean };

export type Outcome =
	| { ok: true; language: Language; results: Result[] }
	| { ok: false; reason: "empty" | "too_long" | "rate_limited" | "unavailable" };

// What checkAd returns. The route sends only outcome to the browser.
// dropped holds the terms the model returned that are not in the ad.
export type Checked = { outcome: Outcome; dropped: string[]; usage?: Usage };
