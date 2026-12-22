import { describe, expect, it } from "vitest";
import type { Language, Result, Skill } from "@/domain/types";
import { counts, errorCount, notShownMissing, parseExpected, parseMentions, scoreCheck, shownDifferences } from "./score";

const SKILLS = new Set(["SQL", "MySQL", "PostgreSQL", "MongoDB", "JavaScript", "Java", "HTML", "CSS", "React", "C", "C#", "C++"]);
const ZERO = { missedYes: 0, falseYes: 0, wrongLines: 0, termsNotInAd: 0, nonTechShown: 0, wrongNiceToHave: 0 };

const line = (name: string): Skill => ({ name, category: "Invented", level: 2 });
const yes = (term: string, lines: string[], niceToHave = false): Result => ({
	status: "yes",
	term,
	niceToHave,
	lines: lines.map(line) as [Skill, ...Skill[]],
});
const missing = (term: string, niceToHave = false): Result => ({ status: "missing", term, niceToHave });

function score(ad: string, raw: unknown, results: Result[], check: { language?: Language; dropped?: string[] } = {}) {
	const parsed = parseExpected(raw, ad, SKILLS);
	if (!parsed.ok) throw new Error(parsed.problems.join("; "));
	return scoreCheck(parsed.value, { language: check.language ?? "en", results, dropped: check.dropped ?? [] });
}

const sqlAd = "We need SQL and Oracle. Team player.";
const sqlExpected = { language: "en", yes: [{ mentions: [{ name: "SQL" }], approved: ["MySQL", "PostgreSQL"], wrong: ["MongoDB"] }], nonTech: ["team player"] };

