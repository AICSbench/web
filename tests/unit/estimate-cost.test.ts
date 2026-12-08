import { describe, expect, it } from 'vitest';
import { compactTokens } from '#lib/format.ts';
import { estimateTrialCostUsd } from '#lib/server/directories.ts';
import { groupRunTrials } from '#lib/run-summary.ts';
import type { TrialRow } from '#lib/types/export.ts';

function trial(overrides: Partial<TrialRow> = {}): TrialRow {
	return {
		run_id: 'run-1',
		trial_id: 'trial-1',
		trial_index: 0,
		max_repairs: 2,
		max_parallel: 1,
		task: 'task-management-api',
		task_version: '2',
		agent: 'codex',
		model: 'gpt-6-luna',
		stack: 'fastapi',
		language: 'python',
		language_version: '3.12',
		framework: 'fastapi',
		framework_version: '0.115',
		tooling_mode: 'default',
		auth_mode: 'subscription',
		status: 'passed',
		rate_limited: false,
		agent_seconds: 120,
		wall_seconds: 130,
		tests_passed: 10,
		tests_failed: 0,
		tests_total: 10,
		repair_iterations: 0,
		token_scheme: 'openai',
		input_tokens: 100_000,
		cached_input_tokens: 40_000,
		output_tokens: 10_000,
		reasoning_tokens: 2_000,
		total_tokens: 110_000,
		cost_usd: null,
		cost_availability: 'unavailable',
		harness: 'codex',
		harness_version: '1.0.0',
		requested_model: 'gpt-6-luna',
		reasoning_effort: null,
		language_version_installed: '3.12',
		framework_version_installed: '0.115',
		provider: 'openai',
		endpoint_host: null,
		framework_version_changed: false,
		verified: true,
		logs_available: true,
		suite_sha256: 'abc',
		submitted_at: '2026-11-18T00:00:00Z',
		submitter: 'maintainer',
		...overrides
	};
}

describe('estimateTrialCostUsd', () => {
	it('computes OpenAI-scheme cost from catalog baseline list prices', () => {
		// gpt-6-luna: $0.10/1M input, $0.01/1M cached, $0.50/1M output
		// uncached = 60k * 0.10 / 1e6 = 0.006
		// cached   = 40k * 0.01 / 1e6 = 0.0004
		// output   = 10k * 0.50 / 1e6 = 0.005 (openai includes reasoning in output)
		expect(estimateTrialCostUsd(trial())).toBeCloseTo(0.0114, 10);
	});

	it('prices native Terra subscription trials but not explicit gateways without a matching rate', () => {
		const terra = trial({ model: 'gpt-6.1-terra', requested_model: 'gpt-6.1-terra' });
		const [group] = groupRunTrials([
			terra,
			{ ...terra, trial_id: 'gateway', endpoint_host: 'gateway.example' }
		]);
		// 60K uncached at $1/M, 40K cached at $0.05/M, 10K output at $5/M.
		expect(group.trials[0].estimatedCostUsd).toBeCloseTo(0.112, 10);
		expect(group.trials[0].cost_usd).toBeNull();
		expect(group.trials[1].estimatedCostUsd).toBeNull();
		expect(group.rows[0].pricedTrials).toBe(1);
		expect(group.rows[0].estimatedCostUsd).toBeCloseTo(0.112, 10);
	});

	it('only prices an explicit endpoint when it matches the exported model’s rate source', () => {
		const direct = { endpoint_host: 'api.openai.com', model: 'gpt-6.1-terra' };
		expect(estimateTrialCostUsd(trial(direct))).toBeCloseTo(0.112, 10);
		expect(estimateTrialCostUsd(trial({ ...direct, model: 'z-ai/glm-5.3-flash' }))).toBeNull();
		expect(estimateTrialCostUsd(trial({ ...direct, model: 'codex-default' }))).toBeNull();
	});

	it('adds reasoning tokens to output under opencode scheme', () => {
		// glm-5.3-flash: $0.15/1M input, $0.03/1M cached, $0.50/1M output
		// uncached = 60k * 0.15 / 1e6 = 0.009
		// cached   = 40k * 0.03 / 1e6 = 0.0012
		// output   = (10k + 2k) * 0.50 / 1e6 = 0.006
		const row = trial({
			harness: 'opencode',
			model: 'z-ai/glm-5.3-flash',
			token_scheme: null
		});
		expect(estimateTrialCostUsd(row)).toBeCloseTo(0.0162, 10);
	});

	it('returns null for opencode when reasoning_tokens is missing', () => {
		const row = trial({
			harness: 'opencode',
			model: 'z-ai/glm-5.3-flash',
			token_scheme: null,
			reasoning_tokens: null
		});
		expect(estimateTrialCostUsd(row)).toBeNull();
	});

	it('returns null for uncatalogued models or unsupported schemes', () => {
		expect(estimateTrialCostUsd(trial({ model: 'unknown-model' }))).toBeNull();
		expect(estimateTrialCostUsd(trial({ token_scheme: 'anthropic' }))).toBeNull();
	});

	it('returns null when required token counts are missing or inconsistent', () => {
		expect(estimateTrialCostUsd(trial({ input_tokens: null }))).toBeNull();
		expect(estimateTrialCostUsd(trial({ cached_input_tokens: 200_000 }))).toBeNull();
		expect(estimateTrialCostUsd(trial({ output_tokens: -1 }))).toBeNull();
	});
});

describe('compactTokens', () => {
	it('formats millions, thousands, and small counts', () => {
		expect(compactTokens(2_500_000)).toBe('2.5M');
		expect(compactTokens(12_400)).toBe('12.4k');
		expect(compactTokens(850)).toBe('850');
	});
});
