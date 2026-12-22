import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { FriendlyLines } from "@/domain/friendly";
import type { Result } from "@/domain/types";
import { Results } from "@/ui/results";

const results: Result[] = [
	{
		status: "yes",
		term: "hand tools",
		niceToHave: false,
		lines: [
			{ name: "Saw", category: "Tools", level: 3 },
			{ name: "Hammer", category: "Tools", level: 1 },
		],
	},
	{ status: "missing", term: "glue", niceToHave: true },
	{ status: "missing", term: "nails", niceToHave: false },
];

const render = (friendly: FriendlyLines) => renderToStaticMarkup(<Results language="en" results={results} friendly={friendly} />);
const FRIENDLY = /<p[^>]*data-friendly=""[^>]*>(.*?)<\/p>/g;
const shownLines = (markup: string) => [...markup.matchAll(FRIENDLY)].map(([, line]) => line);
const readable = (markup: string) => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

it("changes only the friendly lines when the friendly list changes", () => {
	const first = render(["No glue yet.", "Nails hurt."]);
	const second = render(["Maybe next year."]);
	expect(shownLines(first)).toEqual(["No glue yet.", "Nails hurt."]);
	expect(shownLines(second)).toEqual(["Maybe next year.", "Maybe next year."]);

	const [rest, otherRest] = [first, second].map((markup) => markup.replace(FRIENDLY, ""));
	expect(rest).toBe(otherRest);
	expect(readable(rest)).toContain("hand tools Yes Saw, Tools, Strong Hammer, Tools, Basic");
	expect(readable(rest)).toContain("glue Not on my list Nice to have");
	expect(readable(rest)).toContain("nails Not on my list");
});
