import { describe, expect, it } from "vitest";
import { comparable, findWords } from "@/domain/text";

describe("comparable", () => {
	it.each([
		["React", "react"],
		["  Tailwind \t\n CSS ", "tailwind css"],
		["(React),", "react"],
		["JavaScript (ES6+)", "javascript (es6+"],
		["C#", "c#"],
		["C++.", "c++"],
		["Бази Данни.", "бази данни"],
		["Cafe\u0301", "caf\u00e9"],
		["...", ""],
	])("turns %j into %j", (text, expected) => {
		expect(comparable(text)).toBe(expected);
	});
});

describe("findWords", () => {
	it.each([
		["ignores case and returns the text's spelling", "We use react daily", "React", { index: 7, text: "react" }],
		["reads a run of whitespace as one space", "Опит с Бази \n Данни.", "бази данни", { index: 7, text: "Бази \n Данни" }],
		["finds the first of two places", "react, React", "React", { index: 0, text: "react" }],
		["skips a longer word before the whole word", "JavaScript and Java", "Java", { index: 15, text: "Java" }],
		["accepts punctuation as a word edge", "TCP/IP,Docker/Podman", "docker", { index: 7, text: "Docker" }],
		["keeps edge punctuation that the text has too", "C# or .NET, please", ".NET", { index: 6, text: ".NET" }],
		["keeps a closing bracket that the text has too", "JavaScript (ES6+) needed", "JavaScript (ES6+)", { index: 0, text: "JavaScript (ES6+)" }],
		["leaves out edge punctuation that the text does not have", "Vue and Rust", "(Rust).", { index: 8, text: "Rust" }],
		["keeps only the part of the edge that the text has", "(Rust) needed", "(Rust).", { index: 0, text: "(Rust)" }],
		["reads the characters of a regular expression as themselves", "c+x C++ (a|b)", "C++ (A|B)", { index: 4, text: "C++ (a|b)" }],
		["matches composed and decomposed letters", "un cafe\u0301", "caf\u00e9", { index: 3, text: "caf\u00e9" }],
	])("%s", (_, text, words, expected) => {
		expect(findWords(text, words)).toEqual(expected);
	});

	it.each([
		["a word that is not there", "Vue", "React"],
		["a term inside a longer word", "JavaScript", "Java"],
		["a term inside a longer Cyrillic word", "базите данни", "баз"],
		["C in C# and C++", "C# and C++", "C"],
		["a dot that is not a dot in the text", "NodeXjs", "Node.js"],
		["words with no space between them", "TailwindCSS", "Tailwind CSS"],
		["only punctuation", "a - b.", "-"],
		["an empty term", "a b", " "],
	])("does not find %s", (_, text, words) => {
		expect(findWords(text, words)).toBeUndefined();
	});
});
