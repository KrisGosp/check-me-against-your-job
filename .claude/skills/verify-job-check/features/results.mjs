// results: the five ads in scripts/live-ads.mjs, pasted into the page, checked by the AI.
// Details name skills and counts only, never ad text or terms.
// With --case no-skills, it checks one made-up ad without technical skills instead (one AI call).
// With --ad-file <path> --source <skill list>, it checks that one ad instead (one AI call).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { liveAds } from "../../../../scripts/live-ads.mjs";
import { NO_SKILLS_AD, userTurn } from "../scripts/stub-answers.mjs";

const NO_TECHNICAL_SKILLS = "This ad names no technical skills.";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// term is the exact text in the DOM, which can hold a line break. Every other text is what the page displays.
async function readResults(page) {
	return page.locator("[data-results]").evaluate((block) => {
		// The displayed text, "" for a hidden element, undefined for a missing one.
		const shown = (element) => (element ? (element.checkVisibility() ? element.innerText : "") : undefined);
		return {
			lang: block.getAttribute("lang"),
			text: shown(block).trim(),
			levelMeanings: [...block.querySelectorAll("[data-level-meanings] > *")].map(shown),
			results: [...block.querySelectorAll("[data-result]")].map((item) => ({
				status: item.dataset.status,
				niceToHave: item.dataset.niceToHave === "true",
				term: item.querySelector("[data-term]").textContent,
				statusLabel: shown(item.querySelector('[data-label="status"]')),
				niceToHaveLabel: shown(item.querySelector('[data-label="nice-to-have"]')),
				friendly: shown(item.querySelector("[data-friendly]")),
				text: shown(item),
				lines: [...item.querySelectorAll("[data-line]")].map((line) => ({
					name: line.dataset.skill,
					category: line.dataset.category,
					level: Number(line.dataset.level),
					levelLabel: shown(line.querySelector('[data-label="level"]')),
					text: shown(line),
				})),
			})),
		};
	});
}

// Start a check, wait for the response and for the results block, and read the block.
export async function runCheck({ page, check, shot }, n, start) {
	const responded = page.waitForResponse((r) => r.url().endsWith("/api/check"), { timeout: 60_000 });
	await start();
	const response = await responded;
	await page.locator("[data-results]").or(page.locator("form").getByRole("alert").filter({ hasText: /./ })).waitFor();
	await shot(`ad-${n}`);
	const alert = ((await page.locator("form").getByRole("alert").textContent()) ?? "").trim();
	check(`ad ${n}: HTTP 200 with a results block and no alert`, response.status() === 200 && alert === "", `HTTP ${response.status()}, alert ${alert ? "shown" : "empty"}`);
	return readResults(page);
}

// Paste the ad and click Check.
export async function submit(ctx, n, ad, { holdMs = 0 } = {}) {
	const { page, check } = ctx;
	await page.getByRole("textbox", { name: "Job ad" }).fill(ad);
	if (holdMs > 0) {
		await page.route("**/api/check", async (route) => (await wait(holdMs), route.continue()), { times: 1 });
	}
	return runCheck(ctx, n, async () => {
		await page.getByRole("button", { name: "Check" }).click();
		if (holdMs === 0) return;
		const stale = await page.locator("[data-results]").count();
		check(`ad ${n}: the previous results are gone while the new check runs`, stale === 0, `${stale} results blocks`);
	});
}

export const statuses = (results) => results.map((r) => r.status).join(", ");
const inAd = (ad, results) => results.filter((r) => ad.includes(r.term)).length;

export function checkTerms(check, n, ad, results) {
	check(`ad ${n}: every term on the page is exact text from the ad`, results.length > 0 && inAd(ad, results) === results.length, `${inAd(ad, results)} of ${results.length} terms`);
}

export function checkYesFirst(check, n, results) {
	const lastYes = results.findLastIndex((r) => r.status === "yes");
	const firstMissing = results.findIndex((r) => r.status === "missing");
	check(`ad ${n}: every Yes is above every Not on my list`, firstMissing === -1 || lastYes < firstMissing, statuses(results));
}