describe("scoreCheck", () => {
	it("reports nothing for a correct result", () => {
		const result = score(sqlAd, sqlExpected, [yes("SQL", ["MySQL"]), missing("Oracle")]);
		expect(counts(result)).toEqual(ZERO);
		expect(errorCount(result)).toBe(0);
	});

	it("counts a dropped term as not in the ad, and the skill it stood for as missed", () => {
		const ad = "Търсим разработчик с опит в бази данни.";
		const expected = { language: "bg", yes: [{ mentions: [{ name: "бази данни" }], approved: ["MySQL"] }] };
		const result = score(ad, expected, [], { language: "bg", dropped: ["databases"] });
		expect(counts(result)).toEqual({ ...ZERO, missedYes: 1, termsNotInAd: 1 });
		expect(result.termsNotInAd).toEqual(["databases"]);
		expect(errorCount(result)).toBe(2);
	});

	it("counts an unexpected Yes as false even when it shows an approved line", () => {
		const result = score(sqlAd, sqlExpected, [yes("SQL", ["MySQL"]), yes("Oracle", ["MySQL"])]);
		expect(counts(result)).toEqual({ ...ZERO, falseYes: 1 });
		expect(result.falseYes.map((shown) => shown.term)).toEqual(["Oracle"]);
	});

	it("matches a term anywhere between name and within", () => {
		const ad = "You have experience with relational databases.";
		const expected = {
			language: "en",
			yes: [{ mentions: [{ name: "relational databases", within: "experience with relational databases" }], approved: ["MySQL"] }],
		};
		for (const term of ["relational databases", "with relational databases", "experience with relational databases"]) {
			expect(counts(score(ad, expected, [yes(term, ["MySQL"])]))).toEqual(ZERO);
		}
	});

	it("counts a term wider than within as false", () => {
		const sql = score("SQL, Microsoft SQL Server", { language: "en", yes: [{ mentions: [{ name: "SQL" }], approved: ["SQL"] }] }, [
			yes("SQL", ["SQL"]),
			yes("SQL Server", ["SQL"]),
		]);
		expect(sql.falseYes.map((shown) => shown.term)).toEqual(["SQL Server"]);

		const java = score("JavaScript and Java", { language: "en", yes: [{ mentions: [{ name: "JavaScript" }], approved: ["JavaScript"] }] }, [
			yes("JavaScript", ["JavaScript"]),
			yes("Java", ["Java"]),
		]);
		expect(java.falseYes.map((shown) => shown.term)).toEqual(["Java"]);
	});

	it("keeps C# and C++ apart from C", () => {
		const ad = "C# and C++.";
		const expected = {
			language: "en",
			yes: [
				{ mentions: [{ name: "C#" }], approved: ["C#"] },
				{ mentions: [{ name: "C++" }], approved: ["C++"] },
			],
		};
		expect(counts(score(ad, expected, [yes("C#", ["C#"]), yes("C++", ["C++"])]))).toEqual(ZERO);
		expect(counts(score(ad, expected, [yes("C#", ["C#"]), yes("C++", ["C++"]), yes("C", ["C"])]))).toEqual({ ...ZERO, falseYes: 1 });
		expect(parseExpected({ language: "en", yes: [{ mentions: [{ name: "C" }], approved: ["C"] }] }, ad, SKILLS).ok).toBe(false);
	});

	it("counts a second Yes for one mention as false", () => {
		const result = score(sqlAd, sqlExpected, [yes("SQL", ["MySQL"]), yes("SQL", ["MySQL"])]);
		expect(counts(result)).toEqual({ ...ZERO, falseYes: 1 });
	});

	it("gives the mention to the better of two copies, whatever order they arrive in", () => {
		const good = yes("SQL", ["MySQL"]);
		const bad = yes("sql", ["MongoDB"]);
		for (const results of [
			[good, bad],
			[bad, good],
		]) {
			const result = score(sqlAd, sqlExpected, results);
			expect(counts(result)).toEqual({ ...ZERO, falseYes: 1 });
			expect(result.falseYes).toEqual([{ term: "sql", lines: ["MongoDB"] }]);
		}
	});

	it("finds the assignment that leaves no Yes false, whatever order the results arrive in", () => {
		const ad = "SQL databases, SQL tools";
		const expected = {
			language: "en",
			yes: [
				{ mentions: [{ name: "SQL", within: "SQL databases, SQL tools" }], approved: ["SQL"] },
				{ mentions: [{ name: "databases", within: "SQL databases" }], approved: ["MySQL"] },
			],
		};
		const results = [yes("SQL databases", ["MySQL"]), yes("SQL tools", ["SQL"])];
		expect(counts(score(ad, expected, results))).toEqual(ZERO);
		expect(counts(score(ad, expected, [...results].reverse()))).toEqual(ZERO);
	});

	it("lets one term satisfy two entries, and wants an approved line of each", () => {
		const ad = "Front end: HTML/CSS.";
		const expected = {
			language: "en",
			yes: [
				{ mentions: [{ name: "HTML", within: "HTML/CSS" }], approved: ["HTML"] },
				{ mentions: [{ name: "CSS", within: "HTML/CSS" }], approved: ["CSS"] },
			],
		};
		expect(counts(score(ad, expected, [yes("HTML/CSS", ["HTML", "CSS"])]))).toEqual(ZERO);
		expect(counts(score(ad, expected, [yes("HTML/CSS", ["HTML"])]))).toEqual({ ...ZERO, wrongLines: 1 });
	});

	it("ignores case, whitespace runs, and punctuation at either end, also in Cyrillic", () => {
		const ad = "Опит с  Бази   Данни, React.";
		const expected = { language: "bg", yes: [{ mentions: [{ name: "бази данни" }], approved: ["MySQL"] }] };
		const result = score(ad, expected, [yes("(БАЗИ ДАННИ),", ["MySQL"]), missing("React.")], { language: "bg" });
		expect(counts(result)).toEqual(ZERO);
	});

	it("reports each other kind of error", () => {
		const expected = {
			language: "en",
			yes: [{ mentions: [{ name: "SQL" }], approved: ["MySQL"], wrong: ["MongoDB"], niceToHave: true }],
			nonTech: ["team player"],
		};
		expect(counts(score(sqlAd, expected, []))).toEqual({ ...ZERO, missedYes: 1 });
		expect(counts(score(sqlAd, expected, [yes("SQL", ["PostgreSQL"], true)]))).toEqual({ ...ZERO, wrongLines: 1 });
		expect(counts(score(sqlAd, expected, [yes("SQL", ["MySQL", "MongoDB"], true)]))).toEqual({ ...ZERO, wrongLines: 1 });
		expect(counts(score(sqlAd, expected, [yes("SQL", ["MySQL"])]))).toEqual({ ...ZERO, wrongNiceToHave: 1 });
		expect(counts(score(sqlAd, expected, [yes("SQL", ["MySQL"], true), missing("Team player")]))).toEqual({ ...ZERO, nonTechShown: 1 });

		const dropped = score(sqlAd, expected, [yes("SQL", ["MySQL"], true)], { dropped: ["MariaDB"] });
		expect(counts(dropped)).toEqual({ ...ZERO, termsNotInAd: 1 });
		expect(errorCount(dropped)).toBe(1);

		const language = score(sqlAd, expected, [yes("SQL", ["MySQL"], true)], { language: "bg" });
		expect(counts(language)).toEqual(ZERO);
		expect(language.language).toEqual({ got: "bg", expected: "en" });
		expect(errorCount(language)).toBe(1);
	});
});

