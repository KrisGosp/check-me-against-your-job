import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const boundaries = {
	domain: { folders: [], packages: [] },
	source: { folders: ["domain"], packages: ["node:fs", "node:path", "zod"] },
	ai: { folders: ["domain"], packages: ["@anthropic-ai/sdk", "zod"] },
	server: { folders: ["domain", "source", "ai"], packages: [] },
	ui: { folders: ["domain"], packages: ["react"] },
	app: { folders: ["domain", "ui", "server"], packages: ["react", "next"] },
};

const codeFiles = "**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}";

const unlistedImports = [
	{ selector: "ImportExpression", message: "import() is not allowed under src/." },
	{ selector: "CallExpression[callee.name='require']", message: "require() is not allowed under src/." },
	{ selector: "TSImportEqualsDeclaration", message: "import = require() is not allowed under src/." },
	{ selector: "TSImportType", message: "import('…') types are not allowed under src/." },
	{
		selector: "CallExpression[callee.property.name='getBuiltinModule']",
		message: "getBuiltinModule() is not allowed under src/.",
	},
];

const block = (files, patterns) => ({
	files,
	ignores: ["**/*.test.*"],
	rules: {
		"no-restricted-imports": ["error", { patterns }],
		"no-restricted-syntax": ["error", ...unlistedImports],
	},
});

const noDotDot = { regex: "[.][.]", message: "A path under src/ may not contain '..'. Use @/<folder>/…." };

const folderBlock = ([folder, allow]) => {
	const names = [folder, ...allow.folders].map((name) => `@/${name}`).concat(allow.packages);
	return block(
		[`src/${folder}/${codeFiles}`],
		[
			noDotDot,
			{
				regex: `^(?![.]/|(?:${names.join("|")})(?:/|$))`,
				message: `src/${folder} may import only ./…, ${names.join(", ")}.`,
			},
		],
	);
};

export default defineConfig([
	...nextVitals,
	...nextTs,
	block([`src/${codeFiles}`], [{ regex: "^", message: "Put this file in a folder listed in eslint.config.mjs." }]),
	...Object.entries(boundaries).map(folderBlock),
]);
