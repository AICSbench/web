<script lang="ts">
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Link from '#lib/components/Link.svelte';
	import Metric from '#lib/components/Metric.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { compactTokens, duration, estimatedUsd, meanCount, percent } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let query = $state('');
	type SortKey =
		| 'passRate'
		| 'meanSeconds'
		| 'meanTokens'
		| 'cacheHitRate'
		| 'meanRepairs'
		| 'estimatedCostUsd'
		| 'trials';
	// Higher is better for these keys, so they sort descending first.
	const DESCENDING_FIRST: readonly SortKey[] = ['passRate', 'cacheHitRate', 'trials'];

	let sortKey = $state<SortKey>('passRate');
	let sortAsc = $state(false);

	function toggleSort(key: SortKey) {
		if (sortKey === key) sortAsc = !sortAsc;
		else {
			sortKey = key;
			sortAsc = !DESCENDING_FIRST.includes(key);
		}
	}

	function handleMobileSort(value: string) {
		const key = value as SortKey;
		sortKey = key;
		sortAsc = !DESCENDING_FIRST.includes(key);
	}

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return data.harnesses
			.filter(
				(entry) =>
					!q ||
					entry.name.toLowerCase().includes(q) ||
					entry.models.some((model) => model.toLowerCase().includes(q))
			)
			.slice()
			.sort((a, b) => {
				const av = a[sortKey] ?? (sortAsc ? Infinity : -Infinity);
				const bv = b[sortKey] ?? (sortAsc ? Infinity : -Infinity);
				return sortAsc ? av - bv : bv - av;
			});
	});

	const minTokens = $derived(Math.min(...filtered.map((entry) => entry.meanTokens ?? Infinity)));
	const minTime = $derived(Math.min(...filtered.map((entry) => entry.meanSeconds ?? Infinity)));
</script>

<SeoHead
	title={`${data.title} · AICSbench`}
	description={data.description}
	canonical={data.canonical}
	ogImage={data.ogImage}
	jsonLd={data.jsonLd}
/>

<Breadcrumb items={data.breadcrumbs} />

<header class="page-header">
	<h1 id="harnesses-heading">Harnesses</h1>
	<p class="lead">
		CLI coding agents compared across verified AICSbench trials. Sort by mean tokens, cache hit
		rate, repairs, cost, or agent time to see which harness runs most efficiently.
	</p>
</header>

