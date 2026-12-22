import { describe, expect, it } from "vitest";
import { liveAds } from "../scripts/live-ads.mjs";

describe("liveAds", () => {
	it("gives five distinct ads, one of them in Bulgarian", () => {
		const ads = liveAds();
		expect(new Set(ads).size).toBe(5);
		for (const ad of ads) expect(ad.trim()).not.toBe("");
		expect(ads.filter((ad) => /\p{Script=Cyrillic}/u.test(ad))).toHaveLength(1);
	});
});
