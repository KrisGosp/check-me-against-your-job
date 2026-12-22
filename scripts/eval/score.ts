import { z } from "zod";
import { comparable, findWords } from "@/domain/text";
import type { Language, Result } from "@/domain/types";

export type Mention = { name: string; within: string };
export type Entry = { mentions: Mention[]; approved: string[]; wrong: string[]; niceToHave: boolean };
export type Expected = { language: Language; yes: Entry[]; nonTech: string[] };

export type Shown = { term: string; lines: string[] };
export type Score = {
	missedYes: string[];
	falseYes: Shown[];
	wrongLines: Shown[];
	termsNotInAd: string[];
	nonTechShown: string[];
	wrongNiceToHave: string[];
	language: { got: Language; expected: Language };
};
export type Check = { language: Language; results: Result[]; dropped: string[] };
export type MentionInput = z.input<typeof mentionSchema>;
export type ExpectedInput = z.input<typeof expectedSchema>;
export type Parsed<T> = { ok: true; value: T } | { ok: false; problems: string[] };

const mentionSchema = z
	.object({ name: z.string().min(1), within: z.string().min(1).optional() })
	.strict()
	.transform(({ name, within }): Mention => ({ name, within: within ?? name }));

const expectedSchema = z
	.object({
		language: z.enum(["en", "bg"]),
		yes: z.array(
			z
				.object({
					mentions: z.array(mentionSchema).min(1),
					approved: z.array(z.string()).min(1),
					wrong: z.array(z.string()).default([]),
					niceToHave: z.boolean().default(false),
				})
				.strict(),
		),
		nonTech: z.array(z.string().min(1)).default([]),
	})
	.strict();

const matchesMention = (term: string, { name, within }: Mention) => findWords(term, name) !== undefined && findWords(within, term) !== undefined;

function mentionProblems({ name, within }: Mention, ad: string): string[] {
	return [
		!findWords(ad, name) && `name "${name}" is not in the ad`,
		!findWords(ad, within) && `within "${within}" is not in the ad`,
		!findWords(within, name) && `name "${name}" is not inside within "${within}"`,
	].filter((problem) => problem !== false);
}

function zodProblems(error: z.ZodError): string[] {
	return error.issues.map((issue) => `${issue.path.join(".") || "file"}: ${issue.message}`);
}

export function parseExpected(raw: unknown, ad: string, skillNames: ReadonlySet<string>): Parsed<Expected> {
	const parsed = expectedSchema.safeParse(raw);
	if (!parsed.success) return { ok: false, problems: zodProblems(parsed.error) };
	const problems = parsed.data.yes.flatMap((entry, index) => [
		...entry.mentions.flatMap((mention) => mentionProblems(mention, ad)),
		...[...entry.approved, ...entry.wrong]
			.filter((line) => !skillNames.has(line))
			.map((line) => `yes.${index}: "${line}" is not a skill in the list`),
	]);
	return problems.length > 0 ? { ok: false, problems } : { ok: true, value: parsed.data };
}

export function parseMentions(raw: unknown, ad: string): Parsed<Mention[]> {
	const parsed = z.array(mentionSchema).safeParse(raw);
	if (!parsed.success) return { ok: false, problems: zodProblems(parsed.error) };
	const problems = parsed.data.flatMap((mention) => mentionProblems(mention, ad));
	return problems.length > 0 ? { ok: false, problems } : { ok: true, value: parsed.data };
}

type Yes = Shown & { niceToHave: boolean };

const isWrongFor = (yes: Yes, entry: Entry) =>
	!yes.lines.some((line) => entry.approved.includes(line)) || yes.lines.some((line) => entry.wrong.includes(line));

