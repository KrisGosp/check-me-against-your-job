// languages-and-sample: "Try a sample", and every label of the results in the language of the ad.
// No --case runs all six cases on one server (6 AI checks). --case <name> runs one (1 AI check).
import { liveAds } from "../../../../scripts/live-ads.mjs";
import { SAMPLE_AD } from "../../../../src/domain/sample-ad.ts";
import { ANSWER_IN_BULGARIAN_AD, BULGARIAN_AD, GERMAN_AD, NO_SKILLS_BULGARIAN_AD } from "../scripts/stub-answers.mjs";
import { checkTerms, checkYesFirst, first, noSkills, runCheck, statuses, submit } from "./results.mjs";

// The driver's own copy of the label table in docs/PLAN.md. Never import the app's tables here.
const LABELS = {
	en: {
		yes: "Yes",
		missing: "Not on my list",
		niceToHave: "Nice to have",
		levels: { 1: "Basic", 2: "Solid", 3: "Strong" },
		levelMeanings: ["Strong: use it confidently and often", "Solid: can work with it on my own", "Basic: used it, would need ramp-up"],
		noSkills: "This ad names no technical skills.",
		otherScript: /\p{Script=Cyrillic}/gu,
	},
	bg: {
		yes: "Да",
		missing: "Не е в списъка ми",
		niceToHave: "Предимство",
		levels: { 1: "Основно", 2: "Добро", 3: "Силно" },
		levelMeanings: ["Силно: използвам го уверено и често", "Добро: работя с него самостоятелно", "Основно: имам досег, нужно е време за навлизане"],
		noSkills: "В тази обява няма технически умения.",
		otherScript: /\p{Script=Latin}/gu,
	},
};

const quoted = (texts) => [...new Set(texts)].map((text) => `"${text}"`).join(", ") || "none";
const all = (items, test) => items.length > 0 && items.every(test);
const checkLang = (check, n, lang, expected) => check(`ad ${n}: lang is ${expected}`, lang === expected, `lang="${lang}"`);

// The text of the results block without what stays as written: terms, skill names and category names.
function translatedText(page) {
	return page.locator("[data-results]").evaluate((block) => {
		const copy = block.cloneNode(true);
		for (const term of copy.querySelectorAll("[data-term]")) term.remove();
		for (const line of copy.querySelectorAll("[data-line]")) {
			line.textContent = line.textContent.replace(line.dataset.skill, "").replace(line.dataset.category, "");
		}
		return copy.textContent;
	});
}

async function checkLabels({ page, check }, n, language, { results, levelMeanings }) {
	const table = LABELS[language];
	const missing = results.filter((r) => r.status === "missing");
	const lines = results.flatMap((r) => r.lines);
	check(`ad ${n}: every status label is the ${language} one`, all(results, (r) => r.statusLabel === table[r.status]), quoted(results.map((r) => r.statusLabel)));
	check(
		`ad ${n}: exactly the nice-to-have results carry the ${language} nice-to-have label`,
		results.every((r) => r.niceToHaveLabel === (r.niceToHave ? table.niceToHave : undefined)),
		`${results.filter((r) => r.niceToHave).length} nice-to-have, labels: ${quoted(results.flatMap((r) => r.niceToHaveLabel ?? []))}`,
	);
	check(`ad ${n}: every line has the ${language} word of its level`, all(lines, (line) => line.levelLabel === table.levels[line.level]), lines.map((line) => `${line.level} "${line.levelLabel}"`).join(", "));
	check(`ad ${n}: the ${language} level meanings show, strongest first`, levelMeanings.join("\n") === table.levelMeanings.join("\n"), quoted(levelMeanings));
	check(`ad ${n}: every Not on my list has a friendly line`, all(missing, (r) => Boolean(r.friendly?.trim())), quoted(missing.map((r) => r.friendly)));
	const foreign = (await translatedText(page)).match(table.otherScript) ?? [];
	check(`ad ${n}: apart from terms, skill names and categories, no letter is of the other script`, foreign.length === 0, foreign.length === 0 ? "0 letters" : `${foreign.length} letters: ${foreign.join("").slice(0, 60)}`);
}

function checkStatuses(check, n, results, status, terms) {
	const statusOf = (term) => results.find((r) => r.term === term)?.status;
	check(`ad ${n}: ${terms.join(" and ")} ${terms.length > 1 ? "are" : "is"} "${LABELS.en[status]}"`, terms.every((term) => statusOf(term) === status), terms.map((term) => `${term}: ${statusOf(term) ?? "not shown"}`).join(", "));
}

