import { createExtractor } from "@/ai/extractor";
import { match } from "@/domain/match";
import type { Checked, Extraction, Extractor, TermIndex } from "@/domain/types";
import { loadTermIndex } from "@/source/aliases";

export type CheckDeps = { extractor: Extractor; loadTermIndex: () => TermIndex };

export const liveDeps: CheckDeps = { extractor: createExtractor(), loadTermIndex };

// Never log the message or the error itself: an auth or header error can echo the API key.
function describe(error: unknown): string {
	const name = error instanceof Error ? error.name : typeof error;
	const status = typeof error === "object" && error !== null && "status" in error ? ` HTTP ${String(error.status)}` : "";
	return `${name}${status}`;
}

export async function checkAd(ad: string, deps: CheckDeps): Promise<Checked> {
	const index = deps.loadTermIndex();
	let extraction: Extraction;
	try {
		extraction = await deps.extractor(ad);
	} catch (error) {
		console.error(`Extraction failed: ${describe(error)}`);
		return { outcome: { ok: false, reason: "unavailable" }, dropped: [] };
	}
	const { results, dropped } = match(extraction.terms, ad, index);
	return { outcome: { ok: true, language: extraction.language, results }, dropped, usage: extraction.usage };
}
