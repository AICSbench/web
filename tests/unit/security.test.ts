import { describe, expect, it } from 'vitest';
import {
	securityBadgeTier,
	securityBreakdown,
	securityGrade,
	securityScore
} from '../../src/lib/format.ts';

describe('security formatting helpers', () => {
	it('formats integer and fractional security scores', () => {
		expect(securityScore(59)).toBe('59/100');
		expect(securityScore(100)).toBe('100/100');
		expect(securityScore(85.5)).toBe('85.5/100');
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
});
