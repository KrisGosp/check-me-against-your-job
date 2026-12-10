import type { Level } from "@/domain/types";

export const labels = {
	yes: "Yes",
	missing: "Not on my list",
	niceToHave: "Nice to have",
	levels: { 1: "Basic", 2: "Solid", 3: "Strong" } satisfies Record<Level, string>,
	noTechnicalSkills: "This ad names no technical skills.",
};
