import type { Language, Level } from "@/domain/types";

export type Labels = {
	yes: string;
	missing: string;
	niceToHave: string;
	noTechnicalSkills: string;
	levels: Record<Level, { word: string; meaning: string }>;
};

export const labels: Record<Language, Labels> = {
	en: {
		yes: "Yes",
		missing: "Not on my list",
		niceToHave: "Nice to have",
		noTechnicalSkills: "This ad names no technical skills.",
		levels: {
			1: { word: "Basic", meaning: "used it, would need ramp-up" },
			2: { word: "Solid", meaning: "can work with it on my own" },
			3: { word: "Strong", meaning: "use it confidently and often" },
		},
	},
	bg: {
		yes: "Да",
		missing: "Не е в списъка ми",
		niceToHave: "Предимство",
		noTechnicalSkills: "В тази обява няма технически умения.",
		levels: {
			1: { word: "Основно", meaning: "имам досег, нужно е време за навлизане" },
			2: { word: "Добро", meaning: "работя с него самостоятелно" },
			3: { word: "Силно", meaning: "използвам го уверено и често" },
		},
	},
};
