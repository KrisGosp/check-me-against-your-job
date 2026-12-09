"use client";

import { useState, type FormEvent } from "react";
import { refusalMessages } from "@/domain/limits";
import type { Outcome } from "@/domain/types";

export function CheckForm() {
	const [ad, setAd] = useState("");
	const [message, setMessage] = useState("");
	const [pending, setPending] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		try {
			const response = await fetch("/api/check", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ ad }),
			});
			const outcome = (await response.json()) as Outcome;
			setMessage(outcome.ok ? "" : refusalMessages[outcome.reason]);
		} catch {
			setMessage(refusalMessages.unavailable);
		} finally {
			setPending(false);
		}
	}

	return (
		<form onSubmit={submit}>
			<label htmlFor="ad" style={{ display: "block", marginBottom: "0.5rem" }}>
				Job ad
			</label>
			<textarea id="ad" value={ad} onChange={(event) => setAd(event.target.value)} rows={16} style={{ width: "100%" }} />
			<button type="submit" disabled={pending} style={{ marginTop: "0.5rem" }}>
				Check
			</button>
			<p role="alert">{message}</p>
		</form>
	);
}
