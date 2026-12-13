import { describe, expect, it } from 'vitest';
import { groupRunTrials, runInsights } from '../../src/lib/run-summary.ts';
import type { TrialRow } from '../../src/lib/types/export.ts';

function trial(overrides: Partial<TrialRow> = {}): TrialRow {
	return {
		run_id: 'r1',
		trial_id: 't1',
		trial_index: 0,
		max_repairs: 0,
		max_parallel: 1,
		task: 'task',
		task_version: '1',
		agent: 'codex',
		model: 'gpt-6-luna',
		stack: 'fastapi',
		language: 'python',
		language_version: '3.13',
		framework: 'fastapi',
		framework_version: '0.129',
		tooling_mode: 'standard',
		auth_mode: 'subscription',
		status: 'passed',
		rate_limited: false,
		agent_seconds: 100,
		wall_seconds: null,
		tests_passed: null,
		tests_failed: null,
		tests_total: null,
		repair_iterations: null,
		token_scheme: null,
		input_tokens: null,
		cached_input_tokens: null,
		output_tokens: null,
		reasoning_tokens: null,
		total_tokens: null,
		cost_usd: null,
		cost_availability: 'unavailable',
		harness: 'codex',
		harness_version: '0.167.2',
		requested_model: 'gpt-6-luna',
		reasoning_effort: null,
		language_version_installed: null,
		framework_version_installed: null,
		provider: 'openai',
		endpoint_host: null,
		verified: true,
		logs_available: false,
		suite_sha256: 'a'.repeat(64),
		submitted_at: '2026-11-20T00:00:00Z',
		submitter: 'fixture',
		...overrides
	};
}

