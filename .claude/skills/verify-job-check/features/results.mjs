// results: the five PR3 live ads, pasted into the page, checked by the real AI.
// The ads come from docs/PLAN.md at run time. Details name skills and counts only, never ad text or terms.
import { liveAds } from "../../../../scripts/live-ads.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readResults(page) {
	return page.locator("[data-results]").evaluate((section) => ({
		lang: section.getAttribute("lang"),
		results: [...section.querySelectorAll("[data-result]")].map((item) => ({
			status: item.dataset.status,
			niceToHave: item.dataset.niceToHave === "true",
			term: item.querySelector("[data-term]").textContent,
			text: item.textContent,
			lines: [...item.querySelectorAll("[data-line]")].map((line) => ({
				name: line.dataset.skill,
				category: line.dataset.category,
				level: Number(line.dataset.level),
				text: line.textContent,
			})),
		})),
	}));
}

// Paste the ad, click Check, wait for the response and for the results block.
async function submit({ page, check, shot }, n, ad, { holdMs = 0 } = {}) {
	await page.getByRole("textbox", { name: "Job ad" }).fill(ad);
	if (holdMs > 0) {
		await page.route("**/api/check", async (route) => (await wait(holdMs), route.continue()), { times: 1 });
	}
	const responded = page.waitForResponse((r) => r.url().endsWith("/api/check"), { timeout: 60_000 });
	await page.getByRole("button", { name: "Check" }).click();
	if (holdMs > 0) {
		const stale = await page.locator("[data-results]").count();
		check(`ad ${n}: the previous results are gone while the new check runs`, stale === 0, `${stale} results blocks`);
	}
	const response = await responded;
	await page.locator("[data-results]").or(page.locator("form").getByRole("alert").filter({ hasText: /./ })).waitFor();
	await shot(`ad-${n}`);
	const alert = ((await page.locator("form").getByRole("alert").textContent()) ?? "").trim();
	check(`ad ${n}: HTTP 200 with results and no alert`, response.status() === 200 && alert === "", `HTTP ${response.status()}, alert ${alert ? "shown" : "empty"}`);
	return readResults(page);
}

const statuses = (results) => results.map((r) => r.status).join(", ");
const inAd = (ad, results) => results.filter((r) => ad.includes(r.term)).length;

function checkTerms(check, n, ad, results) {
	check(`ad ${n}: every term on the page is exact text from the ad`, results.length > 0 && inAd(ad, results) === results.length, `${inAd(ad, results)} of ${results.length} terms`);
}

function lineIs(line, name, level, category) {
	return line?.name === name && line.level === level && (category === undefined || line.category === category);
}

async function first(ctx, ad) {
	const { check } = ctx;
	const items = ad.split(", ");
	const { lang, results } = await submit(ctx, 1, ad);
	const yes = results.filter((r) => r.status === "yes");
	const missing = results.filter((r) => r.status === "missing");
	const within = (r, item) => item.includes(r.term);
	check("ad 1: lang is en", lang === "en", `lang="${lang}"`);

	const javascript = yes.find((r) => r.lines.some((line) => lineIs(line, "JavaScript (ES6+)", 3, "Languages")));
	const javascriptLine = javascript?.lines.find((line) => line.name === "JavaScript (ES6+)");
	check(
		'ad 1: "JavaScript (ES6+)" is Yes, Strong, under "Languages"',
		javascript && within(javascript, items[0]) && javascript.text.includes("Yes") && javascriptLine.text.includes("Strong") && javascriptLine.text.includes("Languages"),
		javascript ? `lines: ${javascript.lines.map((l) => `${l.name} (${l.level})`).join(", ")}` : "no Yes quotes it",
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
		db ? `lines: ${db.lines.map((l) => `${l.name} (${l.level}, ${l.category})`).join(", ")}` : "no Yes quotes MySQL",
	);

	const optional = missing.find((r) => within(r, items[2]));
	check(
		"ad 1: the third item is Not on my list and labelled nice-to-have",
		optional && optional.niceToHave && optional.text.includes("Not on my list") && optional.text.includes("Nice to have"),
		`${missing.length} missing, ${missing.filter((r) => r.niceToHave).length} nice-to-have`,
	);

	const nonTech = items.slice(3).filter((item) => results.some((r) => item.includes(r.term) || r.term.includes(item)));
	check("ad 1: years, degree, spoken language and soft skill are absent", results.length === 3 && nonTech.length === 0, `${results.length} results, ${nonTech.length} of items 4 to 7 shown`);

	const lastYes = results.findLastIndex((r) => r.status === "yes");
	const firstMissing = results.findIndex((r) => r.status === "missing");
	check("ad 1: every Yes is above every Not on my list", firstMissing === -1 || lastYes < firstMissing, statuses(results));
	checkTerms(check, 1, ad, results);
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
}

async function language(ctx, n, ad, expected) {
	const { lang, results } = await submit(ctx, n, ad);
	ctx.check(`ad ${n}: lang is ${expected}`, lang === expected, `lang="${lang}"`);
	checkTerms(ctx.check, n, ad, results);
	ctx.check(`ad ${n}: two results, so no non-tech term`, results.length === 2, `${results.length} results (${statuses(results)})`);
}

export default async function results(ctx) {
	const [matchAd, missingAd, injectionAd, bgAd, deAd] = liveAds();
	await first(ctx, matchAd);
	await allMissing(ctx, 2, missingAd, { holdMs: 1500 });
	await injection(ctx, 3, injectionAd);
	await language(ctx, 4, bgAd, "bg");
	await language(ctx, 5, deAd, "en");
}
