<script lang="ts">
	// One leaderboard section from pages.json, in the order the export gives its rows.
	import BarChart from './BarChart.svelte';
	import Link from './Link.svelte';
	import Metric from './Metric.svelte';
	import SectionHeader from './SectionHeader.svelte';
	import { axisLabel, duration, percent, providerLabel, usd } from '#lib/format.ts';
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
		<!-- A scrollable region must be focusable so keyboard users can scroll it (WCAG 2.1.1). -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" role="region" aria-labelledby="{id}-heading" tabindex="0">
			<table>
				<thead>
					<tr>
						<th scope="col" class="num">#</th>
						<th scope="col">{label}</th>
						<th scope="col" class="num">Success rate</th>
						<th scope="col" class="num">Mean agent time ± SD</th>
						<th scope="col" class="num">Mean cost</th>
						<th scope="col" class="num">Trials</th>
						<th scope="col">Confidence</th>
					</tr>
				</thead>
				<tbody>
					{#each section.rows as row, index (index)}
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
									<span class="mini-bar" aria-hidden="true">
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
					{/each}
				</tbody>
			</table>
		</div>
		<details class="charts-toggle" open>
			<summary>Visual comparison</summary>
			<div class="charts">
				<BarChart rows={section.rows} metric="success" {label} />
				<BarChart rows={section.rows} metric="time" {label} />
			</div>
		</details>
	{/if}
</section>

<style>
	.leaderboard {
		margin-bottom: 1.65rem;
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
