import { describe, expect, it } from "vitest";
import { comparable } from "@/domain/text";
import type { AliasEntry, TermIndex } from "@/domain/types";
import { loadTermIndex, parseAliases } from "@/source/aliases";
import { loadSource, parseSource } from "@/source/load";

const source = parseSource("Tools\nHammer\t1\nSaw\t3\nDrill\t2\nPaint\nBrush\t2\nRoller (wide)\t3\n");
const entry = (skill: string, aliases: string[] = [], broader: string[] = []): AliasEntry => ({ skill, aliases, broader });
const parse = (...entries: unknown[]) => parseAliases(JSON.stringify(entries), source);
const linesFor = (index: TermIndex, term: string) => index.get(comparable(term))?.map((line) => line.name);

describe("parseAliases", () => {
	it("maps a skill name, an alias and a broader term to the line, whatever the case and end punctuation", () => {
		const index = parse(entry("Hammer", ["Mallet"], ["hand tool"]));
		for (const term of ["Hammer", "hammer.", "MALLET", "(Hand  tool)"]) expect(linesFor(index, term)).toEqual(["Hammer"]);
		expect(linesFor(index, "Chisel")).toBeUndefined();
	});

	it("maps a skill that has no entry by its name", () => {
		expect(linesFor(parse(), "roller (wide)")).toEqual(["Roller (wide)"]);
	});

	it("gives the lines of a shared broader term strongest first, then in list order, whatever the file order", () => {
		const index = parse(
			entry("Brush", [], ["thing"]),
			entry("Roller (wide)", [], ["Thing"]),
			entry("Hammer", [], ["thing."]),
			entry("Drill", [], ["thing"]),
			entry("Saw", [], ["thing"]),
		);
		expect(linesFor(index, "thing")).toEqual(["Saw", "Roller (wide)", "Drill", "Brush", "Hammer"]);
	});

	it("lists a line once when its own terms repeat", () => {
		const index = parse(entry("Saw", ["saw", "Blade", "blade."], ["Blade", "Saw"]));
		expect(linesFor(index, "saw")).toEqual(["Saw"]);
		expect(linesFor(index, "blade")).toEqual(["Saw"]);
	});

	it("accepts a broader term that equals another line's name, and gives both lines", () => {
		expect(linesFor(parse(entry("Hammer", [], ["Drill"])), "drill")).toEqual(["Drill", "Hammer"]);
	});

	it.each([
		["a skill line that is not in the list", [entry("Chisel")], "Chisel"],
		["a skill line in another case", [entry("hammer")], "hammer"],
		["a category heading", [entry("Tools")], "Tools"],
		["two entries for one skill line", [entry("Saw", ["Blade"]), entry("Saw", ["Cutter"])], "Saw"],
		["an alias on two lines", [entry("Hammer", ["Mallet"]), entry("Saw", ["Mallet"])], "Saw"],
		["an alias on two lines in another case", [entry("Hammer", ["Mallet"]), entry("Saw", ["MALLET"])], "Saw"],
		["an alias on two lines with end punctuation", [entry("Hammer", ["Mallet"]), entry("Saw", ["(Mallet)."])], "Saw"],
		["an alias equal to another line's name", [entry("Hammer", ["Saw"])], "Hammer"],
		["an alias equal to another line's name in another case", [entry("Hammer", ["sAW"])], "Hammer"],
		["an alias equal to another line's name with end punctuation", [entry("Hammer", ["Saw!"])], "Hammer"],
		["an alias equal to the name of a later line whose own end is punctuation", [entry("Hammer", ["roller (wide"])], "Hammer"],
		["an alias of only punctuation", [entry("Hammer", ["-"])], "Hammer"],
		["an empty broader term", [entry("Hammer", [], [""])], "Hammer"],
	])("refuses %s and names the entry", (_, entries, named) => {
		expect(() => parse(...entries)).toThrow(`Alias entry "${named}"`);
	});

	it.each([
		["a missing field", { skill: "Saw", aliases: [] }],
		["an unknown field", { ...entry("Saw"), notes: "" }],
		["an alias that is not text", { skill: "Saw", aliases: [1], broader: [] }],
	])("refuses %s and gives the entry's number", (_, bad) => {
		expect(() => parse(entry("Hammer"), bad)).toThrow("entry 2");
	});

	it("refuses a file that is not a list of entries", () => {
		expect(() => parseAliases("{}", source)).toThrow();
		expect(() => parseAliases("not json", source)).toThrow();
	});

	it('refuses "Databases & ORMs" against the real career_capital.md', () => {
		expect(() => parseAliases(JSON.stringify([entry("Databases & ORMs")]), loadSource())).toThrow('"Databases & ORMs"');
	});
});

describe("loadTermIndex", () => {
	it("loads the real skill_aliases.json", () => {
		const index = loadTermIndex();
		for (const skill of loadSource().skills.values()) expect(index.get(comparable(skill.name))).toContainEqual(skill);
	});

	it('maps "TypeScript" to its line on the real files', () => {
		expect(linesFor(loadTermIndex(), "TypeScript")).toEqual(["TypeScript (strict)"]);
	});
});