describe('groupRunTrials', () => {
	it('keeps stacks and harness + model combinations separate', () => {
		const groups = groupRunTrials([
			trial({ stack: 'fastapi-latest', agent_seconds: 100 }),
			trial({ stack: 'fastapi', agent_seconds: 200 }),
			trial({ stack: 'fastapi-latest', harness: 'claude', model: 'claude-opus-5-5' }),
			trial({ stack: 'fastapi-latest', agent_seconds: 140 }),
			trial({ stack: 'fastapi', agent_seconds: null }),
			trial({ stack: 'fastapi', status: 'failed', agent_seconds: 300 })
		]);

		expect(groups.map((group) => group.stack)).toEqual(['fastapi', 'fastapi-latest']);
		expect(groups[0].trials).toHaveLength(3);
		expect(groups[0].rows).toHaveLength(1);
		expect(groups[0].rows[0]).toMatchObject({
			stack: 'fastapi',
			harness: 'codex',
			model: 'gpt-6-luna',
			trials: 3,
			passed: 2,
			pass_rate: 2 / 3,
			timed: 1,
			mean_agent_seconds: 200
		});

		expect(groups[1].rows.map((row) => `${row.harness} + ${row.model}`)).toEqual([
			'claude + claude-opus-5-5',
			'codex + gpt-6-luna'
		]);
		expect(groups[1].rows[1]).toMatchObject({
			trials: 2,
			passed: 2,
			pass_rate: 1,
			timed: 2,
			mean_agent_seconds: 120
		});
		expect(groups[1].rows.reduce((count, row) => count + row.trials, 0)).toBe(3);
		expect(
			groups.flatMap((group) => group.rows).reduce((count, row) => count + row.trials, 0)
		).toBe(6);
	});

	it('adds cache hit rate and repairs per combination and per trial, never as zero', () => {
		const groups = groupRunTrials([
			trial({ trial_id: 'a', input_tokens: 1000, cached_input_tokens: 600, repair_iterations: 0 }),
			trial({ trial_id: 'b', input_tokens: 2000, cached_input_tokens: 1500, repair_iterations: 1 }),
			trial({
				trial_id: 'c',
				input_tokens: 500,
				cached_input_tokens: 900,
				repair_iterations: null
			}),
			trial({ trial_id: 'd', harness: 'claude', model: 'claude-opus-5-5' })
		]);
		const [claude, codex] = groups[0].rows;
		expect(codex).toMatchObject({
			cache_hit_rate: 2100 / 3000,
			cache_samples: 2,
			mean_repairs: 0.5,
			repair_samples: 2
		});
		expect(claude).toMatchObject({
			cache_hit_rate: null,
			cache_samples: 0,
			mean_repairs: null,
			repair_samples: 0
		});
		const byId = Object.fromEntries(groups[0].trials.map((row) => [row.trial_id, row]));
		expect(byId.a).toMatchObject({ cacheHitRate: 0.6, repairs: 0 });
		expect(byId.b).toMatchObject({ cacheHitRate: 0.75, repairs: 1 });
		expect(byId.c).toMatchObject({ cacheHitRate: null, repairs: null });
	});

	it('averages agent time over passed trials only, and reports unavailable instead of zero', () => {
		const groups = groupRunTrials([
			trial({ trial_id: 'passed-1', agent_seconds: 100 }),
			trial({ trial_id: 'failed', status: 'failed', agent_seconds: 999 }),
			trial({ trial_id: 'passed-2', agent_seconds: 140 })
		]);

		expect(groups[0].rows[0].mean_agent_seconds).toBe(120);
		expect(groups[0].rows[0].timed).toBe(2);

		const untimed = groupRunTrials([
			trial({ trial_id: 'passed', agent_seconds: null }),
			trial({ trial_id: 'failed', status: 'failed', agent_seconds: 999 })
		]);
		expect(untimed[0].rows[0].passed).toBe(1);
		expect(untimed[0].rows[0].timed).toBe(0);
		expect(untimed[0].rows[0].mean_agent_seconds).toBeNull();
	});

	it('leaves rate-limited passed trials out of the mean agent time', () => {
		const groups = groupRunTrials([
			trial({ trial_id: 'limited', rate_limited: true, agent_seconds: 900 }),
			trial({ trial_id: 'timed', agent_seconds: 100 })
		]);

		expect(groups[0].rows[0]).toMatchObject({
			trials: 2,
			passed: 2,
			pass_rate: 1,
			timed: 1,
			mean_agent_seconds: 100
		});
	});

	it('averages recorded token usage across outcomes and keeps missing usage separate from zero', () => {
		const [group] = groupRunTrials([
			trial({ total_tokens: 100 }),
			trial({ status: 'failed', total_tokens: 350 }),
			trial({ status: 'rate_limited', rate_limited: true, total_tokens: 0 }),
			trial(),
			trial({ model: 'other-model' })
		]);

		expect(group.rows[0]).toMatchObject({ trials: 4, token_samples: 3, mean_total_tokens: 150 });
		expect(group.rows[1]).toMatchObject({ trials: 1, token_samples: 0, mean_total_tokens: null });
	});

	it('averages security scores across passed and failed trials, excluding rate-limited ones', () => {
		const [group] = groupRunTrials([
			trial({ status: 'passed', security_score: 90, security_raw_score: 90 }),
			trial({ status: 'failed', security_score: 50, security_raw_score: 80 }),
			trial({
				status: 'failed',
				rate_limited: true,
				security_score: 0,
				security_raw_score: 0
			}),
			trial({ status: 'failed' })
		]);

		expect(group.rows[0]).toMatchObject({
			trials: 4,
			security_samples: 2,
			mean_security_score: 70,
			mean_security_raw_score: 85
		});
	});

	it('returns no groups for a run without trials', () => {
		expect(groupRunTrials([])).toEqual([]);
	});
});

