<script lang="ts">
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Link from '#lib/components/Link.svelte';
	import Price from '#lib/components/Price.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { percent, tokens } from '#lib/format.ts';
	import { baselineTier } from '#lib/models/catalog.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let query = $state('');
	let activeMaker = $state('All');
	let sortKey = $state<'default' | 'context' | 'input' | 'output' | 'passRate'>('default');
	let sortAsc = $state(true);

	const makers = $derived(['All', ...new Set(data.models.map((entry) => entry.model.maker))]);

	function toggleSort(key: Exclude<typeof sortKey, 'default'>) {
		const initialAsc = key === 'input' || key === 'output';
		if (sortKey !== key) {
			sortKey = key;
			sortAsc = initialAsc;
		} else if (sortAsc === initialAsc) {
			sortAsc = !initialAsc;
		} else {
			sortKey = 'default';
		}
	}

	function handleMobileSort(value: string) {
		if (value === 'default') {
			sortKey = 'default';
			return;
		}
		const key = value as Exclude<typeof sortKey, 'default'>;
		sortKey = key;
		sortAsc = key === 'input' || key === 'output';
	}

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		const list = data.models.filter(
			(entry) =>
				(activeMaker === 'All' || entry.model.maker === activeMaker) &&
				(!q ||
					entry.model.displayName.toLowerCase().includes(q) ||
					entry.model.canonicalId.toLowerCase().includes(q) ||
					entry.model.maker.toLowerCase().includes(q))
		);
		if (sortKey === 'default') return list;
		const key = sortKey;
		return list.slice().sort((a, b) => {
			const val = (entry: (typeof list)[number]) => {
				const tier = baselineTier(entry.model);
				switch (key) {
					case 'context':
						return entry.model.specifications.contextWindowTokens;
					case 'input':
						return tier.inputUsdPerMillion;
					case 'output':
						return tier.outputUsdPerMillion;
					case 'passRate':
						return entry.results.totalTrials > 0
							? entry.results.totalPassed / entry.results.totalTrials
							: null;
				}
			};
			const av = val(a) ?? (sortAsc ? Infinity : -Infinity);
			const bv = val(b) ?? (sortAsc ? Infinity : -Infinity);
			return sortAsc ? av - bv : bv - av;
		});
	});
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
	<h1 id="models-heading">Models</h1>
	<p class="lead">
		Official specifications and maker list prices for supported models. AICSbench results are
		verified trials from the same export as the rest of the site, kept separate from what the maker
		publishes.
	</p>
</header>

<div class="dir-toolbar">
	<div class="filter-pills" role="group" aria-label="Filter by maker">
		{#each makers as maker (maker)}
			<button
				type="button"
				class="pill-btn"
				class:active={activeMaker === maker}
				aria-pressed={activeMaker === maker}
				onclick={() => (activeMaker = maker)}
			>
				{maker}
			</button>
		{/each}
	</div>
	<label class="mobile-sort">
		<span>Sort</span>
		<select
			aria-label="Sort models"
			value={sortKey}
			onchange={(event) => handleMobileSort(event.currentTarget.value)}
		>
			<option value="default">Default</option>
			<option value="passRate">Pass rate</option>
			<option value="input">Input price</option>
			<option value="output">Output price</option>
			<option value="context">Context window</option>
		</select>
	</label>
	<input
		type="search"
		class="search-input"
		placeholder="Search model or ID…"
		aria-label="Search models"
		bind:value={query}
	/>
</div>

<section class="card" aria-labelledby="models-heading">
	<!-- A scrollable region must be focusable so keyboard users can scroll it (WCAG 2.1.1). -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div class="table-scroll" role="region" aria-labelledby="models-heading" tabindex="0">
		<table class="stacked-table">
			<caption class="visually-hidden">
				Supported models with official list prices and verified results
			</caption>
			<thead>
				<tr>
					<th scope="col">Model</th>
					<th scope="col">Maker</th>
					<th scope="col" class="num">
						<button type="button" class="sort-btn" onclick={() => toggleSort('context')}>
							Context {sortKey === 'context' ? (sortAsc ? '↑' : '↓') : ''}
						</button>
					</th>
					<th scope="col" class="num">
						<button type="button" class="sort-btn" onclick={() => toggleSort('input')}>
							Input / 1M {sortKey === 'input' ? (sortAsc ? '↑' : '↓') : ''}
						</button>
					</th>
					<th scope="col" class="num">Cached input / 1M</th>
					<th scope="col" class="num">
						<button type="button" class="sort-btn" onclick={() => toggleSort('output')}>
							Output / 1M {sortKey === 'output' ? (sortAsc ? '↑' : '↓') : ''}
						</button>
					</th>
					<th scope="col">
						<button type="button" class="sort-btn" onclick={() => toggleSort('passRate')}>
							Verified results {sortKey === 'passRate' ? (sortAsc ? '↑' : '↓') : ''}
						</button>
					</th>
				</tr>
			</thead>
			<tbody>
				{#each filtered as entry (entry.model.slug)}
					{@const price = baselineTier(entry.model)}
					<tr>
						<th scope="row" data-label="Model">
							<Link path={`/models/${entry.model.slug}/`}>{entry.model.displayName}</Link>
							<br />
							<span class="sub"><code>{entry.model.canonicalId}</code> · {price.label}</span>
						</th>
						<td data-label="Maker">{entry.model.maker}</td>
						<td class="num" data-label="Context">
							{#if entry.model.specifications.contextWindowTokens === null}
								<span class="unavailable">Not available</span>
							{:else}
								{tokens(entry.model.specifications.contextWindowTokens)} tokens
							{/if}
						</td>
						<td class="num" data-label="Input / 1M"><Price value={price.inputUsdPerMillion} /></td>
						<td class="num" data-label="Cached input / 1M">
							<Price value={price.cachedInputUsdPerMillion} />
						</td>
						<td class="num" data-label="Output / 1M">
							<Price value={price.outputUsdPerMillion} />
						</td>
						<td data-label="Verified results">
							{#if entry.results.totalTrials > 0}
								{@const rate = entry.results.totalPassed / entry.results.totalTrials}
								<span class="inline-rate">
									<span class="mini-bar" aria-hidden="true">
										<span style:width={`${Math.round(rate * 100)}%`}></span>
									</span>
									<strong>{percent(rate)}</strong>
								</span>
								<br />
								<span class="sub">
									{entry.results.totalPassed} / {entry.results.totalTrials} passed ({entry.results
										.groups.length} groups)
								</span>
							{:else}
								<span class="unavailable">No verified results yet</span>
							{/if}
						</td>
					</tr>
				{:else}
					<tr>
						<td colspan="7" class="unavailable">No models match the current filter.</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="sub">
		Prices are each model's headline official tier per 1M tokens, checked on the profile. Profiles
		show every published tier, the source links and the date checked. These are maker list prices,
		not gateway or subscription prices; the CLI's separate <code>estimated_api_cost_usd</code> uses
		a dated OpenRouter base-rate snapshot. See <Link path="/methodology/#prices-and-estimates">
			Methodology
		</Link>.
	</p>
</section>
