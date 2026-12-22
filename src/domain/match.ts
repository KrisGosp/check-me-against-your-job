import { comparable, findWords } from "@/domain/text";
import type { ExtractedTerm, Result, TermIndex } from "@/domain/types";

export function match(terms: ExtractedTerm[], ad: string, index: TermIndex): { results: Result[]; dropped: string[] } {
	const dropped: string[] = [];
	const inAd = new Map<string, { at: number; term: string; niceToHave: boolean }>();
	for (const { term, niceToHave } of terms) {
		const found = findWords(ad, term);
		if (!found) {
			dropped.push(term);
			continue;
		}
		const key = comparable(term);
		const copy = inAd.get(key);
		if (copy) copy.niceToHave &&= niceToHave;
		else inAd.set(key, { at: found.index, term: found.text, niceToHave });
	}
	const results = [...inAd]
		.sort(([, a], [, b]) => a.at - b.at)
		.map(([key, { term, niceToHave }]): Result => {
			const lines = index.get(key);
			return lines ? { status: "yes", term, niceToHave, lines } : { status: "missing", term, niceToHave };
		});
	return {
		results: [...results.filter((r) => r.status === "yes"), ...results.filter((r) => r.status === "missing")],
		dropped,
	};
}
