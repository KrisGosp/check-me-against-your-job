// limits: the length refusal and the hourly rate refusal, driven through the page.
// Cases: --case long, --case rate, or no --case for long then rate on the same server.
// rate makes 10 AI calls. On the stub AI, both cases also check the number of AI requests.
import { SHORT_AD } from "../scripts/stub-answers.mjs";

const TOO_LONG = "This ad is too long. Paste at most 10,000 characters.";
const RATE_LIMITED = "You have used all 10 checks for this hour. Try again later.";

const LONG_AD = "Wanted: someone who builds tidy web pages and writes clear notes. ".repeat(200).slice(0, 10_001);

async function until(test, timeoutMs = 60_000) {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		if (await test()) return true;
		await new Promise((wait) => setTimeout(wait, 100));
	}
	return false;
}

// Click Check and return the API response status and the message the page shows after it settles.
export async function submit(page) {
	const button = page.getByRole("button", { name: "Check" });
	const [response] = await Promise.all([
		page.waitForResponse((r) => r.url().endsWith("/api/check"), { timeout: 60_000 }),
		button.click(),
	]);
	await until(() => button.isEnabled());
	return {
		status: response.status(),
		message: (await page.locator("form").getByRole("alert").textContent())?.trim() ?? "",
		results: await page.locator("[data-results]").count(),
	};
}

async function long({ page, check, shot, aiRequests }) {
	const before = aiRequests()?.length;
	const box = page.getByRole("textbox", { name: "Job ad" });
	await box.click();
	await page.evaluate((text) => navigator.clipboard.writeText(text), LONG_AD);
	await page.keyboard.press("ControlOrMeta+V");
	let method = "clipboard paste";
	if ((await box.inputValue()).length === 0) {
		await box.fill(LONG_AD);
		method = "fill (clipboard paste gave nothing)";
	}
	const length = Array.from(await box.inputValue()).length;
	check("long: the box keeps all 10,001 pasted characters", length === 10_001, `${length} characters via ${method}`);
	await shot("long-pasted");
	const { status, message } = await submit(page);
	await shot("long-refused");
	check("long: the length message shows", message === TOO_LONG, `"${message}"`);
	check("long: the route answers 400", status === 400, `HTTP ${status}`);
	if (before !== undefined) {
		const made = aiRequests().length - before;
		check("long: no AI request was made", made === 0, `${made} AI requests`);
	}
}

async function rate({ page, check, shot, aiRequests }) {
	const before = aiRequests()?.length;
	const box = page.getByRole("textbox", { name: "Job ad" });
	for (let i = 1; i <= 11; i++) {
		await box.fill(SHORT_AD);
		const { status, message, results } = await submit(page);
		await shot(`rate-${String(i).padStart(2, "0")}`);
		if (i <= 10) {
			check(`rate: submission ${i} shows results and no alert`, status === 200 && message === "" && results === 1, `"${message}" HTTP ${status}, ${results} results blocks`);
		} else {
			check(`rate: submission ${i} shows "${RATE_LIMITED}"`, message === RATE_LIMITED && status === 429 && results === 0, `"${message}" HTTP ${status}`);
		}
		if (before !== undefined && i >= 10) {
			const made = aiRequests().length - before;
			check(`rate: ${i} submissions made exactly 10 AI requests`, made === 10, `${made} AI requests`);
		}
	}
}

export default async function limits(ctx) {
	const which = typeof ctx.args.case === "string" ? ctx.args.case : "all";
	if (which === "long" || which === "all") await long(ctx);
	if (which === "rate" || which === "all") await rate(ctx);
	if (!["long", "rate", "all"].includes(which)) throw new Error(`Unknown case ${which}`);
}
