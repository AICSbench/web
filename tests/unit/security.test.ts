import { describe, expect, it } from 'vitest';
import {
	securityBadgeTier,
	securityBreakdown,
	securityGrade,
	securityPoints,
	securityRawDelta,
	securityScore,
	securitySeverityCounts
} from '../../src/lib/format.ts';

describe('security formatting helpers', () => {
	it('formats integer and fractional security scores', () => {
		expect(securityPoints(59)).toBe('59');
		expect(securityPoints(59.04)).toBe('59');
		expect(securityPoints(59.333)).toBe('59.3');
		expect(securityScore(59)).toBe('59/100');
		expect(securityScore(100)).toBe('100/100');
		expect(securityScore(85.5)).toBe('85.5/100');
	});

	it('preserves raw-score deltas at displayed precision while suppressing equal values', () => {
		expect(securityRawDelta(59, 86)).toBe('86');
		expect(securityRawDelta(59, 59 + 1 / 3)).toBe('59.3');
		expect(securityRawDelta(59, 59.04)).toBeNull();
		expect(securityRawDelta(59, 59)).toBeNull();
		expect(securityRawDelta(59, null)).toBeNull();
		expect(securityRawDelta(null, 86)).toBeNull();
	});

	it('maps scores to letter grades and badge tiers', () => {
		expect(securityGrade(95)).toBe('A');
		expect(securityGrade(82)).toBe('B');
		expect(securityGrade(74)).toBe('C');
		expect(securityGrade(60)).toBe('D');
		expect(securityGrade(59)).toBe('F');

		expect(securityBadgeTier('A', 95)).toBe('verified');
		expect(securityBadgeTier('B', 82)).toBe('verified');
		expect(securityBadgeTier('C', 74)).toBe('warn');
		expect(securityBadgeTier('D', 60)).toBe('warn');
		expect(securityBadgeTier('F', 59)).toBe('danger');
		expect(securityBadgeTier(null, 88)).toBe('verified');
	});

	it('summarizes DAST CWEs and SAST severity counts cleanly', () => {
		expect(
			securityBreakdown({
				dast_cwes_passed: 12,
				dast_cwes_total: 15,
				sast_score: 100,
				sast_critical: 0,
				sast_high: 0,
				sast_medium: 0
			})
		).toBe('DAST 12/15 CWEs · SAST 100');

		expect(
			securityBreakdown({
				dast_cwes_passed: 15,
				dast_cwes_total: 20,
				dast_critical: 2,
				dast_high: 1,
				sast_score: 100,
				sast_critical: 0,
				sast_high: 0,
				sast_medium: 0
			})
		).toBe('DAST 15/20 CWEs (2C/1H) · SAST 100');

		expect(
			securityBreakdown({
				dast_cwes_passed: 13,
				dast_cwes_total: 15,
				sast_score: 67,
				sast_critical: 1,
				sast_high: 0,
				sast_medium: 1
			})
		).toBe('DAST 13/15 CWEs · SAST 67 (1C/1M)');

		expect(securityBreakdown({ sast_score: 100 })).toBe('SAST 100');
		expect(securityBreakdown({})).toBe('');
	});

	it('sums critical and high severity counts across DAST and SAST', () => {
		expect(
			securitySeverityCounts({
				dast_critical: 2,
				dast_high: 1,
				sast_critical: 1,
				sast_high: 2
			})
		).toEqual({ critical: 3, high: 3 });
		expect(securitySeverityCounts({})).toEqual({ critical: 0, high: 0 });
	});
});
