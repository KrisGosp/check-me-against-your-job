import "./load-env.mjs";
import { checkAd, liveDeps } from "@/server/check-ad";
import { liveAds } from "./live-ads.mjs";

const RUNS = 5;
const MAX_MEDIAN_MS = 15_000;
const MAX_COST = 0.005;
const PRICE_PER_TOKEN = { input: 0.1 / 1e6, output: 0.5 / 1e6 };

const [ad] = liveAds();
const times: number[] = [];
const costs: number[] = [];
let failed = false;

for (let run = 1; run <= RUNS; run++) {
	const start = performance.now();
	const { outcome, rejected, usage } = await checkAd(ad, liveDeps);
	const ms = performance.now() - start;
	times.push(ms);
	if (!outcome.ok || !usage) {
		failed = true;
		console.log(`run ${run}: ${Math.round(ms)} ms, not ok (${outcome.ok ? "no usage" : outcome.reason})`);
		continue;
	}
	const cost = usage.inputTokens * PRICE_PER_TOKEN.input + usage.outputTokens * PRICE_PER_TOKEN.output;
	costs.push(cost);
	const count = (status: string) => outcome.results.filter((result) => result.status === status).length;
	console.log(
		`run ${run}: ${Math.round(ms)} ms, ${usage.inputTokens} in / ${usage.outputTokens} out tokens, ` +
			`$${cost.toFixed(5)}, ${count("yes")} yes, ${count("missing")} missing, ${rejected.length} rejected`,
	);
}

const sorted = [...times].sort((a, b) => a - b);
const median = sorted[Math.floor(sorted.length / 2)];
const costPerCheck = costs.length > 0 ? costs.reduce((sum, cost) => sum + cost, 0) / costs.length : Infinity;
console.log(`median ${Math.round(median)} ms, spread ${Math.round(sorted[0])} to ${Math.round(sorted.at(-1)!)} ms`);
console.log(`cost per check $${costPerCheck.toFixed(5)} (mean of ${costs.length}), max $${Math.max(...costs).toFixed(5)}`);

const problems = [
	failed && "a run was not ok",
	median > MAX_MEDIAN_MS && `median above ${MAX_MEDIAN_MS} ms`,
	costPerCheck > MAX_COST && `cost per check above $${MAX_COST}`,
].filter(Boolean);
if (problems.length > 0) {
	console.error(`measure failed: ${problems.join(", ")}`);
	process.exit(1);
}
