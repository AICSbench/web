<script lang="ts">
	import Breadcrumb from '#lib/components/Breadcrumb.svelte';
	import Link from '#lib/components/Link.svelte';
	import Metric from '#lib/components/Metric.svelte';
	import SeoHead from '#lib/components/SeoHead.svelte';
	import { duration, percent } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type SortKey = 'passRate' | 'meanSeconds' | 'testsTotal' | 'stackCount' | 'trials';
	const DESCENDING_FIRST: readonly SortKey[] = ['passRate', 'testsTotal', 'stackCount', 'trials'];

	let query = $state('');
	let sortKey = $state<SortKey>('passRate');
	let sortAsc = $state(false);

	function setSort(key: SortKey) {
		sortKey = key;
		sortAsc = !DESCENDING_FIRST.includes(key);
	}

	function toggleSort(key: SortKey) {
		if (sortKey === key) sortAsc = !sortAsc;
		else setSort(key);
	}

	function sortValue(entry: (typeof data.tasks)[number]): number | null {
		if (sortKey === 'stackCount') return entry.stacks.length;
		return entry[sortKey];
	}

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return data.tasks
			.filter(
				(entry) =>
					!q ||
					entry.id.toLowerCase().includes(q) ||
					entry.name.toLowerCase().includes(q) ||
					(entry.description ?? '').toLowerCase().includes(q) ||
					entry.stacks.some((stack) => stack.toLowerCase().includes(q))
			)
			.slice()
			.sort((a, b) => {
				// Tasks without verified trials have no pass rate to rank, so they stay last.
				if (sortKey === 'passRate' && a.trials > 0 !== b.trials > 0) return a.trials > 0 ? -1 : 1;
				const av = sortValue(a) ?? (sortAsc ? Infinity : -Infinity);
				const bv = sortValue(b) ?? (sortAsc ? Infinity : -Infinity);
				if (av !== bv) return sortAsc ? av - bv : bv - av;
				return a.name.localeCompare(b.name);
			});
	});

	const arrow = (key: SortKey) => (sortKey === key ? (sortAsc ? '↑' : '↓') : '');
	const ariaSort = (key: SortKey) =>
		sortKey === key ? (sortAsc ? 'ascending' : 'descending') : undefined;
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
	<h1 id="tasks-heading">Benchmark Tasks</h1>
	<p class="lead">
		Fixed acceptance-test tasks used to evaluate AI coding stacks. A lower verified pass rate means
		agents find the task harder.
	</p>
</header>

{#if data.tasks.length === 0}
	<p class="unavailable">No benchmark tasks yet.</p>
{:else}
	<div class="dir-toolbar">
		<label class="mobile-sort">
			<span>Sort</span>
			<select
				aria-label="Sort tasks"
				value={sortKey}
				onchange={(event) => setSort(event.currentTarget.value as SortKey)}
			>
				<option value="passRate">Pass rate</option>
				<option value="meanSeconds">Mean agent time</option>
				<option value="testsTotal">Acceptance tests</option>
				<option value="stackCount">Tested stacks</option>
				<option value="trials">Trials</option>
			</select>
		</label>
		<button
			type="button"
			class="mobile-sort pill-btn"
			aria-label={sortAsc
				? 'Sorted ascending; sort descending'
				: 'Sorted descending; sort ascending'}
			onclick={() => (sortAsc = !sortAsc)}
		>
			{sortAsc ? '↑ Ascending' : '↓ Descending'}
		</button>
		<input
			type="search"
			class="search-input"
			placeholder="Search task or stack…"
			aria-label="Filter tasks"
			bind:value={query}
		/>
		<p class="sub" aria-live="polite">Showing {filtered.length} of {data.tasks.length} tasks</p>
	</div>

	<section class="card" aria-labelledby="tasks-heading">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" role="region" aria-labelledby="tasks-heading" tabindex="0">
			<table class="stacked-table">
				<caption class="visually-hidden">
					Benchmark tasks with latest version, verified pass rate, agent time, acceptance tests, and
					tested stacks
				</caption>
				<thead>
					<tr>
						<th scope="col">Task</th>
						<th scope="col">Version</th>
						<th scope="col" aria-sort={ariaSort('passRate')}>
							<button type="button" class="sort-btn" onclick={() => toggleSort('passRate')}>
								Pass rate {arrow('passRate')}
							</button>
						</th>
						<th scope="col" class="num" aria-sort={ariaSort('meanSeconds')}>
							<button type="button" class="sort-btn" onclick={() => toggleSort('meanSeconds')}>
								Mean agent time {arrow('meanSeconds')}
							</button>
						</th>
						<th scope="col" class="num" aria-sort={ariaSort('testsTotal')}>
							<button type="button" class="sort-btn" onclick={() => toggleSort('testsTotal')}>
								Acceptance tests {arrow('testsTotal')}
							</button>
						</th>
						<th scope="col" aria-sort={ariaSort('stackCount')}>
							<button type="button" class="sort-btn" onclick={() => toggleSort('stackCount')}>
								Tested stacks {arrow('stackCount')}
							</button>
						</th>
						<th scope="col" class="num" aria-sort={ariaSort('trials')}>
							<button type="button" class="sort-btn" onclick={() => toggleSort('trials')}>
								Trials {arrow('trials')}
							</button>
						</th>
					</tr>
				</thead>
				<tbody>
					{#each filtered as entry (entry.id)}
						<tr>
							<th scope="row" data-label="Task">
								{#if entry.path}
									<Link path={entry.path}><span class="entity-name">{entry.name}</span></Link>
								{:else}
									<span class="entity-name">{entry.name}</span>
								{/if}
								{#if entry.name !== entry.id}
									<br /><span class="sub"><code>{entry.id}</code></span>
								{/if}
								{#if entry.description}
									<br /><span class="sub">{entry.description}</span>
								{/if}
							</th>
							<td data-label="Version">
								v{entry.version}
								{#if entry.olderVersions.length > 0}
									<br /><span class="sub nowrap">
										also v{entry.olderVersions.join(', v')}
									</span>
								{/if}
							</td>
							<td data-label="Pass rate">
								{#if entry.trials > 0}
									<span class="inline-rate">
										<strong>{percent(entry.passRate)}</strong>
										<span class="mini-bar" aria-hidden="true">
											<span style:width={`${Math.round(entry.passRate * 100)}%`}></span>
										</span>
										<span class="sub">({entry.passed}/{entry.trials})</span>
									</span>
								{:else}
									<span class="unavailable">no verified trials</span>
								{/if}
							</td>
							<td class="num" data-label="Mean agent time">
								<Metric value={entry.meanSeconds} format={duration} />
							</td>
							<td class="num" data-label="Acceptance tests">
								<Metric value={entry.testsTotal} format={(n) => String(n)} />
							</td>
							<td data-label="Tested stacks">
								{#if entry.stacks.length > 0}
									{entry.stacks.length}
									{entry.stacks.length === 1 ? 'stack' : 'stacks'}
									<br /><span class="sub">{entry.stacks.join(', ')}</span>
								{:else}
									<span class="unavailable">none yet</span>
								{/if}
							</td>
							<td class="num" data-label="Trials">{entry.trials}</td>
						</tr>
					{:else}
						<tr>
							<td colspan="7" class="unavailable">No tasks match the current filter.</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="sub">
			Numbers cover verified trials of each task's latest version. Mean agent time counts passed
			trials only. Open a task for its leaderboard by agent, harness and stack, or use
			<Link path="/compare/">Compare</Link> for controlled comparisons.
		</p>
	</section>
{/if}

<style>
	.entity-name {
		font-weight: 700;
	}
</style>
