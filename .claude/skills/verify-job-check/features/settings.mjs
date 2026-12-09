// settings: a server launched from a worktree reads the main checkout's .env.local.
// Needs --expect <text>: the line a temporary log in the route prints, for example NAME=value.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { mainCheckout } from "../scripts/lib.mjs";

const SHORT_AD = "Small made-up team seeks a developer who enjoys TypeScript and tidy tests.";

export default async function settings({ page, server, args, check, shot, serverLog }) {
	if (typeof args.expect !== "string") throw new Error("--expect <text> is required");
	check("server runs from a worktree", server.worktree, server.worktree ? "worktree" : "main checkout");
	check("the worktree has no .env.local of its own", !existsSync(join(server.cwd, ".env.local")), "");
	check("the main checkout has .env.local", existsSync(join(mainCheckout(server.cwd), ".env.local")), "");

	await page.getByRole("textbox", { name: "Job ad" }).fill(SHORT_AD);
	await Promise.all([
		page.waitForResponse((r) => r.url().endsWith("/api/check")),
		page.getByRole("button", { name: "Check" }).click(),
	]);
	await shot("submitted");

	const deadline = Date.now() + 10_000;
	let lines = [];
	while (Date.now() < deadline && lines.length === 0) {
		lines = serverLog()
			.split(/\r?\n/)
			.filter((line) => line.includes(args.expect));
		if (lines.length === 0) await new Promise((wait) => setTimeout(wait, 250));
	}
	check(`server log shows ${args.expect}`, lines.length > 0, lines[0] ?? `not in ${server.log}`);
}
