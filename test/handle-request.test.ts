import { describe, expect, it } from "vitest";
import { WINDOW_MS } from "@/domain/limits";
import { createRateLimiter } from "@/domain/rate-limit";
import type { Matcher } from "@/domain/types";
import { handleRequest, type RequestDeps } from "@/server/handle-request";
import { parseSource } from "@/source/load";

function setup() {
	const calls: string[] = [];
	const matcher: Matcher = async (ad) => {
		calls.push(ad);
		return { language: "en", claims: [], usage: { inputTokens: 0, outputTokens: 0 } };
	};
	const clock = { now: 0 };
	const deps: RequestDeps = {
		matcher,
		loadSource: () => parseSource("Tools\nHammer\t1\n"),
		limiter: createRateLimiter(),
		now: () => clock.now,
	};
	const check = async (ad: unknown, visitor = "visitor-a") => (await handleRequest({ ad }, visitor, deps)).outcome;
	return { calls, clock, check };
}

const accepted = { ok: true, language: "en", results: [] };

describe("handleRequest", () => {
	it("refuses an empty or whitespace-only ad", async () => {
		const { check } = setup();
		expect(await check("")).toEqual({ ok: false, reason: "empty" });
		expect(await check(" \n\t ")).toEqual({ ok: false, reason: "empty" });
		expect(await check(undefined)).toEqual({ ok: false, reason: "empty" });
	});

	it("accepts 10,000 characters and refuses 10,001 without calling the matcher", async () => {
		const { calls, check } = setup();
		expect(await check("a".repeat(10_000))).toEqual(accepted);
		expect(await check("a".repeat(10_001))).toEqual({ ok: false, reason: "too_long" });
		expect(calls).toEqual(["a".repeat(10_000)]);
	});

	it("counts code points, not UTF-16 units", async () => {
		const { check } = setup();
		expect(await check("😀".repeat(10_000))).toEqual(accepted);
		expect(await check("😀".repeat(10_001))).toEqual({ ok: false, reason: "too_long" });
	});

	it("refuses the 11th check in an hour and allows one after the window", async () => {
		const { clock, check } = setup();
		for (let i = 0; i < 10; i++) {
			clock.now = i * 1000;
			expect(await check("ad")).toEqual(accepted);
		}
		clock.now = WINDOW_MS - 1;
		expect(await check("ad")).toEqual({ ok: false, reason: "rate_limited" });
		clock.now = WINDOW_MS;
		expect(await check("ad")).toEqual(accepted);
	});

	it("does not limit a second visitor", async () => {
		const { check } = setup();
		for (let i = 0; i < 10; i++) await check("ad", "visitor-a");
		expect(await check("ad", "visitor-a")).toEqual({ ok: false, reason: "rate_limited" });
		expect(await check("ad", "visitor-b")).toEqual(accepted);
	});

	it("does not spend a check on a refused long or empty ad", async () => {
		const { check } = setup();
		for (let i = 0; i < 5; i++) {
			await check("a".repeat(10_001));
			await check("   ");
		}
		for (let i = 0; i < 10; i++) expect(await check("ad")).toEqual(accepted);
		expect(await check("ad")).toEqual({ ok: false, reason: "rate_limited" });
	});
});