export function scoreCheck(expected: Expected, check: Check): Score {
	const yes: Yes[] = check.results.flatMap((result) =>
		result.status === "yes" ? [{ term: result.term, niceToHave: result.niceToHave, lines: result.lines.map((line) => line.name) }] : [],
	);
	const mentions = expected.yes.flatMap((entry) => entry.mentions.map((mention) => ({ entry, mention })));
	const candidatesOf = (result: Yes) => mentions.flatMap((slot, index) => (matchesMention(result.term, slot.mention) ? [index] : []));
	const errorsAgainst = (result: Yes) =>
		[...new Set(candidatesOf(result).map((index) => mentions[index].entry))].reduce(
			(sum, entry) => sum + Number(isWrongFor(result, entry)) + Number(entry.niceToHave !== result.niceToHave),
			0,
		);
	const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

	const terms = yes
		.map((result) => ({ result, text: comparable(result.term), errors: errorsAgainst(result), lines: result.lines.join("\n") }))
		.sort(
			(a, b) =>
				compare(a.text, b.text) ||
				a.errors - b.errors ||
				compare(a.lines, b.lines) ||
				Number(a.result.niceToHave) - Number(b.result.niceToHave),
		)
		.map(({ result }) => ({ result, candidates: candidatesOf(result) }));

	const owner: (number | undefined)[] = mentions.map(() => undefined);
	const claim = (term: number, seen: Set<number>): boolean => {
		for (const index of terms[term].candidates) {
			if (seen.has(index)) continue;
			seen.add(index);
			const holder = owner[index];
			if (holder === undefined || claim(holder, seen)) {
				owner[index] = term;
				return true;
			}
		}
		return false;
	};
	const matched = terms.map((_, term) => claim(term, new Set()));
	terms.forEach(({ candidates }, term) => {
		if (!matched[term]) return;
		for (const index of candidates) {
			const covered = owner.some((holder, other) => holder === term && mentions[other].entry === mentions[index].entry);
			if (owner[index] === undefined && !covered) owner[index] = term;
		}
	});
	const entriesOf = (term: number) => new Set(mentions.filter((_, index) => owner[index] === term).map(({ entry }) => entry));

	const shown = ({ term, lines }: Yes): Shown => ({ term, lines });
	const matchedTerms = terms.flatMap(({ result }, term) => (matched[term] ? [{ result, entries: [...entriesOf(term)] }] : []));
	return {
		missedYes: expected.yes
			.filter((entry) => !mentions.some(({ entry: owned }, index) => owned === entry && owner[index] !== undefined))
			.map((entry) => entry.mentions[0].name),
		falseYes: terms.filter((_, term) => !matched[term]).map(({ result }) => shown(result)),
		wrongLines: matchedTerms.filter(({ result, entries }) => entries.some((entry) => isWrongFor(result, entry))).map(({ result }) => shown(result)),
		termsNotInAd: check.dropped,
		nonTechShown: check.results
			.filter((result) => expected.nonTech.some((nonTech) => findWords(result.term, nonTech)))
			.map((result) => result.term),
		wrongNiceToHave: matchedTerms
			.filter(({ result, entries }) => entries.some((entry) => entry.niceToHave !== result.niceToHave))
			.map(({ result }) => result.term),
		language: { got: check.language, expected: expected.language },
	};
}

export function counts(score: Score) {
	return {
		missedYes: score.missedYes.length,
		falseYes: score.falseYes.length,
		wrongLines: score.wrongLines.length,
		termsNotInAd: score.termsNotInAd.length,
		nonTechShown: score.nonTechShown.length,
		wrongNiceToHave: score.wrongNiceToHave.length,
	};
}

export function errorCount(score: Score): number {
	return (
		score.missedYes.length +
		score.falseYes.length +
		score.wrongLines.length +
		score.termsNotInAd.length +
		score.nonTechShown.length +
		score.wrongNiceToHave.length +
		Number(score.language.got !== score.language.expected)
	);
}

export function notShownMissing(mentions: Mention[], results: Result[]): Mention[] {
	return mentions.filter(
		(mention) => !results.some((result) => result.status === "missing" && matchesMention(result.term, mention)),
	);
}

// Every way in which the shown terms differ from the full list of terms that may be shown.
export function shownDifferences(allowed: string[], results: Result[]): string[] {
	const allowedKeys = new Set(allowed.map(comparable));
	const shownKeys = new Set(results.map((result) => comparable(result.term)));
	return [
		...results.filter((result) => !allowedKeys.has(comparable(result.term))).map((result) => `${result.term} is shown`),
		...allowed.filter((term) => !shownKeys.has(comparable(term))).map((term) => `${term} is not shown`),
	];
}
