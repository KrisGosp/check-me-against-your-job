"use client";

import { useState } from "react";
import { friendlyLines } from "@/domain/friendly";
import { refusalMessages } from "@/domain/limits";
import { SAMPLE_AD } from "@/domain/sample-ad";
import type { Outcome } from "@/domain/types";
import { Results } from "@/ui/results";

export function CheckForm() {
	const [ad, setAd] = useState("");
	const [outcome, setOutcome] = useState<Outcome>();
	const [pending, setPending] = useState(false);

	async function check(text: string) {
		setPending(true);
		setOutcome(undefined);
		try {
			const response = await fetch("/api/check", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ ad: text }),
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
			<form
				onSubmit={(event) => {
					event.preventDefault();
					void check(ad);
				}}
			>
				<label htmlFor="ad" style={{ display: "block", marginBottom: "0.5rem" }}>
					Job ad
				</label>
				<textarea id="ad" value={ad} onChange={(event) => setAd(event.target.value)} rows={16} style={{ width: "100%" }} />
				<button type="submit" disabled={pending} style={{ marginTop: "0.5rem" }}>
					Check
				</button>{" "}
				<button
					type="button"
					disabled={pending}
					onClick={() => {
						setAd(SAMPLE_AD);
						void check(SAMPLE_AD);
					}}
				>
					Try a sample
				</button>
				<p role="alert">{outcome?.ok === false ? refusalMessages[outcome.reason] : ""}</p>
			</form>
			{outcome?.ok && <Results language={outcome.language} results={outcome.results} friendly={friendlyLines[outcome.language]} />}
		</>
	);
}
