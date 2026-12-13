import { describe, expect, it } from 'vitest';
import {
	summarizeCacheHitRate,
	summarizeRepairs,
	trialCacheHitRate,
	trialRepairs
} from '../../src/lib/usage-metrics.ts';

describe('trialCacheHitRate', () => {
	it('divides cached input tokens by input tokens', () => {
		expect(trialCacheHitRate({ input_tokens: 1000, cached_input_tokens: 250 })).toBe(0.25);
		expect(trialCacheHitRate({ input_tokens: 1000, cached_input_tokens: 0 })).toBe(0);
		expect(trialCacheHitRate({ input_tokens: 1000, cached_input_tokens: 1000 })).toBe(1);
	});

	it('returns null for missing, zero or inconsistent counts, never 0', () => {
		expect(trialCacheHitRate({ input_tokens: null, cached_input_tokens: 10 })).toBeNull();
		expect(trialCacheHitRate({ input_tokens: 100, cached_input_tokens: null })).toBeNull();
		expect(trialCacheHitRate({ input_tokens: 0, cached_input_tokens: 0 })).toBeNull();
		expect(trialCacheHitRate({ input_tokens: 100, cached_input_tokens: 101 })).toBeNull();
		expect(trialCacheHitRate({ input_tokens: 100, cached_input_tokens: -1 })).toBeNull();
	});
});

describe('summarizeCacheHitRate', () => {
	it('weights by tokens instead of averaging per-trial ratios', () => {
		const summary = summarizeCacheHitRate([
			{ input_tokens: 100, cached_input_tokens: 0 },
			{ input_tokens: 900, cached_input_tokens: 900 }
		]);
		// A per-trial mean would give 50%; the weighted share is 900 / 1000.
		expect(summary.cacheHitRate).toBeCloseTo(0.9);
		expect(summary.cacheSamples).toBe(2);
	});

	it('leaves out unusable trials and reports how many counted', () => {
		const summary = summarizeCacheHitRate([
			{ input_tokens: 1000, cached_input_tokens: 600 },
			{ input_tokens: null, cached_input_tokens: null },
			{ input_tokens: 0, cached_input_tokens: 0 },
			{ input_tokens: 100, cached_input_tokens: 500 }
		]);
		expect(summary.cacheHitRate).toBeCloseTo(0.6);
		expect(summary.cacheSamples).toBe(1);
	});

	it('is unavailable when no trial has usable counts', () => {
		expect(summarizeCacheHitRate([])).toEqual({ cacheHitRate: null, cacheSamples: 0 });
		expect(summarizeCacheHitRate([{ input_tokens: null, cached_input_tokens: 0 }])).toEqual({
			cacheHitRate: null,
			cacheSamples: 0
		});
	});
});

describe('repair iterations', () => {
	it('keeps a recorded zero and drops missing or invalid counts', () => {
		expect(trialRepairs({ repair_iterations: 0 })).toBe(0);
		expect(trialRepairs({ repair_iterations: 2 })).toBe(2);
		expect(trialRepairs({ repair_iterations: null })).toBeNull();
		expect(trialRepairs({ repair_iterations: -1 })).toBeNull();
	});

	it('averages only the trials that recorded a count', () => {
		expect(
			summarizeRepairs([
				{ repair_iterations: 0 },
				{ repair_iterations: 1 },
				{ repair_iterations: null }
			])
		).toEqual({ meanRepairs: 0.5, repairSamples: 2 });
		expect(summarizeRepairs([{ repair_iterations: null }])).toEqual({
			meanRepairs: null,
			repairSamples: 0
		});
	});
});
