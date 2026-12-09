import type { Checked, Matcher } from "@/domain/types";

export type CheckDeps = { matcher: Matcher };

export const notConnected: Matcher = () => Promise.reject(new Error("Checking is not connected yet."));

export const checkAd: (ad: string, deps: CheckDeps) => Promise<Checked> = async () => ({
	outcome: { ok: false, reason: "unavailable" },
	rejected: [],
});
