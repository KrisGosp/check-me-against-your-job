// Usage: node .claude/skills/verify-job-check/scripts/eval.mjs [--run <id>] [--cwd <checkout>] [--check | --probes]
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs, stamp, targetCheckout, verifyRoot, writeResult } from "./lib.mjs";

const args = parseArgs();
const checkout = targetCheckout(args.cwd);
const id = typeof args.run === "string" ? args.run : `eval-${stamp()}`;
const dir = join(verifyRoot(), id, "eval");
mkdirSync(dir, { recursive: true });

const flags = ["check", "probes"].filter((flag) => args[flag]).map((flag) => `--${flag}`);
const command = ["npm run eval", ...(flags.length > 0 ? ["--", ...flags] : [])].join(" ");
const run = spawnSync(command, { cwd: checkout, encoding: "utf8", shell: true, windowsHide: true });
process.stdout.write(run.stdout);
process.stderr.write(run.stderr);
writeFileSync(join(dir, "stdout.txt"), run.stdout);
writeFileSync(join(dir, "stderr.txt"), run.stderr);

const predicates = [{ name: `${command} exits 0`, pass: run.status === 0, detail: `exit ${run.status}` }];
const details = /^details: (.+)$/m.exec(run.stdout)?.[1];
if (details) copyFileSync(resolve(checkout, details), join(dir, "details.json"));
if (!args.probes) predicates.push({ name: "details file saved", pass: Boolean(details), detail: details ? "details.json" : "no details line" });

console.log(`evidence: .verify/${id}/eval/`);
process.exit(writeResult(dir, command, predicates, { checkout }) ? 0 : 1);