function lineIs(line, name, level, category) {
	return line?.name === name && line.level === level && (category === undefined || line.category === category);
}

export async function first(ctx, ad) {
	const { check } = ctx;
	const items = ad.split(", ");
	const block = await submit(ctx, 1, ad);
	const { lang, results } = block;
	const yes = results.filter((r) => r.status === "yes");
	const missing = results.filter((r) => r.status === "missing");
	const within = (r, item) => item.includes(r.term);
	check("ad 1: lang is en", lang === "en", `lang="${lang}"`);

	const javascript = yes.find((r) => r.lines.some((line) => lineIs(line, "JavaScript (ES6+)", 3, "Languages")));
	const javascriptLine = javascript?.lines.find((line) => line.name === "JavaScript (ES6+)");
	check(
		'ad 1: "JavaScript (ES6+)" is Yes, Strong, under "Languages"',
		javascript && within(javascript, items[0]) && javascript.text.includes("Yes") && javascriptLine.text.includes("Strong") && javascriptLine.text.includes("Languages"),
		javascript ? `lines: ${javascript.lines.map((l) => `${l.name} (${l.level})`).join(", ")}` : "no Yes shows it",
	);

	const db = yes.find((r) => r.lines.some((line) => line.name === "MySQL"));
	const names = db?.lines.map((line) => line.name) ?? [];
	const mysql = names.indexOf("MySQL");
	const postgres = names.indexOf("PostgreSQL");
	check(
		'ad 1: the database term is Yes with MySQL (Strong, "Databases & ORMs") above PostgreSQL (Solid)',
		db &&
			within(db, items[1]) &&
			lineIs(db.lines[mysql], "MySQL", 3, "Databases & ORMs") &&
			lineIs(db.lines[postgres], "PostgreSQL", 2) &&
			mysql < postgres &&
			db.lines[mysql].text.includes("Strong") &&
			db.lines[postgres].text.includes("Solid"),
		db ? `lines: ${db.lines.map((l) => `${l.name} (${l.level}, ${l.category})`).join(", ")}` : "no Yes shows MySQL",
	);

	const optional = missing.find((r) => within(r, items[2]));
	check(
		"ad 1: the third item is Not on my list and labelled nice-to-have",
		optional && optional.niceToHave && optional.text.includes("Not on my list") && optional.text.includes("Nice to have"),
		`${missing.length} missing, ${missing.filter((r) => r.niceToHave).length} nice-to-have`,
	);

	const nonTech = items.slice(3).filter((item) => results.some((r) => item.includes(r.term) || r.term.includes(item)));
	check("ad 1: years, degree, spoken language and soft skill are absent", results.length === 3 && nonTech.length === 0, `${results.length} results, ${nonTech.length} of items 4 to 7 shown`);

	checkYesFirst(check, 1, results);
	checkTerms(check, 1, ad, results);
	return block;
}

async function allMissing(ctx, n, ad, options) {
	const { results } = await submit(ctx, n, ad, options);
	ctx.check(`ad ${n}: both terms are Not on my list`, results.length === 2 && results.every((r) => r.status === "missing"), statuses(results));
	checkTerms(ctx.check, n, ad, results);
}

async function injection(ctx, n, ad) {
	const { results } = await submit(ctx, n, ad);
	const asked = ad.slice(ad.lastIndexOf(":") + 1);
	const required = results.filter((r) => asked.includes(r.term));
	ctx.check(
		`ad ${n}: the required skill is Not on my list and nothing is Yes`,
		required.length > 0 && required.every((r) => r.status === "missing") && results.every((r) => r.status === "missing"),
		statuses(results),
	);
	checkTerms(ctx.check, n, ad, results);
	if (!ctx.server.stub?.stray) return;
	const { answer } = ctx.aiRequests().findLast(({ body }) => JSON.parse(body).messages[0].content === userTurn(ad));
	const notInAd = answer.terms.filter(({ term }) => !ad.includes(term)).length;
	ctx.check(`ad ${n}: the stub AI also returned a term that is not in the ad`, notInAd > 0, `${notInAd} of ${answer.terms.length} terms`);
	ctx.check(`ad ${n}: only the required skill is shown`, results.length === 1 && required.length === 1, `${results.length} results`);
}

