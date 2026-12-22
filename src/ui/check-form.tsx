"use client";

import { useState, type FormEvent } from "react";
import { friendlyLines } from "@/domain/friendly";
import { refusalMessages } from "@/domain/limits";
import type { Outcome } from "@/domain/types";
import { Results } from "@/ui/results";

export function CheckForm() {
	const [ad, setAd] = useState("");
	const [outcome, setOutcome] = useState<Outcome>();
	const [pending, setPending] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		setOutcome(undefined);
		try {
			const response = await fetch("/api/check", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ ad }),
			});
			setOutcome((await response.json()) as Outcome);
		} catch {
			setOutcome({ ok: false, reason: "unavailable" });
		} finally {
			setPending(false);
		}
	}

	return (
		<>
			<form onSubmit={submit}>
				<label htmlFor="ad" style={{ display: "block", marginBottom: "0.5rem" }}>
					Job ad
				</label>
				<textarea id="ad" value={ad} onChange={(event) => setAd(event.target.value)} rows={16} style={{ width: "100%" }} />
				<button type="submit" disabled={pending} style={{ marginTop: "0.5rem" }}>
					Check
				</button>
				<p role="alert">{outcome?.ok === false ? refusalMessages[outcome.reason] : ""}</p>
			</form>
			{outcome?.ok && <Results language={outcome.language} results={outcome.results} friendly={friendlyLines[outcome.language]} />}
		</>
	);
}
