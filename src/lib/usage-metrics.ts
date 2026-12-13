// Cache hit rate and repair iterations from the exported trial rows.
//
// The core adapters normalise token counts to "all input tokens, of which
// cached" (aicsbench docs/agents.md), so `cached_input_tokens / input_tokens`
// means the same share for every harness that reports both. A count that is
// missing or inconsistent is left out of a summary; it never counts as zero.
import type { TrialRow } from './types/export.ts';

type CacheFields = Pick<TrialRow, 'input_tokens' | 'cached_input_tokens'>;
type RepairFields = Pick<TrialRow, 'repair_iterations'>;

function usableCache(row: CacheFields): { input: number; cached: number } | null {
	const input = row.input_tokens;
	const cached = row.cached_input_tokens;
	if (input === null || input === undefined || cached === null || cached === undefined) return null;
	if (!Number.isFinite(input) || !Number.isFinite(cached)) return null;
	if (input <= 0 || cached < 0 || cached > input) return null;
	return { input, cached };
}

/** Share of a trial's input tokens that the harness reported as cached, or null. */
export function trialCacheHitRate(row: CacheFields): number | null {
	const usable = usableCache(row);
	return usable === null ? null : usable.cached / usable.input;
}

/**
 * Token-weighted cache hit rate over the trials with usable counts:
 * sum(cached_input_tokens) / sum(input_tokens). Weighting by tokens keeps a
 * short failed trial from counting as much as a long one.
 */
export function summarizeCacheHitRate(rows: readonly CacheFields[]): {
	cacheHitRate: number | null;
	cacheSamples: number;
} {
	let input = 0;
	let cached = 0;
	let samples = 0;
	for (const row of rows) {
		const usable = usableCache(row);
		if (usable === null) continue;
		input += usable.input;
		cached += usable.cached;
		samples += 1;
	}
	return { cacheHitRate: samples === 0 ? null : cached / input, cacheSamples: samples };
}

/** A trial's recorded repair iterations, or null when missing or invalid. */
export function trialRepairs(row: RepairFields): number | null {
	const value = row.repair_iterations;
	if (value === null || value === undefined || !Number.isFinite(value) || value < 0) return null;
	return value;
}

/** Mean repair iterations over the trials that recorded a count. */
export function summarizeRepairs(rows: readonly RepairFields[]): {
	meanRepairs: number | null;
	repairSamples: number;
} {
	const values = rows.map(trialRepairs).filter((value): value is number => value !== null);
	return {
		meanRepairs:
			values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length,
		repairSamples: values.length
	};
}
