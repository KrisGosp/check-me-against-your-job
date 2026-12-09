// Windows only: launch.mjs starts this detached, so it outlives launch (Node kills non-detached children when it exits).
// A detached process has no console, and every child Next starts from one opens a visible console window.
// So this starts Next with a hidden console that Next's own children share, and copies its output to the log.
// Usage: node serve.mjs <next bin> <next args...>
import { spawn } from "node:child_process";

const child = spawn(process.execPath, process.argv.slice(2), { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
child.stdout.pipe(process.stdout);
child.stderr.pipe(process.stderr);
child.on("exit", (code) => process.exit(code ?? 1));
