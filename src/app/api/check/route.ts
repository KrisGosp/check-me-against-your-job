import { NextResponse } from "next/server";
import { createRateLimiter, type RateLimiter } from "@/domain/rate-limit";
import type { Outcome } from "@/domain/types";
import { liveDeps } from "@/server/check-ad";
import { handleRequest } from "@/server/handle-request";

export const maxDuration = 60;

const shared = globalThis as typeof globalThis & { checkLimiter?: RateLimiter };
const limiter = (shared.checkLimiter ??= createRateLimiter());

function status(outcome: Outcome): number {
	if (outcome.ok) return 200;
	if (outcome.reason === "rate_limited") return 429;
	if (outcome.reason === "unavailable") return 503;
	return 400;
}

export async function POST(request: Request) {
	const body: unknown = await request.json().catch(() => null);
	const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
	const { outcome } = await handleRequest(body, visitor, { ...liveDeps, limiter, now: Date.now });
	return NextResponse.json(outcome, { status: status(outcome) });
}
