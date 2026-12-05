// Build-time summaries for the /harnesses/ and /stacks/ directories, header
// hover dropdowns, and homepage highlight cards. Every number comes directly
// from verified trials in the current export.
import type { Crumb } from '../breadcrumb.ts';
import { loadExport } from '../load-export.ts';
import { MODEL_CATALOG, baselineTier, modelForTrialId } from '../models/catalog.ts';
import { summarizeModelResults } from '../models/results.ts';
import type { Page, TrialRow } from '../types/export.ts';
import { absolute, breadcrumbJsonLd } from './pages.ts';

export const DIRECTORY_PATHS = ['/harnesses/', '/stacks/'] as const;

export interface HarnessSummary {
	name: string;
	trials: number;
	passed: number;
	passRate: number;
	meanSeconds: number | null;
	stdevSeconds: number | null;
	meanTokens: number | null;
	estimatedCostUsd: number | null;
	models: string[];
	tasks: { task: string; path: string }[];
	primaryPath: string;
}

export interface StackSummary {
	name: string;
	language: string;
	framework: string;
	trials: number;
	passed: number;
	passRate: number;
	meanSeconds: number | null;
	stdevSeconds: number | null;
	meanTokens: number | null;
	estimatedCostUsd: number | null;
	tasks: { task: string; path: string }[];
	primaryPath: string;
}

export interface NavDropdownData {
	models: {
		displayName: string;
		slug: string;
		maker: string;
		inputUsdPerMillion: number | null;
		passRate: number | null;
	}[];
	harnesses: {
		name: string;
		passRate: number;
		meanTokens: number | null;
		estimatedCostUsd: number | null;
		path: string;
	}[];
	stacks: {
		name: string;
		language: string;
		passRate: number;
		meanSeconds: number | null;
		meanTokens: number | null;
		path: string;
	}[];
}

export interface AgentSummary {
	key: string;
	harness: string;
	model: string;
	provider: string | null;
	profileSlug: string | null;
	trials: number;
	passed: number;
	passRate: number;
	meanSeconds: number | null;
	stdevSeconds: number | null;
	meanTokens: number | null;
	estimatedCostUsd: number | null;
	stacks: number;
}

export interface HomeBoardSlice {
	id: string;
	label: string;
	agents: AgentSummary[];
	harnesses: HarnessSummary[];
	stacks: StackSummary[];
}

export interface HomeBoardPool {
	agents: AgentSummary[];
	harnesses: HarnessSummary[];
	stacks: StackSummary[];
	tasks: HomeBoardSlice[];
}

export interface HomeBoardData {
	verified: HomeBoardPool;
	community: HomeBoardPool;
}
export interface HomeHighlights {
	topAgent: {
		label: string;
		passRate: number;
		meanSeconds: number | null;
		trials: number;
		passed: number;
	} | null;
	efficientHarness: {
		name: string;
		passRate: number;
		meanTokens: number | null;
		estimatedCostUsd: number | null;
		meanSeconds: number | null;
		path: string;
	} | null;
	fastestStack: {
		name: string;
		language: string;
		passRate: number;
		meanSeconds: number | null;
		meanTokens: number | null;
		path: string;
	} | null;
}

