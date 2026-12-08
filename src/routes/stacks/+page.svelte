<script lang="ts">
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Link from '#lib/components/Link.svelte';
	import Metric from '#lib/components/Metric.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { compactTokens, duration, estimatedUsd, percent } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let query = $state('');
	let activeLanguage = $state('All');
	let sortKey = $state<'passRate' | 'meanSeconds' | 'meanTokens' | 'estimatedCostUsd' | 'trials'>(
		'meanSeconds'
	);
	let sortAsc = $state(true);

	const languages = $derived([
		'All',
		...[...new Set(data.stacks.map((entry) => entry.language).filter(Boolean))].sort()
	]);

	function toggleSort(key: typeof sortKey) {
		if (sortKey === key) sortAsc = !sortAsc;
		else {
			sortKey = key;
			sortAsc = key !== 'passRate' && key !== 'trials';
		}
	}

	function handleMobileSort(value: string) {
		const key = value as typeof sortKey;
		sortKey = key;
		sortAsc = key !== 'passRate' && key !== 'trials';
	}

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return data.stacks
			.filter(
				(entry) =>
					(activeLanguage === 'All' || entry.language === activeLanguage) &&
					(!q ||
						entry.name.toLowerCase().includes(q) ||
						entry.language.toLowerCase().includes(q) ||
						entry.framework.toLowerCase().includes(q))
			)
			.slice()
			.sort((a, b) => {
				const av = a[sortKey] ?? (sortAsc ? Infinity : -Infinity);
				const bv = b[sortKey] ?? (sortAsc ? Infinity : -Infinity);
				return sortAsc ? av - bv : bv - av;
			});
	});

	const minTime = $derived(Math.min(...filtered.map((entry) => entry.meanSeconds ?? Infinity)));
	const minTokens = $derived(Math.min(...filtered.map((entry) => entry.meanTokens ?? Infinity)));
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
	<h1 id="stacks-heading">Programming Stacks</h1>
	<p class="lead">
		Compare languages and frameworks by how fast and token-efficiently AI coding agents pass
		verified acceptance suites.
	</p>
</header>

{#if data.stacks.length === 0}
	<p class="unavailable">No verified stack results yet.</p>
{:else}
	<div class="dir-toolbar">
		<div class="filter-pills" role="group" aria-label="Filter by language">
			{#each languages as lang (lang)}
				<button
					type="button"
					class="pill-btn"
					class:active={activeLanguage === lang}
					aria-pressed={activeLanguage === lang}
					onclick={() => (activeLanguage = lang)}
				>
					{lang}
				</button>
			{/each}
		</div>
		<label class="mobile-sort">
			<span>Sort</span>
			<select
				aria-label="Sort stacks"
				value={sortKey}
				onchange={(event) => handleMobileSort(event.currentTarget.value)}
			>
				<option value="meanSeconds">Mean agent time</option>
				<option value="passRate">Pass rate</option>
				<option value="meanTokens">Mean tokens</option>
				<option value="estimatedCostUsd">Est. API cost</option>
			</select>
		</label>
		<input
			type="search"
			class="search-input"
			placeholder="Filter stack or framework…"
			aria-label="Filter stacks"
			bind:value={query}
		/>
	</div>

	<section class="card" aria-labelledby="stacks-heading">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" role="region" aria-labelledby="stacks-heading" tabindex="0">
			<table class="stacked-table">
				<caption class="visually-hidden">
					Verified programming stacks with pass rate, agent time, token usage, and cost
				</caption>
				<thead>
					<tr>
						<th scope="col">Stack</th>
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
							<th scope="row" data-label="Stack">
								<span class="entity-name">{entry.name}</span>
								{#if filtered.length > 1 && entry.meanSeconds !== null && entry.meanSeconds === minTime}
									<span class="badge verified">Fastest</span>
								{/if}
								{#if filtered.length > 1 && entry.meanTokens !== null && entry.meanTokens === minTokens}
									<span class="badge mixed">Lowest tokens</span>
								{/if}
								<br />
								<span class="sub">{entry.language} · {entry.framework}</span>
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
							<td colspan="6" class="unavailable">No stacks match the current filter.</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="sub">
			Summary spans all verified trials per stack across tasks. For controlled same-agent
			comparisons, open a task page above or use <Link path="/compare/">Compare</Link>.
		</p>
	</section>
{/if}

<style>
	.entity-name {
		font-weight: 700;
		margin-right: 0.35rem;
	}
</style>
