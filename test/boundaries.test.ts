import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import * as domainTypes from "@/domain/types";

const eslint = new ESLint({ cwd: process.cwd() });

async function boundaryErrors(filePath: string, code: string) {
	const [result] = await eslint.lintText(code, { filePath });
	return result.messages
		.filter((message) => message.fatal || message.ruleId?.startsWith("no-restricted-"))
		.map((message) => message.message);
}

const allowed: [string, string][] = [
	["src/domain/a.ts", 'import type { Skill } from "@/domain/types";'],
	["src/domain/a.ts", 'import { b } from "./b";'],
	["src/domain/a.ts", 'import { b } from "./nested/b";'],
	["src/source/load.ts", 'import { readFileSync } from "node:fs";'],
	["src/source/load.ts", 'import { join } from "node:path";'],
	["src/source/load.ts", 'import { readFile } from "node:fs/promises";'],
	["src/source/load.ts", 'import type { SkillSource } from "@/domain/types";'],
	["src/source/aliases.ts", 'import { z } from "zod";'],
	["src/source/aliases.ts", 'import { loadSource } from "./load";'],
	["src/ai/extractor.ts", 'import Anthropic from "@anthropic-ai/sdk";'],
	["src/ai/extractor.ts", 'import { z } from "zod";'],
	["src/ai/extractor.ts", 'import type { Extractor } from "@/domain/types";'],
	["src/server/check-ad.ts", 'import { loadTermIndex } from "@/source/aliases";'],
	["src/server/check-ad.ts", 'import { createExtractor } from "@/ai/extractor";'],
	["src/server/check-ad.ts", 'import type { Checked } from "@/domain/types";'],
	["src/ui/results.tsx", 'import { useState } from "react";'],
	["src/ui/results.tsx", 'import type { Result } from "@/domain/types";'],
	["src/app/page.tsx", 'import { Results } from "@/ui/results";'],
	["src/app/api/check/route.ts", 'import { handle } from "@/server/handle-request";'],
	["src/app/api/check/route.ts", 'import { NextResponse } from "next/server";'],
	["src/app/layout.tsx", 'import type { ReactNode } from "react";'],
	["src/app/page.tsx", 'export { Results } from "@/ui/results";'],
	["src/domain/index.ts", 'export * from "./types";'],
	["src/server/check-ad.ts", 'import { match } from "@/domain";'],
	["src/domain/match.test.ts", 'import { readFileSync } from "node:fs"; await import("node:path");'],
	["scripts/eval/run.ts", 'import "../load-env.mjs";'],
	["test/x.test.ts", 'import "../scripts/load-env.mjs";'],
];

const forbidden: [string, string][] = [
	["src/domain/a.ts", 'import { readFileSync } from "node:fs";'],
	["src/domain/a.ts", 'import type { Ad } from "@/ui/results";'],
	["src/source/load.ts", 'import fs from "fs";'],
	["src/source/load.ts", 'import { createExtractor } from "@/ai/extractor";'],
	["src/source/aliases.ts", 'import Anthropic from "@anthropic-ai/sdk";'],
	["src/ai/extractor.ts", 'import { readFileSync } from "node:fs";'],
	["src/ai/extractor.ts", 'import { loadSource } from "@/source/load";'],
	["src/ai/extractor.ts", 'import { loadTermIndex } from "@/source/aliases";'],
	["src/server/check-ad.ts", 'import { Results } from "@/ui/results";'],
	["src/server/check-ad.ts", 'import Anthropic from "@anthropic-ai/sdk";'],
	["src/ui/results.tsx", 'import { checkAd } from "@/server/check-ad";'],
	["src/ui/results.tsx", 'import { createRoot } from "react-dom/client";'],
	["src/app/page.tsx", 'import { loadSource } from "@/source/load";'],
	["src/app/page.tsx", 'import { createExtractor } from "@/ai/extractor";'],
	["src/domain/a.ts", 'import { x } from "../source/load";'],
	["src/domain/a.ts", 'import { x } from "./../source/load";'],
	["src/domain/a.ts", 'import { x } from "@/domain/../source/load";'],
	["src/server/check-ad.ts", 'import { x } from "../domain/types";'],
	["src/domain/a.ts", 'export { readFileSync } from "node:fs";'],
	["src/domain/a.ts", 'export * from "@/source/load";'],
	["src/domain/a.ts", 'const fs = await import("node:fs");'],
	["src/source/load.ts", 'const fs = await import("node:fs");'],
	["src/domain/a.ts", 'const fs = require("node:fs");'],
	["src/domain/a.ts", 'import fs = require("node:fs");'],
	["src/domain/a.ts", 'type Stats = import("node:fs").Stats;'],
	["src/domain/a.ts", 'const fs = process.getBuiltinModule("node:fs");'],
	["src/domain/a.ts", 'import { x } from "@/domain-x/a";'],
	["src/server/check-ad.ts", 'import { x } from "@/aix/a";'],
	["src/domain/a.ts", 'import { x } from "@/source";'],
	["src/app/page.tsx", 'import x from "next-auth";'],
	["src/app/page.tsx", 'import x from "reactive";'],
	["src/source/load.ts", 'import { x } from "node:fsx";'],
	["src/domain/a.ts", 'import { x } from "src/source/load";'],
	["src/domain/a.ts", 'import { x } from "@/Source/load";'],
	["src/a.ts", 'import { x } from "@/domain/types";'],
	["src/extra/a.ts", 'import { x } from "./b";'],
];

describe("folder boundaries", () => {
	it.each(allowed)("%s allows %s", async (filePath, code) => {
		expect(await boundaryErrors(filePath, code)).toEqual([]);
	});

	it.each(forbidden)("%s rejects %s", async (filePath, code) => {
		expect(await boundaryErrors(filePath, code)).not.toEqual([]);
	});

	it("the @/ alias resolves at test runtime", () => {
		expect(Object.keys(domainTypes)).toEqual([]);
	});
});
