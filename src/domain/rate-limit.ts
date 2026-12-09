import { CHECKS_PER_WINDOW, WINDOW_MS } from "@/domain/limits";

export type RateLimiter = { take(visitor: string, now: number): boolean };

export function createRateLimiter(limit = CHECKS_PER_WINDOW, windowMs = WINDOW_MS): RateLimiter {
	const hits = new Map<string, number[]>();
	return {
		take(visitor, now) {
			const recent = (hits.get(visitor) ?? []).filter((at) => now - at < windowMs);
			const allowed = recent.length < limit;
			if (allowed) recent.push(now);
			hits.set(visitor, recent);
			return allowed;
		},
	};
}
