import { describe, expect, it } from "vitest";
import { liveAds } from "../scripts/live-ads.mjs";

describe("liveAds", () => {
	it("reads the five PR3 results ads from docs/PLAN.md", () => {
		const ads = liveAds();
		expect(ads).toHaveLength(5);
		for (const ad of ads) expect(ad.length).toBeGreaterThan(0);
	});
});
