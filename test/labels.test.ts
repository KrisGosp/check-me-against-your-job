import { describe, expect, it } from "vitest";
import { friendlyLines } from "@/domain/friendly";
import { labels } from "@/domain/labels";

// Every string in a table, with the path of its keys.
function entries(value: unknown, path = ""): [string, string][] {
	if (typeof value === "string") return [[path, value]];
	return Object.entries(value as object).flatMap(([key, child]) => entries(child, `${path}/${key}`));
}

const keys = (value: unknown) => entries(value).map(([path]) => path).sort();

describe("the texts of the results", () => {
	it("has the same labels in both languages", () => {
		expect(keys(labels.bg)).toEqual(keys(labels.en));
	});

	it.each(["en", "bg"] as const)("has at least one friendly line in %s", (language) => {
		expect(friendlyLines[language].length).toBeGreaterThan(0);
	});

	it.each(["en", "bg"] as const)("has no empty text in %s", (language) => {
		expect(entries([labels[language], friendlyLines[language]]).filter(([, text]) => text.trim() === "")).toEqual([]);
	});

	it("has no Latin letter in a Bulgarian text", () => {
		expect(entries([labels.bg, friendlyLines.bg]).filter(([, text]) => /\p{Script=Latin}/u.test(text))).toEqual([]);
	});
});
