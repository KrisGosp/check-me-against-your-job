// What the AI request must not hold outside the ad. The request feature and the unit tests share these rules.
// Node strips the types of text.ts. That works only while text.ts imports nothing through "@/".
import { findWords } from "../../../../src/domain/text.ts";
import { userTurn } from "./stub-answers.mjs";

const TONE = /\b(tone|humou?r\w*|funny|fun|joke\w*|witty|wit|playful\w*|friendly|friendliness|sarcas\w*|cheerful|casual|light-?hearted|emoji\w*|persona|voice)\b/i;

// Read the parsed strings, keys included. In the raw JSON a newline is \n, so "\nReact" would read as the word "nReact".
function strings(value) {
	if (typeof value === "string") return [value];
	if (Array.isArray(value)) return value.flatMap(strings);
	if (value === null || typeof value !== "object") return [];
	return Object.entries(value).flatMap(([key, child]) => [key, ...strings(child)]);
}

// body is the raw request, and names holds every skill name and every alias. Returns one text per leak.
export function requestLeaks(body, ad, names) {
	const texts = strings(JSON.parse(body)).map((text) => (text === userTurn(ad) ? userTurn("") : text));
	return [
		...names.filter((name) => texts.some((text) => findWords(text, name))).map((name) => `skill or alias "${name}"`),
		...texts.flatMap((text) => TONE.exec(text)?.[0] ?? []).map((word) => `tone word "${word}"`),
	];
}