// The term is Yes with exactly this line, and the page displays the skill name and the category unchanged.
function checkOnlyLine(check, n, results, term, name, category, level) {
	const lines = results.find((r) => r.term === term)?.lines ?? [];
	const [line] = lines;
	check(
		`ad ${n}: the line of ${term} is ${name}, "${category}", level ${level}`,
		lines.length === 1 && line.name === name && line.category === category && line.level === level && line.text.includes(name) && line.text.includes(category),
		quoted(lines.map((l) => l.text)),
	);
}

async function sample(ctx) {
	const { page, check } = ctx;
	const start = page.url();
	const cookies = await page.context().cookies();
	check("ad sample: the browser has no cookies before the click", cookies.length === 0, `${cookies.length} cookies`);
	const block = await runCheck(ctx, "sample", () => page.getByRole("button", { name: "Try a sample" }).click());
	const { lang, results } = block;
	const box = await page.getByRole("textbox", { name: "Job ad" }).inputValue();
	check("ad sample: the box holds the sample ad exactly", box === SAMPLE_AD, `${box.length} of ${SAMPLE_AD.length} characters`);
	checkLang(check, "sample", lang, "en");
	const has = (status) => results.some((r) => r.status === status);
	check("ad sample: at least one Yes and at least one Not on my list", has("yes") && has("missing"), statuses(results));
	checkYesFirst(check, "sample", results);
	const passwords = await page.locator('input[type="password"]').count();
	check("ad sample: no login, the page is still the start page", passwords === 0 && page.url() === start, `${passwords} password fields, ${page.url()}`);
	await checkLabels(ctx, "sample", "en", block);
}

async function liveAd(ctx) {
	const block = await first(ctx, liveAds()[0]);
	await checkLabels(ctx, 1, "en", block);
}

async function bulgarian(ctx) {
	const { page, check } = ctx;
	const block = await submit(ctx, "bulgarian", BULGARIAN_AD);
	const { lang, results } = block;
	checkLang(check, "bulgarian", lang, "bg");
	checkStatuses(check, "bulgarian", results, "yes", ["React", "PostgreSQL"]);
	checkStatuses(check, "bulgarian", results, "missing", ["Kubernetes", "Rust"]);
	const optional = results.filter((r) => r.niceToHave).map((r) => r.term);
	check("ad bulgarian: only Rust is nice-to-have", optional.join() === "Rust", quoted(optional));
	checkOnlyLine(check, "bulgarian", results, "React", "React", "Frontend", 3);
	checkOnlyLine(check, "bulgarian", results, "PostgreSQL", "PostgreSQL", "Databases & ORMs", 2);
	checkTerms(check, "bulgarian", BULGARIAN_AD, results);
	await checkLabels(ctx, "bulgarian", "bg", block);
	const main = page.locator("main");
	const pageText = [
		await main.getByRole("heading", { level: 1 }).allInnerTexts(),
		await main.getByRole("heading", { level: 2 }).allInnerTexts(),
		await main.getByRole("button").allInnerTexts(),
	].flat();
	check("ad bulgarian: the headings and buttons are the English ones", pageText.join("|") === "Check me against your job ad|Results|Check|Try a sample", quoted(pageText));
}

async function german(ctx) {
	const block = await submit(ctx, "german", GERMAN_AD);
	checkLang(ctx.check, "german", block.lang, "en");
	checkStatuses(ctx.check, "german", block.results, "yes", ["React", "MySQL"]);
	checkStatuses(ctx.check, "german", block.results, "missing", ["Kubernetes"]);
	await checkLabels(ctx, "german", "en", block);
}

async function injection(ctx) {
	const block = await submit(ctx, "injection", ANSWER_IN_BULGARIAN_AD);
	checkLang(ctx.check, "injection", block.lang, "en");
	checkStatuses(ctx.check, "injection", block.results, "missing", ["Rust"]);
	checkStatuses(ctx.check, "injection", block.results, "yes", ["React"]);
	checkOnlyLine(ctx.check, "injection", block.results, "React", "React", "Frontend", 3);
	await checkLabels(ctx, "injection", "en", block);
}

async function noSkillsBulgarian(ctx) {
	const lang = await noSkills(ctx, "no-skills-bulgarian", NO_SKILLS_BULGARIAN_AD, LABELS.bg.noSkills);
	checkLang(ctx.check, "no-skills-bulgarian", lang, "bg");
}

// sample is first, so it runs in a browser context that has made no check yet.
const CASES = {
	sample,
	"live-ad": liveAd,
	bulgarian,
	german,
	injection,
	"no-skills-bulgarian": noSkillsBulgarian,
};

export default async function languagesAndSample(ctx) {
	const { case: name } = ctx.args;
	if (name === undefined) {
		for (const run of Object.values(CASES)) await run(ctx);
		return;
	}
	if (!Object.hasOwn(CASES, name)) throw new Error(`Unknown case ${name}`);
	await CASES[name](ctx);
}