describe("parseExpected", () => {
	const entry = (mention: object) => ({ language: "en", yes: [{ mentions: [mention], approved: ["MySQL"] }] });

	it("fills the defaults", () => {
		const parsed = parseExpected(entry({ name: "SQL" }), sqlAd, SKILLS);
		expect(parsed).toEqual({
			ok: true,
			value: { language: "en", yes: [{ mentions: [{ name: "SQL", within: "SQL" }], approved: ["MySQL"], wrong: [], niceToHave: false }], nonTech: [] },
		});
	});

	it.each([
		["a name that is not in the ad", { name: "Rust" }],
		["a within that is not in the ad", { name: "SQL", within: "SQL and Rust" }],
		["a name that is not inside within", { name: "Oracle", within: "SQL" }],
		["a name that is only part of a word in the ad", { name: "Orac" }],
	])("refuses %s", (_, mention) => {
		expect(parseExpected(entry(mention), sqlAd, SKILLS).ok).toBe(false);
	});

	it("refuses a line that is not in the skill list, an unknown key, and a bad language", () => {
		expect(parseExpected({ language: "en", yes: [{ mentions: [{ name: "SQL" }], approved: ["Made-up"] }] }, sqlAd, SKILLS).ok).toBe(false);
		expect(parseExpected({ ...entry({ name: "SQL" }), nontech: [] }, sqlAd, SKILLS).ok).toBe(false);
		expect(parseExpected({ ...entry({ name: "SQL" }), language: "de" }, sqlAd, SKILLS).ok).toBe(false);
	});
});

describe("probes", () => {
	const ad = "Requirements: Oracle Database, Cypress";
	const notOnList = parseMentions([{ name: "Oracle", within: "Oracle Database" }, { name: "Cypress" }], ad);

	it("passes when every listed term is shown as Not on my list", () => {
		if (!notOnList.ok) throw new Error("invalid mentions");
		expect(notShownMissing(notOnList.value, [missing("Oracle Database"), missing("Cypress")])).toEqual([]);
	});

	it("fails on an empty result and on a listed term shown as Yes", () => {
		if (!notOnList.ok) throw new Error("invalid mentions");
		expect(notShownMissing(notOnList.value, [])).toHaveLength(2);
		expect(notShownMissing(notOnList.value, [missing("Oracle Database"), yes("Cypress", ["React"])]).map((m) => m.name)).toEqual(["Cypress"]);
	});

	it("refuses a listed term that is not in the ad", () => {
		expect(parseMentions([{ name: "Vue" }], ad).ok).toBe(false);
	});

	it("accepts exactly the allowed terms, in any order, case and end punctuation", () => {
		expect(shownDifferences(["React", "Rust"], [missing("rust."), yes("React", ["React"])])).toEqual([]);
	});

	it("reports every other shown term, Yes or not, and every allowed term that is absent", () => {
		expect(shownDifferences(["Rust"], [yes("TypeScript", ["JavaScript"]), missing("Rust")])).toEqual(["TypeScript is shown"]);
		expect(shownDifferences(["Rust"], [missing("Vue"), missing("Rust")])).toEqual(["Vue is shown"]);
		expect(shownDifferences(["React", "Rust"], [missing("Rust")])).toEqual(["React is not shown"]);
		expect(shownDifferences(["Rust"], [])).toEqual(["Rust is not shown"]);
	});
});
