export type Level = 1 | 2 | 3;
export type Skill = { name: string; category: string; level: Level };
// text is the whole source file with CRLF turned into LF and nothing else changed.
export type SkillSource = { text: string; skills: ReadonlyMap<string, Skill> };
export type Language = "en" | "bg";

// What the model said. Nothing here is trusted.
// term is copied from the ad as written, never translated.
export type Claim = { term: string; niceToHave: boolean; quotes: string[] };
export type Usage = { inputTokens: number; outputTokens: number };
export type Matching = { language: Language; claims: Claim[]; usage: Usage };
export type Matcher = (ad: string, source: SkillSource) => Promise<Matching>;

// What the page may show. Only verify() builds a "yes".
export type Result =
	| { status: "yes"; term: string; niceToHave: boolean; lines: [Skill, ...Skill[]] }
	| { status: "missing"; term: string; niceToHave: boolean; friendly: string };

export type Outcome =
	| { ok: true; language: Language; results: Result[] }
	| { ok: false; reason: "empty" | "too_long" | "rate_limited" | "unavailable" };

// What checkAd returns. The route sends only outcome to the browser.
export type Checked = { outcome: Outcome; rejected: string[]; usage?: Usage };