function mean(values: number[]): number | null {
	if (values.length === 0) return null;
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stdev(values: number[]): number | null {
	if (values.length < 2) return null;
	const avg = mean(values)!;
	const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
	return Math.sqrt(variance);
}

/**
 * Estimate a trial's API cost in USD from its token counts and the official
 * maker baseline list price in MODEL_CATALOG, matching reporting._estimated_api_cost.
 * Returns null when the model is not in the catalog, the token scheme is
 * unsupported, or any required token count or rate is missing.
 */
export function estimateTrialCostUsd(row: TrialRow): number | null {
	const entry = modelForTrialId(row.model);
	if (!entry) return null;
	const tier = baselineTier(entry);
	const inputRate = tier.inputUsdPerMillion;
	const outputRate = tier.outputUsdPerMillion;
	if (inputRate === null || outputRate === null) return null;

	let scheme = row.token_scheme;
	if (scheme === null && row.harness === 'opencode') {
		scheme = 'opencode';
	} else if (scheme === null && row.harness === 'commandcode') {
		scheme = 'openai';
	}
	if (scheme !== 'openai' && scheme !== 'opencode') return null;

	const totalInput = row.input_tokens;
	const cached = row.cached_input_tokens;
	let output = row.output_tokens;
	if (totalInput === null || cached === null || output === null) return null;
	if (cached < 0 || cached > totalInput || output < 0) return null;

	if (scheme === 'opencode') {
		if (row.reasoning_tokens === null || row.reasoning_tokens < 0) return null;
		output += row.reasoning_tokens;
	}

	let cachedRate = tier.cachedInputUsdPerMillion;
	if (cachedRate === null) {
		if (cached !== 0) return null;
		cachedRate = 0;
	}

	return ((totalInput - cached) * inputRate + cached * cachedRate + output * outputRate) / 1e6;
}

function summarizeHarnesses(trials: readonly TrialRow[], pages: readonly Page[]): HarnessSummary[] {
	const byHarness = new Map<string, TrialRow[]>();
	for (const row of trials) {
		const list = byHarness.get(row.harness) ?? [];
		list.push(row);
		byHarness.set(row.harness, list);
	}
	const harnessPages = pages.filter((page) => page.kind === 'harness');
	return [...byHarness.entries()]
		.map(([name, rows]) => {
			const passedRows = rows.filter((row) => row.status === 'passed');
			const timed = passedRows
				.filter((row) => !row.rate_limited && row.agent_seconds !== null)
				.map((row) => row.agent_seconds as number);
			const tokenSamples = rows
				.filter((row) => row.total_tokens !== null && row.total_tokens !== undefined)
				.map((row) => row.total_tokens as number);
			const costSamples = rows
				.map((row) => estimateTrialCostUsd(row))
				.filter((cost): cost is number => cost !== null);
			const tasks = harnessPages
				.filter((page) => page.params.harness === name && page.params.task)
				.map((page) => ({ task: page.params.task!, path: page.path }))
				.sort((a, b) => a.task.localeCompare(b.task));
			const models = [...new Set(rows.map((row) => row.model))].sort();
			return {
				name,
				trials: rows.length,
				passed: passedRows.length,
				passRate: rows.length > 0 ? passedRows.length / rows.length : 0,
				meanSeconds: mean(timed),
				stdevSeconds: stdev(timed),
				meanTokens: mean(tokenSamples),
				estimatedCostUsd: mean(costSamples),
				models,
				tasks,
				primaryPath: tasks[0]?.path ?? '/harnesses/'
			};
		})
		.sort((a, b) => {
			if (b.passRate !== a.passRate) return b.passRate - a.passRate;
			const aTok = a.meanTokens ?? Infinity;
			const bTok = b.meanTokens ?? Infinity;
			if (aTok !== bTok) return aTok - bTok;
			const aSec = a.meanSeconds ?? Infinity;
			const bSec = b.meanSeconds ?? Infinity;
			if (aSec !== bSec) return aSec - bSec;
			return a.name.localeCompare(b.name);
		});
}

function summarizeStacks(trials: readonly TrialRow[], pages: readonly Page[]): StackSummary[] {
	const byStack = new Map<string, TrialRow[]>();
	for (const row of trials) {
		const list = byStack.get(row.stack) ?? [];
		list.push(row);
		byStack.set(row.stack, list);
	}
	const stackPages = pages.filter((page) => page.kind === 'stack');
	return [...byStack.entries()]
		.map(([name, rows]) => {
			const passedRows = rows.filter((row) => row.status === 'passed');
			const timed = passedRows
				.filter((row) => !row.rate_limited && row.agent_seconds !== null)
				.map((row) => row.agent_seconds as number);
			const tokenSamples = rows
				.filter((row) => row.total_tokens !== null && row.total_tokens !== undefined)
				.map((row) => row.total_tokens as number);
			const costSamples = rows
				.map((row) => estimateTrialCostUsd(row))
				.filter((cost): cost is number => cost !== null);
			const tasks = stackPages
				.filter((page) => page.params.stack === name && page.params.task)
				.map((page) => ({ task: page.params.task!, path: page.path }))
				.sort((a, b) => a.task.localeCompare(b.task));
			const first = rows[0];
			return {
				name,
				language: first?.language ?? '',
				framework: first?.framework ?? '',
				trials: rows.length,
				passed: passedRows.length,
				passRate: rows.length > 0 ? passedRows.length / rows.length : 0,
				meanSeconds: mean(timed),
				stdevSeconds: stdev(timed),
				meanTokens: mean(tokenSamples),
				estimatedCostUsd: mean(costSamples),
				tasks,
				primaryPath: tasks[0]?.path ?? '/stacks/'
			};
		})
		.sort((a, b) => {
			if (b.passRate !== a.passRate) return b.passRate - a.passRate;
			const aSec = a.meanSeconds ?? Infinity;
			const bSec = b.meanSeconds ?? Infinity;
			if (aSec !== bSec) return aSec - bSec;
			const aTok = a.meanTokens ?? Infinity;
			const bTok = b.meanTokens ?? Infinity;
			if (aTok !== bTok) return aTok - bTok;
			return a.name.localeCompare(b.name);
		});
}

function summarizeAgents(trials: readonly TrialRow[]): AgentSummary[] {
	const byAgent = new Map<string, TrialRow[]>();
	for (const row of trials) {
		const key = `${row.harness} + ${row.model}`;
		const list = byAgent.get(key) ?? [];
		list.push(row);
		byAgent.set(key, list);
	}
	return [...byAgent.entries()]
		.map(([key, rows]) => {
			const passedRows = rows.filter((row) => row.status === 'passed');
			const timed = passedRows
				.filter((row) => !row.rate_limited && row.agent_seconds !== null)
				.map((row) => row.agent_seconds as number);
			const tokenSamples = rows
				.filter((row) => row.total_tokens !== null && row.total_tokens !== undefined)
				.map((row) => row.total_tokens as number);
			const costSamples = rows
				.map((row) => estimateTrialCostUsd(row))
				.filter((cost): cost is number => cost !== null);
			const providers = new Set(rows.map((row) => row.provider).filter(Boolean));
			const first = rows[0];
			const profile = first ? modelForTrialId(first.model) : null;
			return {
				key,
				harness: first?.harness ?? '',
				model: first?.model ?? '',
				provider: providers.size === 1 ? ([...providers][0] ?? null) : null,
				profileSlug: profile?.slug ?? null,
				trials: rows.length,
				passed: passedRows.length,
				passRate: rows.length > 0 ? passedRows.length / rows.length : 0,
				meanSeconds: mean(timed),
				stdevSeconds: stdev(timed),
				meanTokens: mean(tokenSamples),
				estimatedCostUsd: mean(costSamples),
				stacks: new Set(rows.map((row) => row.stack)).size
			};
		})
		.sort((a, b) => {
			if (b.passRate !== a.passRate) return b.passRate - a.passRate;
			const aSec = a.meanSeconds ?? Infinity;
			const bSec = b.meanSeconds ?? Infinity;
			if (aSec !== bSec) return aSec - bSec;
			return a.key.localeCompare(b.key);
		});
}

function buildBoardPool(
	trials: readonly TrialRow[],
	pages: readonly Page[],
	taskNameOf: (taskId: string) => string
): HomeBoardPool {
	const taskIds = [...new Set(trials.map((trial) => trial.task))].sort();
	const tasks: HomeBoardSlice[] = taskIds.map((taskId) => {
		const taskTrials = trials.filter((trial) => trial.task === taskId);
		return {
			id: taskId,
			label: taskNameOf(taskId),
			agents: summarizeAgents(taskTrials),
			harnesses: summarizeHarnesses(taskTrials, pages),
			stacks: summarizeStacks(taskTrials, pages)
		};
	});
	return {
		agents: summarizeAgents(trials),
		harnesses: summarizeHarnesses(trials, pages),
		stacks: summarizeStacks(trials, pages),
		tasks
	};
}

export function homeBoardData(): HomeBoardData {
	const site = loadExport();
	const verifiedTrials = site.trials.filter((trial) => trial.verified);
	const communityTrials = site.trials.filter((trial) => !trial.verified);
	const taskNameOf = (taskId: string) =>
		site.meta.tasks.find((entry) => entry.id === taskId && entry.name)?.name ?? taskId;

	return {
		verified: buildBoardPool(verifiedTrials, site.pages, taskNameOf),
		community: buildBoardPool(communityTrials, site.pages, taskNameOf)
	};
}

export function navMenuData(): NavDropdownData {
	const site = loadExport();
	const verifiedTrials = site.trials.filter((trial) => trial.verified);
	const models = MODEL_CATALOG.map((model) => {
		const results = summarizeModelResults(model, site.trials);
		const price = baselineTier(model);
		return {
			displayName: model.displayName,
			slug: model.slug,
			maker: model.maker,
			inputUsdPerMillion: price.inputUsdPerMillion,
			passRate: results.totalTrials > 0 ? results.totalPassed / results.totalTrials : null
		};
	})
		.sort((a, b) => (b.passRate ?? -1) - (a.passRate ?? -1))
		.slice(0, 5);

	const harnesses = summarizeHarnesses(verifiedTrials, site.pages)
		.slice(0, 5)
		.map((entry) => ({
			name: entry.name,
			passRate: entry.passRate,
			meanTokens: entry.meanTokens,
			estimatedCostUsd: entry.estimatedCostUsd,
			path: entry.primaryPath
		}));

	const stacks = summarizeStacks(verifiedTrials, site.pages)
		.slice(0, 5)
		.map((entry) => ({
			name: entry.name,
			language: entry.language,
			passRate: entry.passRate,
			meanSeconds: entry.meanSeconds,
			meanTokens: entry.meanTokens,
			path: entry.primaryPath
		}));

	return { models, harnesses, stacks };
}

export function homeHighlights(homePage: Page): HomeHighlights {
	const site = loadExport();
	const verifiedTrials = site.trials.filter((trial) => trial.verified);
	const harnesses = summarizeHarnesses(verifiedTrials, site.pages);
	const stacks = summarizeStacks(verifiedTrials, site.pages);

	const agentRows = homePage.sections
		.filter((section) => section.verified_only && section.by === 'harness_model')
		.flatMap((section) => section.rows);

	const bestAgent =
		agentRows.slice().sort((a, b) => {
			if (b.success_rate !== a.success_rate) return b.success_rate - a.success_rate;
			return (a.mean_seconds ?? Infinity) - (b.mean_seconds ?? Infinity);
		})[0] ?? null;

	const efficientHarness =
		harnesses
			.filter((entry) => entry.passed > 0)
			.sort((a, b) => {
				const aTok = a.meanTokens ?? Infinity;
				const bTok = b.meanTokens ?? Infinity;
				if (aTok !== bTok) return aTok - bTok;
				const aCost = a.estimatedCostUsd ?? Infinity;
				const bCost = b.estimatedCostUsd ?? Infinity;
				if (aCost !== bCost) return aCost - bCost;
				return (a.meanSeconds ?? Infinity) - (b.meanSeconds ?? Infinity);
			})[0] ??
		harnesses[0] ??
		null;

	const fastestStack =
		stacks
			.filter((entry) => entry.passed > 0)
			.sort((a, b) => {
				const aSec = a.meanSeconds ?? Infinity;
				const bSec = b.meanSeconds ?? Infinity;
				if (aSec !== bSec) return aSec - bSec;
				return (a.meanTokens ?? Infinity) - (b.meanTokens ?? Infinity);
			})[0] ??
		stacks[0] ??
		null;

	return {
		topAgent: bestAgent
			? {
					label: bestAgent.value,
					passRate: bestAgent.success_rate,
					meanSeconds: bestAgent.mean_seconds,
					trials: bestAgent.trials,
					passed: bestAgent.passed
				}
			: null,
		efficientHarness: efficientHarness
			? {
					name: efficientHarness.name,
					passRate: efficientHarness.passRate,
					meanTokens: efficientHarness.meanTokens,
					estimatedCostUsd: efficientHarness.estimatedCostUsd,
					meanSeconds: efficientHarness.meanSeconds,
					path: efficientHarness.primaryPath
				}
			: null,
		fastestStack: fastestStack
			? {
					name: fastestStack.name,
					language: fastestStack.language,
					passRate: fastestStack.passRate,
					meanSeconds: fastestStack.meanSeconds,
					meanTokens: fastestStack.meanTokens,
					path: fastestStack.primaryPath
				}
			: null
	};
}

export function harnessDirectoryData() {
	const site = loadExport();
	const verifiedTrials = site.trials.filter((trial) => trial.verified);
	const path = '/harnesses/';
	const url = absolute(path);
	const siteUrl = absolute('/');
	const title = 'AI Coding Harnesses: Efficiency, Cost & Speed';
	const description =
		'Compare CLI coding harnesses (Claude Code, Codex, OpenCode) by verified pass rate, mean token usage, API cost, and execution time.';
	const harnesses = summarizeHarnesses(verifiedTrials, site.pages);
	const breadcrumbs: Crumb[] = [{ label: 'Home', path: '/' }, { label: 'Harnesses' }];
	return {
		harnesses,
		canonical: url,
		ogImage: absolute('/og-image.png'),
		breadcrumbs,
		title,
		description,
		jsonLd: {
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: title,
			description,
			url,
			inLanguage: 'en',
			dateModified: site.info.built_at,
			isPartOf: { '@type': 'WebSite', name: 'AICSbench', url: siteUrl },
			breadcrumb: breadcrumbJsonLd(breadcrumbs, url),
			mainEntity: {
				'@type': 'ItemList',
				numberOfItems: harnesses.length,
				itemListElement: harnesses.map((entry, index) => ({
					'@type': 'ListItem',
					position: index + 1,
					name: entry.name,
					url: absolute(entry.primaryPath)
				}))
			}
		}
	};
}

export function stackDirectoryData() {
	const site = loadExport();
	const verifiedTrials = site.trials.filter((trial) => trial.verified);
	const path = '/stacks/';
	const url = absolute(path);
	const siteUrl = absolute('/');
	const title = 'Programming Stacks: AI Coding Speed & Efficiency';
	const description =
		'Compare programming languages and frameworks by how fast and token-efficiently AI coding agents pass verified acceptance suites.';
	const stacks = summarizeStacks(verifiedTrials, site.pages);
	const breadcrumbs: Crumb[] = [{ label: 'Home', path: '/' }, { label: 'Stacks' }];
	return {
		stacks,
		canonical: url,
		ogImage: absolute('/og-image.png'),
		breadcrumbs,
		title,
		description,
		jsonLd: {
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: title,
			description,
			url,
			inLanguage: 'en',
			dateModified: site.info.built_at,
			isPartOf: { '@type': 'WebSite', name: 'AICSbench', url: siteUrl },
			breadcrumb: breadcrumbJsonLd(breadcrumbs, url),
			mainEntity: {
				'@type': 'ItemList',
				numberOfItems: stacks.length,
				itemListElement: stacks.map((entry, index) => ({
					'@type': 'ListItem',
					position: index + 1,
					name: entry.name,
					url: absolute(entry.primaryPath)
				}))
			}
		}
	};
}
