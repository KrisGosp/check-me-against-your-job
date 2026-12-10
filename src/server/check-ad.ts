import { createMatcher } from "@/ai/matcher";
import type { Checked, Matcher, Matching, SkillSource } from "@/domain/types";
import { verify } from "@/domain/verify";
import { loadSource } from "@/source/load";

export type CheckDeps = { matcher: Matcher; loadSource: () => SkillSource };

export const liveDeps: CheckDeps = { matcher: createMatcher(), loadSource };

// Never log the message or the error itself: an auth or header error can echo the API key.
function describe(error: unknown): string {
	const name = error instanceof Error ? error.name : typeof error;
	const status = typeof error === "object" && error !== null && "status" in error ? ` HTTP ${String(error.status)}` : "";
	return `${name}${status}`;
}

export async function checkAd(ad: string, deps: CheckDeps): Promise<Checked> {
	const source = deps.loadSource();
	let matching: Matching;
	try {
		matching = await deps.matcher(ad, source);
	} catch (error) {
		console.error(`Matching failed: ${describe(error)}`);
		return { outcome: { ok: false, reason: "unavailable" }, rejected: [] };
	}
	const { results, rejected } = verify(matching.claims, source);
	return { outcome: { ok: true, language: matching.language, results }, rejected, usage: matching.usage };
}
