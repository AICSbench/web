// Display formatting only. Every number comes from the export as is.

const percentFormat = new Intl.NumberFormat('en-US', {
	style: 'percent',
	maximumFractionDigits: 1
});

/** 0.6666 -> "66.7%". */
export function percent(rate: number): string {
	return percentFormat.format(rate);
}

/** 630 -> "10m 30s", 42.4 -> "42s". */
export function duration(seconds: number): string {
	const total = Math.round(seconds);
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	const rest = total % 60;
	if (hours > 0) return `${hours}h ${minutes}m`;
	if (minutes > 0) return `${minutes}m ${rest}s`;
	return `${rest}s`;
}

/** A mean of whole counts to one decimal: 0.333 -> "0.3", 2 -> "2.0". */
export function meanCount(value: number): string {
	return value.toFixed(1);
}

/** 0.4213 -> "$0.42". */
export function usd(value: number): string {
	return value < 0.01 && value > 0 ? `$${value.toFixed(4)}` : `$${value.toFixed(2)}`;
}

/** 0.4213 -> "~$0.42", 0.0042 -> "~$0.0042". */
export function estimatedUsd(value: number): string {
	return `~${usd(value)}`;
}

const perMillionFormat = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	minimumFractionDigits: 2,
	maximumFractionDigits: 4
});

/** A maker's USD rate per million tokens: 0.1 -> "$0.10", 0.003 -> "$0.003". */
export function usdPerMillion(value: number): string {
	return perMillionFormat.format(value);
}

const tokenFormat = new Intl.NumberFormat('en-US');

/** 1050000 -> "1,050,000". */
export function tokens(value: number): string {
	return tokenFormat.format(value);
}

/** 2500000 -> "2.5M", 12400 -> "12.4k", 850 -> "850". */
export function compactTokens(value: number): string {
	if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
	if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
	return Math.round(value).toLocaleString('en-US');
}

/** "2026-11-19T00:00:00Z" -> "2026-11-19". */
export function day(iso: string): string {
	return iso.slice(0, 10);
}

/** Section axis (`by`) to a column label. */
export function axisLabel(by: string): string {
	const labels: Record<string, string> = {
		harness_model: 'Harness + model',
		harness: 'Harness',
		harness_version: 'Harness version',
		model: 'Model',
		stack: 'Stack',
		language: 'Language',
		framework: 'Framework',
		provider: 'Provider',
		task: 'Task'
	};
	return Object.hasOwn(labels, by) ? labels[by] : by;
}

/** A provider slug for display; legacy trials have no recorded provider. */
export function providerLabel(provider: string): string {
	return provider === 'unknown' ? 'provider not recorded' : provider;
}

/** Labels for the values a section holds fixed. */
export const FIXED_LABELS: Record<string, string> = {
	task: 'Task',
	task_version: 'Version',
	tooling_mode: 'Tooling',
	auth_mode: 'Auth',
	max_repairs: 'Repairs',
	max_parallel: 'Parallel',
	suite_sha256: 'Suite',
	stack: 'Stack',
	harness: 'Harness',
	model: 'Model',
	provider: 'Provider'
};

/**
 * True when core recorded that the installed framework changed during the trial
 * (`framework_version_changed`, added to the export by task 8). Read the flag only:
 * comparing framework_version with framework_version_installed mislabels stacks that
 * take no version. Exports from before task 8 have no key, which counts as not checked.
 */
export function versionChanged(trial: object): boolean {
	return (
		(trial as { framework_version_changed?: boolean | null }).framework_version_changed === true
	);
}

/** 59 -> "59", 85.4 -> "85.4", 59.04 -> "59". */
export function securityPoints(value: number): string {
	const rounded = Math.round(value * 10) / 10;
	return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** 0.048 -> "<0.1", 0.2 -> "0.2", 2 -> "2". Preserves small positive finding means. */
export function securityFindingMean(value: number): string {
	const rounded = Math.round(value * 10) / 10;
	if (value > 0 && rounded === 0) return '<0.1';
	return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** 59 -> "59/100", 85.4 -> "85.4/100". */
export function securityScore(value: number): string {
	return `${securityPoints(value)}/100`;
}

/**
 * Formatted raw security score when it differs from the capped score at displayed
 * precision, or null when they match (or either value is missing).
 */
export function securityRawDelta(
	score: number | null | undefined,
	rawScore: number | null | undefined
): string | null {
	if (score === null || score === undefined || rawScore === null || rawScore === undefined) {
		return null;
	}
	const shown = securityPoints(score);
	const shownRaw = securityPoints(rawScore);
	return shownRaw === shown ? null : shownRaw;
}

/** Map a 0-100 security score to its letter grade (A-F). */
export function securityGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
	if (score >= 90) return 'A';
	if (score >= 80) return 'B';
	if (score >= 70) return 'C';
	if (score >= 60) return 'D';
	return 'F';
}

/** Badge colour class for a security grade/score. */
export function securityBadgeTier(
	grade: string | null | undefined,
	score: number | null | undefined
): 'verified' | 'warn' | 'danger' {
	const letter = (grade ?? (score !== null && score !== undefined ? securityGrade(score) : 'F'))
		.trim()
		.toUpperCase();
	if (letter === 'A' || letter === 'B') return 'verified';
	if (letter === 'C' || letter === 'D') return 'warn';
	return 'danger';
}

/** Combined Critical and High security counts across DAST and SAST for one trial. */
export function securitySeverityCounts(trial: {
	dast_critical?: number | null;
	dast_high?: number | null;
	sast_critical?: number | null;
	sast_high?: number | null;
}): { critical: number; high: number } {
	return {
		critical: (trial.dast_critical ?? 0) + (trial.sast_critical ?? 0),
		high: (trial.dast_high ?? 0) + (trial.sast_high ?? 0)
	};
}

/** Short breakdown text for one trial's DAST + SAST security sub-scores. */
export function securityBreakdown(trial: {
	dast_cwes_passed?: number | null;
	dast_cwes_total?: number | null;
	dast_critical?: number | null;
	dast_high?: number | null;
	sast_score?: number | null;
	sast_critical?: number | null;
	sast_high?: number | null;
	sast_medium?: number | null;
}): string {
	const parts: string[] = [];
	if (
		trial.dast_cwes_passed !== null &&
		trial.dast_cwes_passed !== undefined &&
		trial.dast_cwes_total !== null &&
		trial.dast_cwes_total !== undefined
	) {
		const dastSev: string[] = [];
		if (trial.dast_critical) dastSev.push(`${trial.dast_critical}C`);
		if (trial.dast_high) dastSev.push(`${trial.dast_high}H`);
		parts.push(
			dastSev.length > 0
				? `DAST ${trial.dast_cwes_passed}/${trial.dast_cwes_total} CWEs (${dastSev.join('/')})`
				: `DAST ${trial.dast_cwes_passed}/${trial.dast_cwes_total} CWEs`
		);
	}
	if (trial.sast_score !== null && trial.sast_score !== undefined) {
		const findings: string[] = [];
		if (trial.sast_critical) findings.push(`${trial.sast_critical}C`);
		if (trial.sast_high) findings.push(`${trial.sast_high}H`);
		if (trial.sast_medium) findings.push(`${trial.sast_medium}M`);
		parts.push(
			findings.length > 0
				? `SAST ${trial.sast_score} (${findings.join('/')})`
				: `SAST ${trial.sast_score}`
		);
	}
	return parts.join(' · ');
}
