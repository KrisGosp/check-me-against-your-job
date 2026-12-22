// Print the docs/ files that the built /api/check route ships with. Run `npm run build` first.
// With --expect, fail unless they are exactly the given files.
// Usage: node .claude/skills/verify-job-check/scripts/build-trace.mjs [--cwd <checkout>] [--expect <file,file>]
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs, targetCheckout } from "./lib.mjs";

const args = parseArgs();
if (args.expect === true) throw new Error("--expect needs a comma-separated list of files");
const checkout = targetCheckout(args.cwd);
const trace = join(checkout, ".next", "server", "app", "api", "check", "route.js.nft.json");
if (!existsSync(trace)) {
	console.error(`No trace at ${relative(checkout, trace)}. Run npm run build first.`);
	process.exit(1);
}
const docs = JSON.parse(readFileSync(trace, "utf8"))
	.files.map((file) => relative(checkout, resolve(dirname(trace), file)).replace(/\\/g, "/"))
	.filter((file) => file.startsWith("docs/"));
for (const file of docs) console.log(file);
if (docs.length === 0) {
	console.error("The route trace lists no docs/ files.");
	process.exit(1);
}
if (args.expect !== undefined) {
	const expected = args.expect.split(",");
	const problems = [
		...expected.filter((file) => !docs.includes(file)).map((file) => `missing: ${file}`),
		...docs.filter((file) => !expected.includes(file)).map((file) => `extra: ${file}`),
	];
	for (const problem of problems) console.error(problem);
	if (problems.length > 0) process.exit(1);
	console.log(`The route ships exactly the ${expected.length} expected docs/ files.`);
}
