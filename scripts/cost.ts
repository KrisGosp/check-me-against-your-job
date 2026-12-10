import type { Usage } from "@/domain/types";

export const MAX_COST = 0.005;
const PRICE_PER_TOKEN = { input: 0.1 / 1e6, output: 0.5 / 1e6 };

export const costOf = (usage: Usage) => usage.inputTokens * PRICE_PER_TOKEN.input + usage.outputTokens * PRICE_PER_TOKEN.output;
