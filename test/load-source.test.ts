import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadSource, parseSource } from "@/source/load";

const lf = "Tools\t\nHammer\t1\nSaw\t3\n\nPaint\nBrush\t2\n";

describe("parseSource", () => {
	it("gives the same skills and text for CRLF and LF", () => {
		const fromLf = parseSource(lf);
		const fromCrlf = parseSource(lf.replace(/\n/g, "\r\n"));
		expect(fromCrlf).toEqual(fromLf);
		expect(fromLf.text).toBe(lf);
		expect([...fromLf.skills.values()]).toEqual([
			{ name: "Hammer", category: "Tools", level: 1 },
			{ name: "Saw", category: "Tools", level: 3 },
			{ name: "Brush", category: "Paint", level: 2 },
		]);
	});

	it.each([
		["a level outside 1 to 3", "Tools\nHammer\t4\n", 2],
		["a level that is not a number", "Tools\nHammer\tstrong\n", 2],
		["extra fields", "Tools\nHammer\t1\tlots\n", 2],
		["a skill before any heading", "Hammer\t1\nTools\n", 1],
		["a repeated skill", "Tools\nHammer\t1\nPaint\nHammer\t2\n", 4],
		["a level after a space instead of a tab", "Tools\nSaw\t3\nHammer 1\n", 3],
		["a level with no name", "Tools\n\t2\n", 2],
	])("fails loudly with the line number for %s", (_, text, line) => {
		expect(() => parseSource(text)).toThrow(`line ${line}:`);
	});

	it("fails when there are no skills", () => {
		expect(() => parseSource("Tools\nPaint\n")).toThrow("no skills");
	});
});

describe("loadSource", () => {
	it("reads the whole career_capital.md, normalized to LF", () => {
		const raw = readFileSync("docs/career_capital.md", "utf8");
		const source = loadSource();
		expect(source.text).toBe(raw.replace(/\r\n/g, "\n"));
		expect(source.skills.get("MySQL")).toEqual({ name: "MySQL", category: "Databases & ORMs", level: 3 });
	});
});
