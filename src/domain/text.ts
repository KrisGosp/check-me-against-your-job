// The only text comparison: the alias loader, match() and the eval scorer all use it.

// # and + are part of a name, so C# is not C.
const EDGES = /^[^\p{L}\p{N}#+]+|[^\p{L}\p{N}#+]+$/gu;
const WORD_CHAR = "[\\p{L}\\p{M}\\p{N}_#+]";

const withoutEdges = (text: string) => text.replace(EDGES, "");

export function comparable(text: string): string {
	return withoutEdges(text.normalize("NFC").toLowerCase().replace(/\s+/gu, " "));
}

const escapeRegExp = (char: string) => char.replace(/[\\^$.*+?()[\]{}|/]/u, "\\$&");

// One regular expression source for each character, and one for each run of whitespace.
const pieces = (text: string) => (text.match(/\s+|\S/gu) ?? []).map((piece) => (/\s/u.test(piece) ? "\\s+" : escapeRegExp(piece)));

// The first place where the words stand in the text as whole words, spelled as the text spells them.
// Punctuation at either end of the words is optional, and is returned only where the text has it too.
export function findWords(text: string, words: string): { index: number; text: string } | undefined {
	const term = words.normalize("NFC").trim();
	const core = withoutEdges(term);
	if (core === "") return undefined;
	const start = term.indexOf(core);
	const before = pieces(term.slice(0, start)).reduce((outer, piece) => `(?:${outer}${piece})?`, "");
	const after = pieces(term.slice(start + core.length)).reduceRight((outer, piece) => `(?:${piece}${outer})?`, "");
	const wholeWords = `(?<!${WORD_CHAR})${pieces(core).join("")}(?!${WORD_CHAR})`;
	const found = new RegExp(before + wholeWords + after, "iu").exec(text.normalize("NFC"));
	return found ? { index: found.index, text: found[0] } : undefined;
}
