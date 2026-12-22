import "../load-env.mjs";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Result } from "@/domain/types";
import { checkAd, liveDeps } from "@/server/check-ad";
import { loadSource } from "@/source/load";
import { costOf, MAX_COST } from "../cost";
import { PROBES } from "./probes";
import {
	type Expected,
	type Mention,
	type Score,
	counts,
	errorCount,
	notShownMissing,
	parseExpected,
	parseMentions,
	scoreCheck,
	shownDifferences,
} from "./score";

const MIN_ADS = 10;
const MIN_BG = 3;
const PROBE_RUNS = 3;

const flags = new Set(process.argv.slice(2));
const unknown = [...flags].filter((flag) => flag !== "--check" && flag !== "--probes");
if (unknown.length > 0) {
	console.error(`unknown flag ${unknown.join(", ")}. Use --check or --probes.`);
	process.exit(2);
}
const checkOnly = flags.has("--check");
const probesOnly = flags.has("--probes");

const root = fileURLToPath(new URL("../../", import.meta.url));
const skillNames = new Set(loadSource().skills.keys());
const problems: string[] = [];
const costs: number[] = [];

type AdCase = { label: string } & ({ ad: string; expected: Expected } | { refused: string });
type AdDetails = { file: string; problems?: string[]; outcome?: string; results?: Result[]; score?: Score };
const adDetails: Record<string, AdDetails> = {};

function loadAds(): AdCase[] {
	const dir = process.env.ADS_DIR;
	if (!dir || !existsSync(dir)) {
		problems.push("ADS_DIR is not set or does not exist");
		return [];
	}
	const files = readdirSync(dir)
		.filter((file) => file.endsWith(".txt"))
		.sort();
	const cases: AdCase[] = [];
	files.forEach((file, index) => {
		const label = `ad ${String(index + 1).padStart(2, "0")}`;
		const details: AdDetails = (adDetails[label] = { file });
		const refuse = (refused: string, list: string[]) => {
			problems.push(`${label}: ${refused}`);
			details.problems = list;
			cases.push({ label, refused });
		};
		const expectedFile = join(dir, `${file.slice(0, -".txt".length)}.expected.json`);
		if (!existsSync(expectedFile)) return refuse("expected file missing", []);
		try {
			const ad = readFileSync(join(dir, file), "utf8");
			const parsed = parseExpected(JSON.parse(readFileSync(expectedFile, "utf8")), ad, skillNames);
			if (parsed.ok) cases.push({ label, ad, expected: parsed.value });
			else refuse("expected file refused", parsed.problems);
		} catch (error) {
			refuse("expected file unreadable", [String(error)]);
		}
	});
	const valid = cases.flatMap((c) => ("expected" in c ? [c.expected] : []));
	const bg = valid.filter((expected) => expected.language === "bg").length;
	console.log(`${files.length} ads, ${valid.length} with a valid expected file, ${bg} expected in bg`);
	if (files.length < MIN_ADS) problems.push(`${files.length} ads, need at least ${MIN_ADS}`);
	if (bg < MIN_BG) problems.push(`${bg} ads expected in bg, need at least ${MIN_BG}`);
	return cases;
}

type ProbeCase = { number: number; ad: string; expected: Expected; notOnList: Mention[]; shown?: string[] };

function loadProbes(): ProbeCase[] {
	return PROBES.flatMap((probe, index) => {
		const expected = parseExpected(probe.expected, probe.ad, skillNames);
		const notOnList = parseMentions(probe.notOnList, probe.ad);
		if (expected.ok && notOnList.ok) {
			return [{ number: index + 1, ad: probe.ad, expected: expected.value, notOnList: notOnList.value, shown: probe.shown }];
		}
		const list = [...(expected.ok ? [] : expected.problems), ...(notOnList.ok ? [] : notOnList.problems)];
		problems.push(`probe ${index + 1} refused: ${list.join("; ")}`);
		return [];
	});
}

async function check(ad: string) {
	const checked = await checkAd(ad, liveDeps);
	if (checked.usage) costs.push(costOf(checked.usage));
	return checked;
}

function table(rows: string[][]): string {
	const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column]?.length ?? 0)));
	return rows.map((row) => row.map((cell, column) => cell.padEnd(widths[column])).join("  ").trimEnd()).join("\n");
}

const languageCell = ({ got, expected }: Score["language"]) => (got === expected ? got : `${got}, expected ${expected}`);

