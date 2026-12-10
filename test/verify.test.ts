import { describe, expect, it } from "vitest";
import type { Claim } from "@/domain/types";
import { verify } from "@/domain/verify";
import { loadSource, parseSource } from "@/source/load";

const source = parseSource("Tools\t\nHammer\t1\nSaw\t3\nDrill\t2\nPaint\t\nBrush\t2\n");
const claim = (term: string, quotes: string[], niceToHave = false): Claim => ({ term, niceToHave, quotes });

describe("verify", () => {
	it("puts every yes before every missing and otherwise keeps claim order", () => {
		const { results } = verify(
			[claim("glue", []), claim("cutting", ["Saw"]), claim("nails", [], true), claim("painting", ["Brush"])],
			source,
		);
		expect(results.map((r) => [r.term, r.status])).toEqual([
			["cutting", "yes"],
			["painting", "yes"],
			["glue", "missing"],
			["nails", "missing"],
		]);
	});

	it("orders lines strongest first and drops repeated quotes", () => {
		const [result] = verify([claim("tools", ["Hammer", "Drill", "Saw", "Hammer"])], source).results;
		expect(result.status === "yes" && result.lines.map((line) => line.name)).toEqual(["Saw", "Drill", "Hammer"]);
	});

	it("rejects a made-up quote and a category heading, and a claim left with none is missing", () => {
		const { results, rejected } = verify([claim("chisel", ["Chisel", "Tools"], true)], source);
		expect(rejected).toEqual(["Chisel", "Tools"]);
		expect(results).toEqual([{ status: "missing", term: "chisel", niceToHave: true, friendly: "" }]);
	});

	it("takes level and category from the quoted line", () => {
		const [result] = verify([claim("a brush", ["Brush"])], source).results;
		expect(result).toEqual({
			status: "yes",
			term: "a brush",
			niceToHave: false,
			lines: [{ name: "Brush", category: "Paint", level: 2 }],
		});
	});

	it('rejects the quote "Databases & ORMs" against the real career_capital.md', () => {
		const real = loadSource();
		const { results, rejected } = verify([claim("databases", ["Databases & ORMs"])], real);
		expect(rejected).toEqual(["Databases & ORMs"]);
		expect(results[0].status).toBe("missing");
	});
});
