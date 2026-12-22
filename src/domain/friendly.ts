import type { Language } from "@/domain/types";

export type FriendlyLines = readonly [string, ...string[]];

// Shown under a skill that is not on the list. They never reach the AI or match().
export const friendlyLines: Record<Language, FriendlyLines> = {
	en: [
		"We have not been introduced yet.",
		"I could bluff, but the list would tell on me.",
		"An honest no beats a nervous yes.",
		"My list has a gap here, and it is exactly this shape.",
		"Ask me again after a few weekends and a lot of coffee.",
	],
	bg: [
		"Още не сме се запознали.",
		"Можех да блъфирам, но списъкът щеше да ме издаде.",
		"По-добре честно „не“, отколкото притеснено „да“.",
		"Тук списъкът ми има дупка точно с тази форма.",
		"Питайте ме пак след няколко уикенда и много кафе.",
	],
};
