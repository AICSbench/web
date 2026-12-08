<script lang="ts">
	// One leaderboard section from pages.json, defaulting to the export's exact order
	// with optional client-side search and column sorting.
	import BarChart from './BarChart.svelte';
	import Link from './Link.svelte';
	import Metric from './Metric.svelte';
	import SectionHeader from './SectionHeader.svelte';
	import {
		axisLabel,
		duration,
		percent,
		providerLabel,
		securityBadgeTier,
		securityGrade,
		securityScore,
		usd
	} from '#lib/format.ts';
	import { profileForRowValue } from '#lib/models/catalog.ts';
	import type { Section } from '#lib/types/export.ts';

	let {
		section,
		headingLevel = 2,
		status,
		providers = {}
	}: {
		section: Section;
		headingLevel?: 2 | 3;
		status?: 'verified' | 'community' | 'mixed' | null;
		providers?: Record<string, string>;
	} = $props();

	const id = $props.id();
	const label = $derived(axisLabel(section.by));

	let query = $state('');
	let sortKey = $state<
		'default' | 'success_rate' | 'mean_seconds' | 'mean_cost_usd' | 'mean_security_score' | 'trials'
	>('default');
	let sortAsc = $state(true);

	const hasSecurity = $derived(
		section.rows.some(
			(row) =>
				(row.security_samples ?? 0) > 0 ||
				(row.mean_security_score !== null && row.mean_security_score !== undefined)
		)
	);

	function toggleSort(key: Exclude<typeof sortKey, 'default'>) {
		if (sortKey === key) sortAsc = !sortAsc;
		else {
			sortKey = key;
			sortAsc = key === 'mean_seconds' || key === 'mean_cost_usd';
		}
	}

	const displayedRows = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const list = section.rows.filter((row) => {
			if (!q) return true;
			const prov = providers[row.value] ?? '';
			const shownProv = prov ? providerLabel(prov) : '';
			const shownValue = section.by === 'provider' ? providerLabel(row.value) : row.value;
			return (
				row.value.toLowerCase().includes(q) ||
				shownValue.toLowerCase().includes(q) ||
				prov.toLowerCase().includes(q) ||
				shownProv.toLowerCase().includes(q)
			);
		});
		if (sortKey === 'default') return list;
		const key = sortKey;
		return list.slice().sort((a, b) => {
			const av = a[key] ?? (sortAsc ? Infinity : -Infinity);
			const bv = b[key] ?? (sortAsc ? Infinity : -Infinity);
			return sortAsc ? av - bv : bv - av;
		});
	});

	function barTier(rate: number): '' | 'mid' | 'low' {
		if (rate >= 0.8) return '';
		if (rate >= 0.5) return 'mid';
		return 'low';
	}
</script>

