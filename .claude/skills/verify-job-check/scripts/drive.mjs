// Drive one feature of the recorded server in a real browser and write its evidence.
// Usage: node .claude/skills/verify-job-check/scripts/drive.mjs --feature <name> [--run <id>|latest] [--case <case>] [feature flags]
// The feature script is features/<name>.mjs next to features/<name>.md.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { mainCheckout, parseArgs, readServer, runDir, stamp, writeJson, writeResult } from "./lib.mjs";

const args = parseArgs();
if (typeof args.feature !== "string") throw new Error("--feature <name> is required");
const { id, dir: run } = runDir(args.run);
const server = readServer(run);
const label = [args.feature, typeof args.case === "string" ? args.case : undefined].filter(Boolean).join("-");
const dir = join(run, `${label}-${stamp()}`);
mkdirSync(dir, { recursive: true });
const features = join(dirname(fileURLToPath(import.meta.url)), "..", "features");
const { default: feature } = await import(pathToFileURL(join(features, `${args.feature}.mjs`)).href);

// No browser download: use an installed Chrome, else Edge.
async function openBrowser() {
	const errors = [];
	for (const channel of [args.channel, "chrome", "msedge"].filter((c) => typeof c === "string")) {
		try {
			return { browser: await chromium.launch({ channel, headless: !args.headed }), channel };
		} catch (error) {
			errors.push(`${channel}: ${String(error).split("\n")[0]}`);
		}
	}
	throw new Error(`No installed Chrome or Edge found.\n${errors.join("\n")}`);
}

const predicates = [];
const responses = [];
const { browser, channel } = await openBrowser();
let shots = 0;
try {
	const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
	await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: server.url });
	const page = await context.newPage();
	page.on("response", async (response) => {
		if (!response.url().includes("/api/")) return;
		const body = await response.text().catch((error) => `<unreadable: ${error}>`);
		responses.push({ at: new Date().toISOString(), url: response.url(), status: response.status(), body });
	});
	await page.goto(server.url);
	const ctx = {
		page,
		server,
		dir,
		args,
		responses,
		check: (name, pass, detail) => predicates.push({ name, pass: Boolean(pass), detail }),
		shot: async (name) => {
			const file = `${String(++shots).padStart(2, "0")}-${name}.png`;
			await page.screenshot({ path: join(dir, file), fullPage: true });
			return file;
		},
		serverLog: () => readFileSync(join(mainCheckout(), server.log), "utf8"),
		aiRequests: () =>
			server.stub &&
			readFileSync(join(mainCheckout(), server.stub.requests), "utf8")
				.split("\n")
				.filter(Boolean)
				.map((line) => JSON.parse(line)),
	};
	try {
		await feature(ctx);
	} catch (error) {
		predicates.push({ name: "feature script ran to the end", pass: false, detail: String(error).split("\n")[0] });
		await ctx.shot("error").catch(() => {});
	}
	writeFileSync(join(dir, "aria.txt"), await page.locator("body").ariaSnapshot());
} finally {
	await browser.close();
	writeJson(join(dir, "responses.json"), responses);
}

const ai = server.stub ? "stub AI" : "real AI";
const ok = writeResult(dir, `${label} on ${server.url} (${server.mode}, ${ai}, run ${id})`, predicates, {
	ai,
	browser: channel,
	commit: server.commit,
	worktree: server.worktree,
});
process.exit(ok ? 0 : 1);