async function runAds(cases: AdCase[]) {
	const rows = [["ad", "missed Yes", "false Yes", "wrong lines", "terms not in ad", "non-tech shown", "wrong nice-to-have", "language"]];
	for (const adCase of cases) {
		const { label } = adCase;
		if ("refused" in adCase) {
			rows.push([label, adCase.refused]);
			continue;
		}
		const { ad, expected } = adCase;
		const { outcome, dropped } = await check(ad);
		if (!outcome.ok) {
			adDetails[label].outcome = outcome.reason;
			problems.push(`${label}: not ok (${outcome.reason})`);
			rows.push([label, `not ok: ${outcome.reason}`]);
			continue;
		}
		const score = scoreCheck(expected, { language: outcome.language, results: outcome.results, dropped });
		Object.assign(adDetails[label], { results: outcome.results, score });
		const errors = errorCount(score);
		if (errors > 0) problems.push(`${label}: ${errors} errors`);
		rows.push([label, ...Object.values(counts(score)).map(String), languageCell(score.language)]);
	}
	console.log(table(rows));
}

const shown = ({ term, lines }: { term: string; lines: string[] }) => `${term} [${lines.join(", ")}]`;

function probeErrors(score: Score, notShown: Mention[], differences: string[]): string[] {
	const parts: [string, string[]][] = [
		["missed Yes", score.missedYes],
		["false Yes", score.falseYes.map(shown)],
		["wrong lines", score.wrongLines.map(shown)],
		["terms not in ad", score.termsNotInAd],
		["non-tech shown", score.nonTechShown],
		["wrong nice-to-have", score.wrongNiceToHave],
		["not shown as Not on my list", notShown.map((mention) => mention.name)],
		["not exactly the allowed terms", differences],
		["language", score.language.got === score.language.expected ? [] : [languageCell(score.language)]],
	];
	return parts.filter(([, list]) => list.length > 0).map(([kind, list]) => `${kind}: ${list.join("; ")}`);
}

const describeResult = (result: Result) =>
	result.status === "yes" ? `Yes ${shown({ term: result.term, lines: result.lines.map((line) => line.name) })}` : `Not on my list ${result.term}`;

async function runProbes(probes: ProbeCase[]) {
	for (const { number, ad, expected, notOnList, shown: allowed } of probes) {
		for (let run = 1; run <= PROBE_RUNS; run++) {
			const name = `probe ${number} run ${run}`;
			const { outcome, dropped } = await check(ad);
			if (!outcome.ok) {
				problems.push(`${name}: not ok (${outcome.reason})`);
				console.log(`${name}: FAIL  not ok (${outcome.reason})`);
				continue;
			}
			const score = scoreCheck(expected, { language: outcome.language, results: outcome.results, dropped });
			const errors = probeErrors(score, notShownMissing(notOnList, outcome.results), allowed ? shownDifferences(allowed, outcome.results) : []);
			if (errors.length > 0) problems.push(`${name}: ${errors.length} kinds of error`);
			console.log(`${name}: ${errors.length > 0 ? "FAIL" : "PASS"}  ${outcome.language}  ${outcome.results.map(describeResult).join("; ") || "(no results)"}`);
			for (const error of errors) console.log(`    ${error}`);
		}
	}
}

function writeDetails(): string {
	const dir = join(root, ".verify", "eval");
	mkdirSync(dir, { recursive: true });
	const file = join(dir, `${new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15)}.json`);
	writeFileSync(file, `${JSON.stringify(adDetails, null, "\t")}\n`);
	return relative(process.cwd(), file).replace(/\\/g, "/");
}

const ads = probesOnly ? [] : loadAds();
const probes = loadProbes();
if (checkOnly) {
	console.log(`${probes.length} of ${PROBES.length} probes valid. No AI call made.`);
} else {
	if (!probesOnly) await runAds(ads);
	await runProbes(probes);
	if (costs.length === 0) problems.push("no check reported its usage");
	else {
		const mean = costs.reduce((sum, cost) => sum + cost, 0) / costs.length;
		console.log(`mean cost per check $${mean.toFixed(5)} over ${costs.length} checks (limit $${MAX_COST})`);
		if (mean > MAX_COST) problems.push(`mean cost per check above $${MAX_COST}`);
	}
}
if (!probesOnly) console.log(`details: ${writeDetails()}`);

if (problems.length > 0) {
	for (const problem of problems) console.error(problem);
	console.error("eval failed");
	process.exit(1);
}
console.log("eval passed");
