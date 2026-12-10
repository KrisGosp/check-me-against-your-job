import { readFileSync } from "node:fs";

// The ads stay in docs/PLAN.md only; this reads them at run time so no copy is committed.
export function liveAds() {
	const plan = readFileSync(new URL("../docs/PLAN.md", import.meta.url), "utf8");
	const ads = [...plan.matchAll(/^- \[[ x]\] `results`: "(.+?)"\.? Pass:/gm)].map((match) => match[1]);
	if (ads.length !== 5) throw new Error(`Expected 5 PR3 results ads in docs/PLAN.md, found ${ads.length}`);
	return ads;
}
