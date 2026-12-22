import type { FriendlyLines } from "@/domain/friendly";
import { labels } from "@/domain/labels";
import type { Language, Level, Result } from "@/domain/types";

const STRONGEST_FIRST: readonly Level[] = [3, 2, 1];

export function Results({ language, results, friendly }: { language: Language; results: Result[]; friendly: FriendlyLines }) {
	const text = labels[language];
	const missing = results.filter((result) => result.status === "missing");
	return (
		<section aria-labelledby="results-heading">
			<h2 id="results-heading">Results</h2>
			<div lang={language} data-results="">
				{results.length === 0 && <p>{text.noTechnicalSkills}</p>}
				{results.some((result) => result.status === "yes") && (
					<ul className="level-meanings" data-level-meanings="">
						{STRONGEST_FIRST.map((level) => (
							<li key={level}>{`${text.levels[level].word}: ${text.levels[level].meaning}`}</li>
						))}
					</ul>
				)}
				{results.length > 0 && (
					<ul>
						{results.map((result, index) => (
							<li key={index} className="result" data-result="" data-status={result.status} data-nice-to-have={String(result.niceToHave)}>
								<strong className="term" data-term="">
									{result.term}
								</strong>{" "}
								<span className={`badge badge-${result.status}`} data-label="status">
									{text[result.status]}
								</span>{" "}
								{result.niceToHave && (
									<span className="badge badge-nice-to-have" data-label="nice-to-have">
										{text.niceToHave}
									</span>
								)}
								{result.status === "yes" && (
									<ul className="lines">
										{result.lines.map((line) => (
											<li key={line.name} data-line="" data-skill={line.name} data-category={line.category} data-level={line.level}>
												{line.name}, {line.category}, <span className="level" data-label="level">{text.levels[line.level].word}</span>
											</li>
										))}
									</ul>
								)}
								{result.status === "missing" && (
									<p className="friendly" data-friendly="">
										{friendly[missing.indexOf(result) % friendly.length]}
									</p>
								)}
							</li>
						))}
					</ul>
				)}
			</div>
		</section>
	);
}