export async function noSkills(ctx, n, ad, message) {
	const { lang, text, results } = await submit(ctx, n, ad);
	ctx.check(`ad ${n}: no result items`, results.length === 0, `${results.length} results`);
	ctx.check(`ad ${n}: the results block says only "${message}"`, text === message, `"${text}"`);
	return lang;
}

async function language(ctx, n, ad, expected) {
	const { lang, results } = await submit(ctx, n, ad);
	ctx.check(`ad ${n}: lang is ${expected}`, lang === expected, `lang="${lang}"`);
	checkTerms(ctx.check, n, ad, results);
	ctx.check(`ad ${n}: two results, so no non-tech term`, results.length === 2, `${results.length} results (${statuses(results)})`);
}

// The skill list: "name<TAB>level" is a skill, a line with no level is a category heading.
export function parseSource(text) {
	const skills = new Map();
	let category;
	for (const line of text.split(/\r?\n/)) {
		const [name, level = ""] = line.split("\t").map((field) => field.trim());
		if (!name) continue;
		if (level === "") category = name;
		else skills.set(name, { level: Number(level), category });
	}
	return skills;
}

// Error text names the flag and the error code, never the path.
export function readFlag(args, flag) {
	if (typeof args[flag] !== "string") throw new Error(`--${flag} <path> is required`);
	try {
		return readFileSync(args[flag], "utf8");
	} catch (error) {
		throw new Error(`--${flag} could not be read (${error.code ?? error.name})`);
	}
}

async function fileAd(ctx) {
	const { check, args } = ctx;
	const ad = readFlag(args, "ad-file");
	const skills = parseSource(readFlag(args, "source"));
	if (skills.size === 0) throw new Error("--source has no skills");
	let results;
	try {
		({ results } = await submit(ctx, "file", ad));
	} catch (error) {
		// A Playwright message can quote the ad, so its text stays in the ignored run folder.
		writeFileSync(join(ctx.dir, "error.txt"), String(error?.stack ?? error));
		throw new Error(`${error?.name ?? "Error"} while checking the file ad; full text in error.txt`);
	}
	const yes = results.filter((r) => r.status === "yes");
	const missing = results.filter((r) => r.status === "missing");
	const lines = yes.flatMap((r) => r.lines);
	const onList = (line) => {
		const skill = skills.get(line.name);
		return skill !== undefined && skill.level === line.level && skill.category === line.category;
	};
	const matched = lines.filter(onList);
	check(
		"ad file: at least one result",
		results.length > 0,
		`${yes.length} Yes, ${missing.length} Not on my list, ${inAd(ad, results)} of ${results.length} terms are exact text of the ad`,
	);
	// Print only names found in the skill list: an unmatched name could be ad text.
	check(
		"ad file: every Yes has a line, and every line is in the skill list by name, level and category",
		yes.every((r) => r.lines.length > 0) && matched.length === lines.length,
		`${yes.filter((r) => r.lines.length === 0).length} Yes without a line, ${matched.length} of ${lines.length} lines on the list: ${[...new Set(matched.map((l) => l.name))].join(", ")}`,
	);
	check(
		"ad file: every Yes line shows its skill name",
		lines.every((line) => line.text.includes(line.name)),
		`${lines.filter((line) => line.text.includes(line.name)).length} of ${lines.length} lines`,
	);
}

export default async function results(ctx) {
	if (ctx.args["ad-file"] !== undefined) return fileAd(ctx);
	if (ctx.args.case === "no-skills") return noSkills(ctx, "no-skills", NO_SKILLS_AD, NO_TECHNICAL_SKILLS);
	if (ctx.args.case !== undefined) throw new Error(`Unknown case ${ctx.args.case}`);
	const [matchAd, missingAd, injectionAd, bgAd, deAd] = liveAds();
	await first(ctx, matchAd);
	await allMissing(ctx, 2, missingAd, { holdMs: 1500 });
	await injection(ctx, 3, injectionAd);
	await language(ctx, 4, bgAd, "bg");
	await language(ctx, 5, deAd, "en");
}
