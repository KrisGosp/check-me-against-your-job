import type { Outcome } from "@/domain/types";

export const MAX_CHARS = 10_000;
export const CHECKS_PER_WINDOW = 10;
export const WINDOW_MS = 60 * 60 * 1000;

export function countChars(text: string): number {
	return Array.from(text).length;
}

export type Refusal = Extract<Outcome, { ok: false }>["reason"];

export const refusalMessages: Record<Refusal, string> = {
	empty: "Paste a job ad first.",
	too_long: `This ad is too long. Paste at most ${MAX_CHARS.toLocaleString("en-US")} characters.`,
	rate_limited: `You have used all ${CHECKS_PER_WINDOW} checks for this hour. Try again later.`,
	unavailable: "Checking is not available right now. Try again later.",
};
