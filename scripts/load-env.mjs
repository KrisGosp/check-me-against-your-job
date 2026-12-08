import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function mainCheckout() {
	try {
		const commonDir = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
			cwd: dirname(fileURLToPath(import.meta.url)),
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
		});
		return dirname(commonDir.trim());
	} catch {
		return undefined;
	}
}

const checkout = mainCheckout();
const envFile = checkout && join(checkout, ".env.local");
if (envFile && existsSync(envFile)) process.loadEnvFile(envFile);
