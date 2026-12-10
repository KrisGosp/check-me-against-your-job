import { labels } from "@/domain/labels";
import type { Language, Result } from "@/domain/types";

export function Results({ language, results }: { language: Language; results: Result[] }) {
	return (
		<section aria-label="Results" lang={language} data-results="">
			{results.length === 0 ? (
				<p>{labels.noTechnicalSkills}</p>
			) : (
				<ul>
					{results.map((result, index) => (
						<li key={index} data-result="" data-status={result.status} data-nice-to-have={String(result.niceToHave)}>
							<strong data-term="">{result.term}</strong>: {result.status === "yes" ? labels.yes : labels.missing}
							{result.niceToHave && ` (${labels.niceToHave})`}
							{result.status === "yes" && (
								<ul>
									{result.lines.map((line) => (
										<li key={line.name} data-line="" data-skill={line.name} data-category={line.category} data-level={line.level}>
											{line.name}, {line.category}, {labels.levels[line.level]}
										</li>
									))}
								</ul>
							)}
						</li>
					))}
				</ul>
			)}
		</section>
	);
}
