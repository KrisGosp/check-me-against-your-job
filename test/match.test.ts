import { describe, expect, it } from "vitest";
import { match } from "@/domain/match";
import type { ExtractedTerm, Result } from "@/domain/types";
import { loadTermIndex, parseAliases } from "@/source/aliases";
import { parseSource } from "@/source/load";

const index = parseAliases(
	JSON.stringify([
		{ skill: "Hammer", aliases: ["Mallet"], broader: ["hand tools"] },
		{ skill: "Saw", aliases: [], broader: ["hand tools"] },
		{ skill: "Drill", aliases: [], broader: ["hand tools"] },
	]),
	parseSource("Tools\t\nHammer\t1\nSaw\t3\nDrill\t2\nPaint\t\nBrush\t2\n"),
);
const real = loadTermIndex();
const term = (words: string, niceToHave = false): ExtractedTerm => ({ term: words, niceToHave });
const lineNames = (result: Result) => (result.status === "yes" ? result.lines.map((line) => line.name) : result.status);
// Each term stands alone in its own ad.
const realLines = (words: string) => match([term(words)], words, real).results.map(lineNames);

describe("match", () => {
	it("maps an alias to its line, and shows the term as the ad has it", () => {
		expect(match([term("Mallet")], "We need a mallet.", index)).toEqual({
			results: [{ status: "yes", term: "mallet", niceToHave: false, lines: [{ name: "Hammer", category: "Tools", level: 1 }] }],
			dropped: [],
		});
	});

	it("maps a term that no line has to nothing", () => {
		expect(match([term("glue", true)], "glue", index).results).toEqual([{ status: "missing", term: "glue", niceToHave: true }]);
	});

	it("takes the level and the category from each line, strongest first", () => {
		const [result] = match([term("hand tools")], "hand tools", index).results;
		expect(result).toMatchObject({
			status: "yes",
			lines: [
				{ name: "Saw", category: "Tools", level: 3 },
				{ name: "Drill", category: "Tools", level: 2 },
				{ name: "Hammer", category: "Tools", level: 1 },
			],
		});
	});

	it("puts every Yes above every missing term, and otherwise keeps the order of the ad", () => {
		const terms = [term("Brush"), term("nails"), term("Saw"), term("glue")];
		const { results } = match(terms, "glue, Saw, nails, Brush", index);
		expect(results.map((r) => [r.term, r.status])).toEqual([
			["Saw", "yes"],
			["Brush", "yes"],
			["glue", "missing"],
			["nails", "missing"],
		]);
	});

	it("drops a term that is not in the ad, also one that is only inside a longer word", () => {
		const { results, dropped } = match([term("Saw"), term("Drill"), term("Brush")], "Sawdust, Drilling and a Brush", index);
		expect(results.map((r) => r.term)).toEqual(["Brush"]);
		expect(dropped).toEqual(["Saw", "Drill"]);
	});

	it("shows a repeated term once, and as nice-to-have only when every copy is", () => {
		const ad = "Brush needed. A brush and glue are a plus. GLUE!";
		const terms = [term("Brush", true), term("brush."), term("glue", true), term("GLUE", true)];
		expect(match(terms, ad, index).results.map((r) => [r.term, r.niceToHave])).toEqual([
			["Brush", false],
			["glue", true],
		]);
	});
});

describe("match on the real files", () => {
	it('maps "relational databases" to MySQL, then PostgreSQL', () => {
		expect(realLines("relational databases")).toEqual([["MySQL", "PostgreSQL"]]);
	});

	it.each(["Oracle Database", "Microsoft SQL Server", "MariaDB", "Vue", "Cypress"])("does not count a related skill for %s", (words) => {
		expect(realLines(words)).toEqual(["missing"]);
	});

	it.each(["MySQL", "PostgreSQL"])("proves %s only with its own line, never with a broader one", (words) => {
		expect(realLines(words)).toEqual([[words]]);
	});
});