<section class="card leaderboard" aria-labelledby="{id}-heading">
	<SectionHeader {section} id="{id}-heading" level={headingLevel} {status} />

	{#if section.refused !== null}
		<p class="refused" role="note">
			<strong>Not compared:</strong>
			{section.refused}
		</p>
	{:else if section.rows.length === 0}
		<p class="unavailable">No results in this section.</p>
	{:else}
		{#if section.rows.length > 2 || query || sortKey !== 'default'}
			<div class="board-toolbar">
				{#if section.rows.length > 2 || query}
					<input
						type="search"
						class="search-input"
						placeholder={`Filter ${label.toLowerCase()}…`}
						aria-label={`Filter ${section.heading}`}
						bind:value={query}
					/>
				{/if}
				{#if sortKey !== 'default'}
					<button
						type="button"
						class="reset-sort"
						onclick={() => {
							sortKey = 'default';
						}}
					>
						Reset order
					</button>
				{/if}
			</div>
		{/if}

		<!-- A scrollable region must be focusable so keyboard users can scroll it (WCAG 2.1.1). -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" role="region" aria-labelledby="{id}-heading" tabindex="0">
			<table>
				<thead>
					<tr>
						<th scope="col" class="num">#</th>
						<th scope="col">{label}</th>
						<th scope="col" class="num">
							<button type="button" class="sort-btn" onclick={() => toggleSort('success_rate')}>
								Success rate {sortKey === 'success_rate' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col" class="num">
							<button type="button" class="sort-btn" onclick={() => toggleSort('mean_seconds')}>
								Mean agent time ± SD {sortKey === 'mean_seconds' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col" class="num">
							<button type="button" class="sort-btn" onclick={() => toggleSort('mean_cost_usd')}>
								Mean cost {sortKey === 'mean_cost_usd' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						{#if hasSecurity}
							<th scope="col" class="num">
								<button
									type="button"
									class="sort-btn"
									onclick={() => toggleSort('mean_security_score')}
								>
									Security {sortKey === 'mean_security_score' ? (sortAsc ? '↑' : '↓') : ''}
								</button>
							</th>
						{/if}
						<th scope="col" class="num">
							<button type="button" class="sort-btn" onclick={() => toggleSort('trials')}>
								Trials {sortKey === 'trials' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col">Confidence</th>
					</tr>
				</thead>
				<tbody>
					{#each displayedRows as row, index (row.value)}
						{@const profile = profileForRowValue(section.by, row.value)}
						<tr>
							<td class="num">
								<span
									class="rank-pill"
									class:rank-1={index === 0}
									class:rank-2={index === 1}
									class:rank-3={index === 2}
								>
									{index + 1}
								</span>
							</td>
							<th scope="row" class="value">
								{#if profile}
									<Link path={`/models/${profile.slug}/`}>
										{section.by === 'provider' ? providerLabel(row.value) : row.value}
									</Link>
								{:else}
									{section.by === 'provider' ? providerLabel(row.value) : row.value}
								{/if}
								{#if providers[row.value]}
									<span class="badge provider">{providerLabel(providers[row.value])}</span>
								{/if}
							</th>
							<td class="num">
								<span class="inline-rate">
									<span class="mini-bar {barTier(row.success_rate)}" aria-hidden="true">
										<span style:width={`${Math.round(row.success_rate * 100)}%`}></span>
									</span>
									<strong>{percent(row.success_rate)}</strong>
								</span>
								<span class="sub">({row.passed}/{row.trials})</span>
							</td>
							<td class="num">
								<Metric value={row.mean_seconds} format={duration} />{#if row.mean_seconds !== null}
									&nbsp;± <Metric value={row.stdev_seconds} format={duration} />{/if}
								{#if row.mean_seconds !== null}<span class="sub">({row.timed} timed)</span>{/if}
							</td>
							<td class="num">
								<Metric value={row.mean_cost_usd} format={usd} />
								{#if row.mean_cost_usd !== null}<span class="sub">
										({row.cost_samples} costed)
									</span>{/if}
							</td>
							{#if hasSecurity}
								<td class="num">
									{#if row.mean_security_score !== null && row.mean_security_score !== undefined}
										{@const grade = securityGrade(row.mean_security_score)}
										<span class="badge {securityBadgeTier(grade, row.mean_security_score)}">
											{grade}
										</span>
										<strong>{securityScore(row.mean_security_score)}</strong>
										{#if row.mean_security_raw_score !== null && row.mean_security_raw_score !== undefined && Math.round(row.mean_security_raw_score) !== Math.round(row.mean_security_score)}
											<span class="sub">(raw {Math.round(row.mean_security_raw_score)})</span>
										{/if}
										{#if (row.security_samples ?? 0) > 0}
											<span class="sub">({row.security_samples} scored)</span>
										{/if}
									{:else}
										<span class="unavailable">unavailable</span>
									{/if}
								</td>
							{/if}
							<td class="num">
								{row.trials}{#if row.rate_limited > 0}
									<span class="sub">({row.rate_limited} rate-limited)</span>{/if}
							</td>
							<td>
								{#if row.low_confidence}
									<span class="badge warn" title="Fewer than 3 trials">Low confidence</span>
								{:else}
									<span class="sub">ok</span>
								{/if}
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan={hasSecurity ? 8 : 7} class="unavailable">No rows match "{query}".</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<details class="charts-toggle" open>
			<summary>Visual comparison</summary>
			<div class="charts">
				<BarChart rows={displayedRows} metric="success" {label} />
				<BarChart rows={displayedRows} metric="time" {label} />
				{#if hasSecurity}
					<BarChart rows={displayedRows} metric="security" {label} />
				{/if}
			</div>
		</details>
	{/if}
</section>

<style>
	.leaderboard {
		margin-bottom: 1.5rem;
	}

	.board-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		margin-bottom: 0.5rem;
	}

	.reset-sort {
		font: inherit;
		font-size: 0.78rem;
		color: var(--link);
		background: transparent;
		border: 0;
		padding: 0.2rem 0.4rem;
		cursor: pointer;
	}

	.reset-sort:hover {
		text-decoration: underline;
	}

	th.value {
		font-weight: 600;
		background: none;
		overflow-wrap: anywhere;
		min-width: 10rem;
	}

	.refused {
		background: var(--warn-bg);
		color: var(--warn-text);
		padding: 0.7rem 0.95rem;
		border-radius: var(--radius-md);
		margin: 0.5rem 0 0;
	}

	.charts-toggle {
		margin-top: 1rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--border);
	}

	.charts-toggle > summary {
		cursor: pointer;
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--muted);
		user-select: none;
	}

	.charts-toggle > summary:hover {
		color: var(--text);
	}

	.charts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
		gap: 1.25rem 2.25rem;
		margin-top: 0.9rem;
	}
</style>
