// Time POST /api/check with a refused 10,001-character ad against the recorded server.
// Usage: node .claude/skills/verify-job-check/scripts/perf-long-ad.mjs [--run <id>|latest] [--n 20] [--limit-ms 500]
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { parseArgs, readServer, runDir, stamp, writeResult } from "./lib.mjs";

const args = parseArgs();
const n = Number(args.n ?? 20);
const limitMs = Number(args["limit-ms"] ?? 500);
const { id, dir: run } = runDir(args.run);
const server = readServer(run);
const dir = join(run, `perf-long-ad-${stamp()}`);

// Made-up text, ASCII only, so 10,001 characters are 10,001 code points.
const ad = "Wanted: someone who builds tidy web pages and writes clear notes. ".repeat(200).slice(0, 10_001);

const samples = [];
for (let i = 1; i <= n; i++) {
	const started = performance.now();
	const response = await fetch(`${server.url}/api/check`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ ad }),
	});
	const body = await response.text();
	const ms = performance.now() - started;
	samples.push({ i, ms: Math.round(ms * 10) / 10, status: response.status, body });
	console.log(`#${String(i).padStart(2)}  ${samples.at(-1).ms.toFixed(1)} ms  ${response.status}  ${body}`);
}

// Nearest-rank percentile: the ceil(0.95 * n)-th smallest sample.
const sorted = samples.map((s) => s.ms).sort((a, b) => a - b);
const p95 = sorted[Math.ceil(0.95 * sorted.length) - 1];
const median = sorted[Math.floor((sorted.length - 1) / 2)];
console.log(`n=${n} min=${sorted[0]} median=${median} p95=${p95} max=${sorted.at(-1)} ms (limit ${limitMs} ms)`);

const ok = writeResult(
	dir,
	`perf-long-ad on ${server.url} (${server.mode}, run ${id})`,
	[
		{ name: "ad is 10,001 characters", pass: Array.from(ad).length === 10_001, detail: Array.from(ad).length },
		{
			name: "every response is the too_long refusal",
			pass: samples.every((s) => s.status === 400 && JSON.parse(s.body).reason === "too_long"),
			detail: [...new Set(samples.map((s) => `${s.status} ${s.body}`))].join("; "),
		},
		{ name: `p95 at or under ${limitMs} ms`, pass: p95 <= limitMs, detail: `p95 ${p95} ms over ${n} requests` },
	],
	{ n, limitMs, p95, median, min: sorted[0], max: sorted.at(-1), samples },
);
process.exit(ok ? 0 : 1);