describe('runInsights', () => {
	it('compares only stacks in one setup and excludes rate-limited trials from the mean', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: 100 }),
				trial({ trial_id: 'f2', stack: 'fastapi', agent_seconds: 110 }),
				trial({ trial_id: 'f3', stack: 'fastapi', agent_seconds: 120 }),
				trial({
					trial_id: 'f4',
					stack: 'fastapi',
					agent_seconds: 900,
					rate_limited: true
				}),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: 200 }),
				trial({ trial_id: 'l2', stack: 'laravel', agent_seconds: 210 }),
				trial({ trial_id: 'l3', stack: 'laravel', agent_seconds: 220 })
			],
			'Task Management REST API'
		);
		const text = insights.join('\n');

		expect(text).toContain(
			'Task Management REST API version 1 (acceptance suite aaaaaaaa) has 7 verified trials across 2 stacks and 1 setup variant.'
		);
		expect(text).toContain('7 of 7 trials passed (100% pass rate)');
		expect(text).toContain(
			'fastapi recorded the lowest mean agent time at 1m 50s across 3 timed passing trials'
		);
		expect(text).toContain('versus 3m 30s for laravel (3 timed passing trials)');
		expect(text).toContain(
			'The comparison covers 2 stacks with at least 2 timed passing trials each.'
		);
		expect(text).toContain('The compared stacks had the same 100% pass rate');
		expect(text).not.toContain('directional');
	});

	it('does not compare stacks that differ in harness', () => {
		const insights = runInsights(
			[
				trial({ stack: 'fastapi', harness: 'codex', agent_seconds: 100 }),
				trial({ stack: 'fastapi', harness: 'codex', agent_seconds: 110 }),
				trial({ stack: 'laravel', harness: 'claude', agent_seconds: 200 }),
				trial({ stack: 'laravel', harness: 'claude', agent_seconds: 210 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).not.toContain('lowest mean agent time');
		expect(text).toContain("The run's 2 stacks do not share a comparable setup");
	});

	it('does not compare stacks that differ in the agent field', () => {
		const insights = runInsights(
			[
				trial({ stack: 'fastapi', agent: 'codex', agent_seconds: 100 }),
				trial({ stack: 'fastapi', agent: 'codex', agent_seconds: 110 }),
				trial({ stack: 'laravel', agent: 'other-agent', agent_seconds: 200 }),
				trial({ stack: 'laravel', agent: 'other-agent', agent_seconds: 210 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).not.toContain('lowest mean agent time');
		expect(text).toContain("The run's 2 stacks do not share a comparable setup");
	});

	it('does not compare stacks that differ in model', () => {
		const insights = runInsights(
			[
				trial({ stack: 'fastapi', model: 'gpt-6-luna', agent_seconds: 100 }),
				trial({ stack: 'fastapi', model: 'gpt-6-luna', agent_seconds: 110 }),
				trial({ stack: 'laravel', model: 'claude-opus-5-5', agent_seconds: 200 }),
				trial({ stack: 'laravel', model: 'claude-opus-5-5', agent_seconds: 210 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).not.toContain('lowest mean agent time');
		expect(text).toContain("The run's 2 stacks do not share a comparable setup");
	});

	it('does not compare stacks that differ in provider', () => {
		const insights = runInsights(
			[
				trial({ stack: 'fastapi', provider: 'openai', agent_seconds: 100 }),
				trial({ stack: 'fastapi', provider: 'openai', agent_seconds: 110 }),
				trial({ stack: 'laravel', provider: 'openrouter', agent_seconds: 200 }),
				trial({ stack: 'laravel', provider: 'openrouter', agent_seconds: 210 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).not.toContain('lowest mean agent time');
		expect(text).toContain("The run's 2 stacks do not share a comparable setup");
	});

	it('does not compare stacks that differ in agent configuration', () => {
		const insights = runInsights(
			[
				trial({ stack: 'fastapi', max_repairs: 0, agent_seconds: 100 }),
				trial({ stack: 'fastapi', max_repairs: 0, agent_seconds: 110 }),
				trial({ stack: 'laravel', max_repairs: 1, agent_seconds: 200 }),
				trial({ stack: 'laravel', max_repairs: 1, agent_seconds: 210 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).not.toContain('lowest mean agent time');
		expect(text).toContain("The run's 2 stacks do not share a comparable setup");
	});

	it('calls small samples directional and explains the pass-rate trade-off', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: 100 }),
				trial({ trial_id: 'f2', stack: 'fastapi', agent_seconds: 110 }),
				trial({ trial_id: 'f3', stack: 'fastapi', status: 'failed', agent_seconds: 90 }),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: 200 }),
				trial({ trial_id: 'l2', stack: 'laravel', agent_seconds: 210 }),
				trial({ trial_id: 'l3', stack: 'laravel', agent_seconds: 220 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain(
			'fastapi recorded the lowest mean agent time at 1m 45s across 2 timed passing trials'
		);
		expect(text).toContain('versus 3m 30s for laravel (3 timed passing trials)');
		expect(text).toContain(
			'The trade-off is reliability: laravel passed 3 of 3 trials (100%), while fastapi passed 2 of 3 (66.7%).'
		);
		expect(text).toContain('directional rather than a confident ranking');
	});

	it('never compares verified and community trials', () => {
		const insights = runInsights(
			[trial({ stack: 'fastapi', verified: true }), trial({ stack: 'laravel', verified: false })],
			'Task'
		);

		expect(insights).toHaveLength(1);
		expect(insights[0]).toContain('both verified and community trials');
		expect(insights[0]).not.toContain('mean agent time');
	});

	it('never compares across different tasks', () => {
		const insights = runInsights(
			[trial({ stack: 'fastapi', task: 'task-a' }), trial({ stack: 'laravel', task: 'task-b' })],
			'Task'
		);

		expect(insights).toHaveLength(1);
		expect(insights[0]).toContain('more than one task, version, or acceptance suite');
	});

	it('never compares across task versions', () => {
		const insights = runInsights(
			[
				trial({ stack: 'fastapi', task_version: '1' }),
				trial({ stack: 'laravel', task_version: '2' })
			],
			'Task'
		);

		expect(insights).toHaveLength(1);
		expect(insights[0]).toContain('more than one task, version, or acceptance suite');
	});

	it('never compares across acceptance suites', () => {
		const insights = runInsights(
			[
				trial({ stack: 'fastapi', suite_sha256: 'a'.repeat(64) }),
				trial({ stack: 'laravel', suite_sha256: 'b'.repeat(64) })
			],
			'Task'
		);

		expect(insights).toHaveLength(1);
		expect(insights[0]).toContain('more than one task, version, or acceptance suite');
	});

	it('compares pass rates without inventing a duration when timing is missing', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: null }),
				trial({ trial_id: 'f2', stack: 'fastapi', agent_seconds: null }),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: null }),
				trial({
					trial_id: 'l2',
					stack: 'laravel',
					status: 'failed',
					agent_seconds: null
				})
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain(
			'fastapi had the highest pass rate at 100% (2/2), compared with 50% (1/2) for laravel'
		);
		expect(text).toContain(
			'No stack in this setup has at least 2 timed passing trials, so no mean agent time is compared.'
		);
		expect(text).toContain('Treat this pass-rate gap as directional');
		expect(text).not.toContain('mean agent time of');
	});

	it('picks the setup that actually has two comparable stacks', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'a1', stack: 'fastapi', harness: 'aaa', agent_seconds: null }),
				trial({ trial_id: 'a2', stack: 'fastapi', harness: 'aaa', agent_seconds: null }),
				trial({ trial_id: 'a3', stack: 'fastapi', harness: 'aaa', agent_seconds: null }),
				trial({ trial_id: 'a4', stack: 'laravel', harness: 'aaa', agent_seconds: null }),
				trial({ trial_id: 'b1', stack: 'fastapi', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b2', stack: 'fastapi', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b3', stack: 'laravel', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b4', stack: 'laravel', harness: 'zzz', agent_seconds: null })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('Within the best-covered comparable setup, zzz + gpt-6-luna via openai');
		expect(text).toContain('both had a 100% pass rate');
		expect(text).not.toContain('No two stacks in this run share');
	});

	it('does not claim a time difference when the compared means are tied', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: 100 }),
				trial({ trial_id: 'f2', stack: 'fastapi', agent_seconds: 120 }),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: 100 }),
				trial({ trial_id: 'l2', stack: 'laravel', agent_seconds: 120 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('same 100% pass rate and mean agent time');
		expect(text).toContain('does not separate them');
		expect(text).not.toContain('difference is time rather than reliability');
	});

	it('distinguishes setup variants that share a harness and model label', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'a1', stack: 'fastapi', max_repairs: 0, agent_seconds: 100 }),
				trial({ trial_id: 'a2', stack: 'fastapi', max_repairs: 0, agent_seconds: 110 }),
				trial({ trial_id: 'a3', stack: 'laravel', max_repairs: 0, agent_seconds: 200 }),
				trial({ trial_id: 'a4', stack: 'laravel', max_repairs: 0, agent_seconds: 210 }),
				trial({ trial_id: 'b1', stack: 'fastapi', max_repairs: 1, agent_seconds: 100 }),
				trial({ trial_id: 'b2', stack: 'fastapi', max_repairs: 1, agent_seconds: 110 }),
				trial({ trial_id: 'b3', stack: 'laravel', max_repairs: 1, agent_seconds: 200 }),
				trial({ trial_id: 'b4', stack: 'laravel', max_repairs: 1, agent_seconds: 210 })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('The run covers 2 setup variants');
		expect(text).toContain('repairs 0');
		expect(text).toContain('repairs 1');
		const labels = text.match(/codex \+ gpt-6-luna via openai \([^)]*\)/g) ?? [];
		expect(new Set(labels).size).toBe(2);
	});

	it('keeps a missing requested model distinct from an explicit one', () => {
		const insights = runInsights(
			[
				trial({
					trial_id: 'a1',
					stack: 'fastapi',
					requested_model: null,
					agent_seconds: 100
				}),
				trial({
					trial_id: 'a2',
					stack: 'fastapi',
					requested_model: null,
					agent_seconds: 110
				}),
				trial({
					trial_id: 'a3',
					stack: 'laravel',
					requested_model: null,
					agent_seconds: 200
				}),
				trial({
					trial_id: 'a4',
					stack: 'laravel',
					requested_model: null,
					agent_seconds: 210
				}),
				trial({
					trial_id: 'b1',
					stack: 'fastapi',
					requested_model: 'gpt-6-luna',
					agent_seconds: 100
				}),
				trial({
					trial_id: 'b2',
					stack: 'fastapi',
					requested_model: 'gpt-6-luna',
					agent_seconds: 110
				}),
				trial({
					trial_id: 'b3',
					stack: 'laravel',
					requested_model: 'gpt-6-luna',
					agent_seconds: 200
				}),
				trial({
					trial_id: 'b4',
					stack: 'laravel',
					requested_model: 'gpt-6-luna',
					agent_seconds: 210
				})
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('requested not recorded');
		expect(text).toContain('requested gpt-6-luna');
		const labels = text.match(/codex \+ gpt-6-luna via openai \([^)]*\)/g) ?? [];
		expect(new Set(labels).size).toBe(2);
	});

	it('says only one stack has timed samples instead of claiming none do', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: 100 }),
				trial({ trial_id: 'f2', stack: 'fastapi', agent_seconds: 110 }),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: null }),
				trial({ trial_id: 'l2', stack: 'laravel', agent_seconds: null })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('Only one stack in this setup has at least 2 timed passing trials');
		expect(text).not.toContain('No stack in this setup has at least 2 timed passing trials');
	});

	it('does not call every stack tied when only the top two are tied', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: null }),
				trial({ trial_id: 'f2', stack: 'fastapi', agent_seconds: null }),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: null }),
				trial({ trial_id: 'l2', stack: 'laravel', agent_seconds: null }),
				trial({ trial_id: 'r1', stack: 'rails', agent_seconds: null }),
				trial({
					trial_id: 'r2',
					stack: 'rails',
					status: 'failed',
					agent_seconds: null
				})
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('The top two stacks tied at 100%');
		expect(text).not.toContain('The compared stacks had the same pass rate');
	});

	it('reports insufficient trials without claiming the setups are incompatible', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: null }),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: null })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('In the best-covered setup');
		expect(text).toContain('fewer than two stacks have at least 2 trials');
		expect(text).not.toContain('do not share a comparable setup');
	});

	it('prefers the pass-rate setup with more trials when no setup has two timed stacks', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'a1', stack: 'fastapi', harness: 'aaa', agent_seconds: 100 }),
				trial({ trial_id: 'a2', stack: 'fastapi', harness: 'aaa', agent_seconds: 110 }),
				trial({ trial_id: 'a3', stack: 'laravel', harness: 'aaa', agent_seconds: null }),
				trial({ trial_id: 'a4', stack: 'laravel', harness: 'aaa', agent_seconds: null }),
				trial({ trial_id: 'b1', stack: 'fastapi', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b2', stack: 'fastapi', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b3', stack: 'fastapi', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b4', stack: 'laravel', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b5', stack: 'laravel', harness: 'zzz', agent_seconds: null }),
				trial({ trial_id: 'b6', stack: 'laravel', harness: 'zzz', agent_seconds: null })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('Within the best-covered comparable setup, zzz + gpt-6-luna via openai');
		expect(text).not.toContain(
			'Within the best-covered comparable setup, aaa + gpt-6-luna via openai'
		);
	});

	it('does not rank stacks with the same pass rate when timing is missing', () => {
		const insights = runInsights(
			[
				trial({ trial_id: 'f1', stack: 'fastapi', agent_seconds: null }),
				trial({ trial_id: 'f2', stack: 'fastapi', agent_seconds: null }),
				trial({ trial_id: 'l1', stack: 'laravel', agent_seconds: null }),
				trial({ trial_id: 'l2', stack: 'laravel', agent_seconds: null })
			],
			'Task'
		);
		const text = insights.join('\n');

		expect(text).toContain('both had a 100% pass rate');
		expect(text).toContain('does not support a stack ranking');
	});

	it('returns no insights for a run without trials', () => {
		expect(runInsights([], 'Task')).toEqual([]);
	});
});