{#if data.harnesses.length === 0}
	<p class="unavailable">No verified harness results yet.</p>
{:else}
	<div class="dir-toolbar">
		<span class="sub">
			Showing {filtered.length} of {data.harnesses.length} verified
			{data.harnesses.length === 1 ? 'harness' : 'harnesses'}
		</span>
		<label class="mobile-sort">
			<span>Sort</span>
			<select
				aria-label="Sort harnesses"
				value={sortKey}
				onchange={(event) => handleMobileSort(event.currentTarget.value)}
			>
				<option value="passRate">Pass rate</option>
				<option value="meanSeconds">Mean agent time</option>
				<option value="meanTokens">Mean tokens</option>
				<option value="cacheHitRate">Cache hit</option>
				<option value="meanRepairs">Avg repairs</option>
				<option value="estimatedCostUsd">Est. API cost</option>
			</select>
		</label>
		<input
			type="search"
			class="search-input"
			placeholder="Filter harness or model…"
			aria-label="Filter harnesses"
			bind:value={query}
		/>
	</div>

	<section class="card" aria-labelledby="harnesses-heading">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" role="region" aria-labelledby="harnesses-heading" tabindex="0">
			<table class="stacked-table">
				<caption class="visually-hidden">
					Verified coding harnesses with pass rate, agent time, token usage, cache hit rate, repair
					iterations, and cost
				</caption>
				<thead>
					<tr>
						<th scope="col">Harness</th>
						<th scope="col">
							<button type="button" class="sort-btn" onclick={() => toggleSort('passRate')}>
								Pass rate {sortKey === 'passRate' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col" class="num">
							<button type="button" class="sort-btn" onclick={() => toggleSort('meanSeconds')}>
								Mean agent time {sortKey === 'meanSeconds' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col" class="num">
							<button type="button" class="sort-btn" onclick={() => toggleSort('meanTokens')}>
								Mean tokens {sortKey === 'meanTokens' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col" class="num">
							<button
								type="button"
								class="sort-btn"
								title="Cached input tokens divided by input tokens, summed over the trials that reported both."
								onclick={() => toggleSort('cacheHitRate')}
							>
								Cache hit {sortKey === 'cacheHitRate' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col" class="num">
							<button
								type="button"
								class="sort-btn"
								title="Mean repair iterations after failed acceptance tests, over the trials that recorded a count."
								onclick={() => toggleSort('meanRepairs')}
							>
								Avg repairs {sortKey === 'meanRepairs' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col" class="num">
							<button
								type="button"
								class="sort-btn"
								title="Mean of priced trials at catalog API rates; not a bill. Missing usage or rates are excluded."
								onclick={() => toggleSort('estimatedCostUsd')}
							>
								Est. API cost {sortKey === 'estimatedCostUsd' ? (sortAsc ? '↑' : '↓') : ''}
							</button>
						</th>
						<th scope="col">Task pages</th>
					</tr>
				</thead>
				<tbody>
					{#each filtered as entry (entry.name)}
						<tr>
							<th scope="row" data-label="Harness">
								<span class="entity-name">{entry.name}</span>
								{#if filtered.length > 1 && entry.meanTokens !== null && entry.meanTokens === minTokens}
									<span class="badge verified">Lowest tokens</span>
								{/if}
								{#if filtered.length > 1 && entry.meanSeconds !== null && entry.meanSeconds === minTime}
									<span class="badge mixed">Fastest</span>
								{/if}
								<br />
								<span class="sub">
									{entry.models.length}
									{entry.models.length === 1 ? 'model' : 'models'} tested
								</span>
							</th>
							<td data-label="Pass rate">
								<span class="inline-rate">
									<strong>{percent(entry.passRate)}</strong>
									<span class="mini-bar" aria-hidden="true">
										<span style:width={`${Math.round(entry.passRate * 100)}%`}></span>
									</span>
									<span class="sub">({entry.passed}/{entry.trials})</span>
								</span>
							</td>
							<td class="num" data-label="Mean agent time">
								<Metric value={entry.meanSeconds} format={duration} />
							</td>
							<td class="num" data-label="Mean tokens">
								<Metric value={entry.meanTokens} format={compactTokens} />
							</td>
							<td class="num" data-label="Cache hit">
								<Metric value={entry.cacheHitRate} format={percent} />
								<span class="sub nowrap">({entry.cacheSamples}/{entry.trials} recorded)</span>
							</td>
							<td class="num" data-label="Avg repairs">
								<Metric value={entry.meanRepairs} format={meanCount} />
								<span class="sub nowrap">({entry.repairSamples}/{entry.trials} recorded)</span>
							</td>
							<td class="num" data-label="Est. API cost">
								<Metric value={entry.estimatedCostUsd} format={estimatedUsd} />
								<span class="sub nowrap">({entry.pricedTrials}/{entry.trials} priced)</span>
							</td>
							<td data-label="Task pages">
								<ul class="inline">
									{#each entry.tasks as item (item.path)}
										<li><Link path={item.path}>{item.task}</Link></li>
									{/each}
								</ul>
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="8" class="unavailable">No harnesses match "{query}".</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="sub">
			Summary spans all verified trials per harness across tasks. For controlled same-model,
			same-stack comparisons, open a task page above or use <Link path="/compare/">Compare</Link>.
		</p>
	</section>
{/if}

<style>
	.entity-name {
		font-weight: 700;
		margin-right: 0.35rem;
	}
</style>
