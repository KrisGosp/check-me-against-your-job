// limits: the length refusal and the hourly rate refusal, driven through the page.
// Cases: --case long, --case rate, or no --case for long then rate on the same server.

const TOO_LONG = "This ad is too long. Paste at most 10,000 characters.";
const NOT_CONNECTED = "Checking is not connected yet.";
const RATE_LIMITED = "You have used all 10 checks for this hour. Try again later.";

const LONG_AD = "Wanted: someone who builds tidy web pages and writes clear notes. ".repeat(200).slice(0, 10_001);
const SHORT_AD = "Small made-up team seeks a developer who enjoys TypeScript and tidy tests.";

async function until(test, timeoutMs = 15_000) {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		if (await test()) return true;
		await new Promise((wait) => setTimeout(wait, 100));
	}
	return false;
}

// Click Check and return the API response status and the message the page shows after it settles.
async function submit(page) {
	const button = page.getByRole("button", { name: "Check" });
	const [response] = await Promise.all([page.waitForResponse((r) => r.url().endsWith("/api/check")), button.click()]);
	await until(() => button.isEnabled());
	return { status: response.status(), message: (await page.locator("form").getByRole("alert").textContent())?.trim() ?? "" };
}

async function long({ page, check, shot }) {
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
}

async function rate({ page, check, shot }) {
	const box = page.getByRole("textbox", { name: "Job ad" });
	for (let i = 1; i <= 11; i++) {
		await box.fill(SHORT_AD);
		const { status, message } = await submit(page);
		await shot(`rate-${String(i).padStart(2, "0")}`);
		const expected = i <= 10 ? NOT_CONNECTED : RATE_LIMITED;
		const expectedStatus = i <= 10 ? 200 : 429;
		check(`rate: submission ${i} shows "${expected}"`, message === expected && status === expectedStatus, `"${message}" HTTP ${status}`);
	}
}

export default async function limits(ctx) {
	const which = typeof ctx.args.case === "string" ? ctx.args.case : "all";
	if (which === "long" || which === "all") await long(ctx);
	if (which === "rate" || which === "all") await rate(ctx);
	if (!["long", "rate", "all"].includes(which)) throw new Error(`Unknown case ${which}`);
}
