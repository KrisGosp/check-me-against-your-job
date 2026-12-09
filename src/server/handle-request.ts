import { MAX_CHARS, countChars } from "@/domain/limits";
import type { RateLimiter } from "@/domain/rate-limit";
import type { Checked } from "@/domain/types";
import { checkAd, type CheckDeps } from "@/server/check-ad";

export type RequestDeps = CheckDeps & { limiter: RateLimiter; now: () => number };

function refused(reason: "empty" | "too_long" | "rate_limited"): Checked {
	return { outcome: { ok: false, reason }, rejected: [] };
}

export async function handleRequest(body: unknown, visitor: string, deps: RequestDeps): Promise<Checked> {
	const ad = typeof body === "object" && body !== null && "ad" in body && typeof body.ad === "string" ? body.ad : "";
	if (ad.trim() === "") return refused("empty");
	if (countChars(ad) > MAX_CHARS) return refused("too_long");
	if (!deps.limiter.take(visitor, deps.now())) return refused("rate_limited");
	return checkAd(ad, deps);
}
