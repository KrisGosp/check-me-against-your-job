import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./src/", import.meta.url)) }],
	},
	test: {
		include: ["{test,src,scripts}/**/*.test.{ts,tsx,mts,mjs}"],
		testTimeout: 30_000,
	},
});
