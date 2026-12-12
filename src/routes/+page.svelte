<script lang="ts">
	import Link from '#lib/components/Link.svelte';
	import Metric from '#lib/components/Metric.svelte';
	import PageView from '#lib/components/PageView.svelte';
	import {
		compactTokens,
		day,
		duration,
		estimatedUsd,
		percent,
		providerLabel,
		securityBadgeTier,
		securityGrade,
		securityRawDelta,
		securityScore
	} from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Lens = 'agents' | 'harnesses' | 'stacks';
	type Tier = 'verified' | 'community';
	type SortKey =
		'passRate' | 'meanSeconds' | 'meanTokens' | 'estimatedCostUsd' | 'meanSecurityScore' | 'trials';

	let activeTier = $state<Tier>('verified');
	const activePool = $derived(
		activeTier === 'verified' ? data.board.verified : data.board.community
	);

	// Default to whichever lens has the richest multi-row comparison.
	const defaultLens = $derived<Lens>(
		activePool.stacks.length > activePool.agents.length ? 'stacks' : 'agents'
	);

	let activeLens = $state<Lens | null>(null);
	const lens = $derived<Lens>(activeLens ?? defaultLens);
	let activeTask = $state<string | null>(null);

	let query = $state('');
	let sortKey = $state<SortKey>('meanSeconds');
	let sortAsc = $state(true);

	function selectTier(next: Tier) {
		activeTier = next;
		activeTask = null;
		query = '';
	}

	const activeSlice = $derived.by(() => {
		if (activeTask === null) return activePool;
		return activePool.tasks.find((task) => task.id === activeTask) ?? activePool;
	});

	const activeTaskLabel = $derived(
		activeTask === null
			? null
			: (activePool.tasks.find((task) => task.id === activeTask)?.label ?? activeTask)
	);

	function selectLens(next: Lens) {
		activeLens = next;
		query = '';
		if (next === 'harnesses') {
			sortKey = 'meanTokens';
			sortAsc = true;
		} else {
			sortKey = 'meanSeconds';
			sortAsc = true;
		}
	}

	function selectHighlight(next: Lens) {
		activeTier = 'verified';
		activeTask = null;
		selectLens(next);
	}

	function toggleSort(key: SortKey) {
		if (sortKey === key) sortAsc = !sortAsc;
		else {
			sortKey = key;
			sortAsc = key !== 'passRate' && key !== 'trials' && key !== 'meanSecurityScore';
		}
	}

	function barTier(rate: number): '' | 'mid' | 'low' {
		if (rate >= 0.8) return '';
		if (rate >= 0.5) return 'mid';
		return 'low';
	}

	const hasVerified = $derived(
		data.page.sections.some(
			(section) =>
				section.verified_only && (section.rows.length > 0 || (section.matrix?.rows.length ?? 0) > 0)
		)
	);

	const hasHighlights = $derived(
		data.highlights.topAgent !== null ||
			data.highlights.efficientHarness !== null ||
			data.highlights.fastestStack !== null
	);

	interface UnifiedRow {
		id: string;
		name: string;
		sub: string;
		href: string | null;
		passRate: number;
		passed: number;
		trials: number;
		meanSeconds: number | null;
		stdevSeconds: number | null;
		meanTokens: number | null;
		estimatedCostUsd: number | null;
		pricedTrials: number;
		meanSecurityScore: number | null;
		meanSecurityRawScore: number | null;
		securitySamples: number;
		lowConfidence: boolean;
	}

	const rawRows = $derived.by<UnifiedRow[]>(() => {
		if (lens === 'harnesses') {
			return activeSlice.harnesses.map((h) => ({
				id: h.name,
				name: h.name,
				sub: `${h.models.length} ${h.models.length === 1 ? 'model' : 'models'} · ${h.tasks.length} ${h.tasks.length === 1 ? 'task' : 'tasks'}`,
				href: h.primaryPath,
				passRate: h.passRate,
				passed: h.passed,
				trials: h.trials,
				meanSeconds: h.meanSeconds,
				stdevSeconds: h.stdevSeconds,
				meanTokens: h.meanTokens,
				estimatedCostUsd: h.estimatedCostUsd,
				pricedTrials: h.pricedTrials,
				meanSecurityScore: h.meanSecurityScore,
				meanSecurityRawScore: h.meanSecurityRawScore,
				securitySamples: h.securitySamples,
				lowConfidence: h.trials < 3
			}));
		}
		if (lens === 'stacks') {
			return activeSlice.stacks.map((s) => ({
				id: s.name,
				name: s.name,
				sub: `${s.language} · ${s.framework}`,
				href: s.primaryPath,
				passRate: s.passRate,
				passed: s.passed,
				trials: s.trials,
				meanSeconds: s.meanSeconds,
				stdevSeconds: s.stdevSeconds,
				meanTokens: s.meanTokens,
				estimatedCostUsd: s.estimatedCostUsd,
				pricedTrials: s.pricedTrials,
				meanSecurityScore: s.meanSecurityScore,
				meanSecurityRawScore: s.meanSecurityRawScore,
				securitySamples: s.securitySamples,
				lowConfidence: s.trials < 3
			}));
		}
		return activeSlice.agents.map((a) => ({
			id: a.key,
			name: a.key,
			sub: [
				a.provider ? providerLabel(a.provider) : null,
				`${a.stacks} ${a.stacks === 1 ? 'stack' : 'stacks'}`
			]
				.filter(Boolean)
				.join(' · '),
			href: a.profileSlug ? `/models/${a.profileSlug}/` : null,
			passRate: a.passRate,
			passed: a.passed,
			trials: a.trials,
			meanSeconds: a.meanSeconds,
			stdevSeconds: a.stdevSeconds,
			meanTokens: a.meanTokens,
			estimatedCostUsd: a.estimatedCostUsd,
			pricedTrials: a.pricedTrials,
			meanSecurityScore: a.meanSecurityScore,
			meanSecurityRawScore: a.meanSecurityRawScore,
			securitySamples: a.securitySamples,
			lowConfidence: a.trials < 3
		}));
	});

	const hasSecurity = $derived(rawRows.some((row) => row.securitySamples > 0));

	const displayedRows = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return rawRows
			.filter(
				(row) => !q || row.name.toLowerCase().includes(q) || row.sub.toLowerCase().includes(q)
			)
			.slice()
			.sort((a, b) => {
				const av = a[sortKey] ?? (sortAsc ? Infinity : -Infinity);
				const bv = b[sortKey] ?? (sortAsc ? Infinity : -Infinity);
				return sortAsc ? av - bv : bv - av;
			});
	});

	const minTime = $derived(Math.min(...displayedRows.map((row) => row.meanSeconds ?? Infinity)));
	const minTokens = $derived(Math.min(...displayedRows.map((row) => row.meanTokens ?? Infinity)));

	const lensMeta = $derived.by(() => {
		const suffix = activeTaskLabel ? ` · ${activeTaskLabel}` : '';
		const tierLabel = activeTier === 'verified' ? 'Verified' : 'Community (unverified)';
		if (lens === 'harnesses') {
			return {
				title: `Top Harnesses${suffix}`,
				colLabel: 'CLI Harness',
				context: activeTaskLabel
					? `${tierLabel} CLI harnesses on ${activeTaskLabel}, compared by pass rate, agent time, mean tokens, and cost.`
					: `${tierLabel} CLI coding harnesses compared by pass rate, agent time, mean tokens, and cost.`,
				otherLabel: 'Other harnesses — View all harnesses →',
				otherPath: '/harnesses/'
			};
		}
		if (lens === 'stacks') {
			return {
				title: `Top Programming Stacks${suffix}`,
				colLabel: 'Programming Stack',
				context: activeTaskLabel
					? `${tierLabel} languages & frameworks on ${activeTaskLabel}, ranked by speed and token efficiency.`
					: `${tierLabel} languages & frameworks ranked by how fast and token-efficiently AI agents pass acceptance suites.`,
				otherLabel: 'Other stacks — View all stacks →',
				otherPath: '/stacks/'
			};
		}
		return {
			title: `Top Models & Agents${suffix}`,
			colLabel: 'Agent (Harness + Model)',
			context: activeTaskLabel
				? `${tierLabel} harness + model combinations on ${activeTaskLabel}.`
				: `${tierLabel} harness + model combinations across published benchmark trials.`,
			otherLabel: 'Other models — View all models →',
			otherPath: '/models/'
		};
	});
</script>

<PageView {data} collapseVerified={hasVerified} collapseLabel="Leaderboard per task">
	{#snippet headerMeta()}
		{#if data.siteStats && (data.siteStats.totalTrials > 0 || data.siteStats.models > 0)}
			<div class="inline-stats" role="group" aria-label="Benchmark overview">
				<span>
					<strong>{data.siteStats.verifiedTrials.toLocaleString('en-US')}</strong> verified
				</span>
				<span>·</span>
				<span><strong>{data.siteStats.tasks.toLocaleString('en-US')}</strong> tasks</span>
				<span>·</span>
				<span><strong>{data.siteStats.runs.toLocaleString('en-US')}</strong> runs</span>
				<span>·</span>
				<span><strong>{data.siteStats.models.toLocaleString('en-US')}</strong> models</span>
			</div>
		{/if}
	{/snippet}

	{#if hasHighlights}
		<section class="highlights" aria-label="Benchmark highlights">
			{#if data.highlights.topAgent}
				{@const top = data.highlights.topAgent}
				<button
					type="button"
					class="highlight-card"
					class:selected={activeTier === 'verified' && lens === 'agents'}
					onclick={() => selectHighlight('agents')}
				>
					<div class="hl-head">
						<span class="hl-label">Top Model / Agent</span>
						<span class="badge verified">{percent(top.passRate)} pass</span>
					</div>
					<div class="hl-title">{top.label}</div>
					<div class="hl-meta">
						{#if top.meanSeconds !== null}{duration(top.meanSeconds)} avg ·
						{/if}{top.passed}/{top.trials}
						trials
					</div>
				</button>
			{/if}

			{#if data.highlights.efficientHarness}
				{@const h = data.highlights.efficientHarness}
				<button
					type="button"
					class="highlight-card"
					class:selected={activeTier === 'verified' && lens === 'harnesses'}
					onclick={() => selectHighlight('harnesses')}
				>
					<div class="hl-head">
						<span class="hl-label">Most Efficient Harness</span>
						<span class="badge mixed">{percent(h.passRate)} pass</span>
					</div>
					<div class="hl-title">{h.name}</div>
					<div class="hl-meta">
						{#if h.meanTokens !== null}{compactTokens(h.meanTokens)} tok{/if}{#if h.meanTokens !== null && h.estimatedCostUsd !== null}
							·
						{/if}{#if h.estimatedCostUsd !== null}{estimatedUsd(h.estimatedCostUsd)} ({h.pricedTrials}/{h.trials}
							priced){/if}{#if h.meanTokens === null && h.estimatedCostUsd === null && h.meanSeconds !== null}{duration(
								h.meanSeconds
							)} avg{/if}
					</div>
				</button>
			{/if}

			{#if data.highlights.fastestStack}
				{@const s = data.highlights.fastestStack}
				<button
					type="button"
					class="highlight-card"
					class:selected={activeTier === 'verified' && lens === 'stacks'}
					onclick={() => selectHighlight('stacks')}
				>
					<div class="hl-head">
						<span class="hl-label">Fastest Stack</span>
						<span class="badge verified">{percent(s.passRate)} pass</span>
					</div>
					<div class="hl-title">{s.name}</div>
					<div class="hl-meta">
						{s.language}{#if s.meanSeconds !== null}
							· {duration(s.meanSeconds)} avg{/if}{#if s.meanTokens !== null}
							· {compactTokens(s.meanTokens)} tok{/if}
					</div>
				</button>
			{/if}
		</section>
	{/if}

	<div class="summary-bar">
		<div class="lens-bar" role="group" aria-label="Comparison view">
			<button
				type="button"
				class="lens-btn"
				class:active={lens === 'agents'}
				aria-pressed={lens === 'agents'}
				onclick={() => selectLens('agents')}
			>
				Top Models / Agents ({activeSlice.agents.length})
			</button>
			<button
				type="button"
				class="lens-btn"
				class:active={lens === 'harnesses'}
				aria-pressed={lens === 'harnesses'}
				onclick={() => selectLens('harnesses')}
			>
				Top Harnesses ({activeSlice.harnesses.length})
			</button>
			<button
				type="button"
				class="lens-btn"
				class:active={lens === 'stacks'}
				aria-pressed={lens === 'stacks'}
				onclick={() => selectLens('stacks')}
			>
				Top Stacks ({activeSlice.stacks.length})
			</button>
		</div>

		<div class="lens-bar" role="group" aria-label="Result pool">
			<button
				type="button"
				class="lens-btn"
				class:active={activeTier === 'verified'}
				aria-pressed={activeTier === 'verified'}
				onclick={() => selectTier('verified')}
			>
				Verified
			</button>
			<button
				type="button"
				class="lens-btn"
				class:active={activeTier === 'community'}
				aria-pressed={activeTier === 'community'}
				onclick={() => selectTier('community')}
			>
				Community
			</button>
		</div>
	</div>

	{#if activePool.tasks.length > 0}
		<div class="task-pills" role="group" aria-label="Filter by task">
			<button
				type="button"
				class="pill-btn"
				class:active={activeTask === null}
				aria-pressed={activeTask === null}
				onclick={() => (activeTask = null)}
			>
				All tasks
			</button>
			{#each activePool.tasks as task (task.id)}
				<button
					type="button"
					class="pill-btn"
					class:active={activeTask === task.id}
					aria-pressed={activeTask === task.id}
					onclick={() => (activeTask = task.id)}
				>
					{task.label}
				</button>
			{/each}
		</div>
	{/if}

	{#if (activeTier === 'verified' && hasVerified && rawRows.length > 0) || (activeTier === 'community' && rawRows.length > 0)}
		<section class="card main-board" aria-labelledby="main-board-heading">
			<div class="board-head">
				<div>
					<div class="board-title-row">
						<h2 id="main-board-heading">{lensMeta.title}</h2>
						{#if activeTier === 'verified'}
							<span class="badge verified">Verified</span>
						{:else}
							<span class="badge community">Community</span>
						{/if}
					</div>
					<p class="sub board-ctx">{lensMeta.context}</p>
				</div>
				<input
					type="search"
					class="search-input"
					placeholder={`Filter ${lens}…`}
					aria-label={`Filter ${lensMeta.title}`}
					bind:value={query}
				/>
			</div>

			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="table-scroll" role="region" aria-labelledby="main-board-heading" tabindex="0">
				<table>
					<thead>
						<tr>
							<th scope="col" class="num">#</th>
							<th scope="col">{lensMeta.colLabel}</th>
							<th scope="col">
								<button type="button" class="sort-btn" onclick={() => toggleSort('passRate')}>
									Pass rate {sortKey === 'passRate' ? (sortAsc ? '↑' : '↓') : ''}
								</button>
							</th>
							<th scope="col" class="num">
								<button type="button" class="sort-btn" onclick={() => toggleSort('meanSeconds')}>
									Agent time {sortKey === 'meanSeconds' ? (sortAsc ? '↑' : '↓') : ''}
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
							{#if hasSecurity}
								<th scope="col" class="num">
									<button
										type="button"
										class="sort-btn"
										onclick={() => toggleSort('meanSecurityScore')}
									>
										Security {sortKey === 'meanSecurityScore' ? (sortAsc ? '↑' : '↓') : ''}
									</button>
								</th>
							{/if}
							<th scope="col" class="num">
								<button type="button" class="sort-btn" onclick={() => toggleSort('trials')}>
									Trials {sortKey === 'trials' ? (sortAsc ? '↑' : '↓') : ''}
								</button>
							</th>
						</tr>
					</thead>
					<tbody>
						{#each displayedRows as row, index (row.id)}
							{@const isFastest =
								displayedRows.length > 1 && row.meanSeconds !== null && row.meanSeconds === minTime}
							{@const isLowestTok =
								displayedRows.length > 1 && row.meanTokens !== null && row.meanTokens === minTokens}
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
								<th scope="row" class="entity-cell">
									<div class="entity-top">
										{#if row.href}
											<Link path={row.href}>{row.name}</Link>
										{:else}
											<span>{row.name}</span>
										{/if}
										{#if isFastest}
											<span class="badge verified">Fastest</span>
										{/if}
										{#if isLowestTok}
											<span class="badge mixed">Lowest tokens</span>
										{/if}
									</div>
									<div class="sub">
										{row.sub}{#if row.lowConfidence}
											· <span class="badge warn" title="Fewer than 3 trials">
												Low confidence
											</span>{/if}
									</div>
								</th>
								<td>
									<span class="inline-rate">
										<strong>{percent(row.passRate)}</strong>
										<span class="mini-bar {barTier(row.passRate)}" aria-hidden="true">
											<span style:width={`${Math.round(row.passRate * 100)}%`}></span>
										</span>
										<span class="sub">({row.passed}/{row.trials})</span>
									</span>
								</td>
								<td class="num" class:best-metric={isFastest}>
									<Metric value={row.meanSeconds} format={duration} />
									{#if row.stdevSeconds !== null}
										<span class="sd-sub">± {duration(row.stdevSeconds)}</span>
									{/if}
								</td>
								<td class="num" class:best-metric={isLowestTok}>
									<Metric value={row.meanTokens} format={compactTokens} />
								</td>
								<td class="num">
									<Metric value={row.estimatedCostUsd} format={estimatedUsd} />
									<span class="sd-sub">{row.pricedTrials}/{row.trials} priced</span>
								</td>
								{#if hasSecurity}
									<td class="num">
										{#if row.meanSecurityScore !== null}
											{@const grade = securityGrade(row.meanSecurityScore)}
											{@const rawDelta = securityRawDelta(
												row.meanSecurityScore,
												row.meanSecurityRawScore
											)}
											<span class="badge {securityBadgeTier(grade, row.meanSecurityScore)}">
												{grade}
											</span>
											<strong>{securityScore(row.meanSecurityScore)}</strong>
											<span class="sd-sub">
												{#if rawDelta !== null}raw {rawDelta} ·
												{/if}{row.securitySamples}/{row.trials}
												scored
											</span>
										{:else}
											<span class="unavailable">unavailable</span>
										{/if}
									</td>
								{/if}
								<td class="num">{row.trials}</td>
							</tr>
						{:else}
							<tr>
								<td colspan={hasSecurity ? 8 : 7} class="unavailable">No rows match "{query}".</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<div class="board-footer">
				<span class="sub">
					Click any metric column to sort · Read the <Link path="/methodology/">methodology</Link>
				</span>
				<span class="footer-cta">
					<Link path={lensMeta.otherPath}>{lensMeta.otherLabel}</Link>
				</span>
			</div>
		</section>
	{:else if activeTier === 'community'}
		<p class="unavailable">No community runs yet.</p>
	{:else}
		<p class="unavailable">No verified runs yet.</p>
	{/if}

	{#snippet afterSections()}
		{#if data.latestRuns.length > 0}
			<section class="card latest-section" aria-labelledby="latest-runs">
				<h2 id="latest-runs">Latest runs</h2>
				<ul class="runs-list">
					{#each data.latestRuns.slice(0, 6) as run (run.path)}
						<li class="run-row">
							<div class="run-main">
								<Link path={run.path}>{run.title}</Link>
								<span class="sub">{run.task} v{run.task_version} · {day(run.submitted_at)}</span>
							</div>
							{#if run.verified}<span class="badge verified">Verified</span>{:else}<span
									class="badge community"
								>
									Community
								</span>{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/snippet}
</PageView>

<style>
	.highlights {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
		gap: 0.85rem;
		margin: 0 0 1.25rem;
	}

	.highlight-card {
		font: inherit;
		text-align: left;
		color: inherit;
		background: var(--surface-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: 0.95rem 1.1rem;
		min-width: 0;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.highlight-card:hover {
		border-color: var(--accent);
	}

	.highlight-card.selected {
		border-color: var(--accent);
		box-shadow: 0 0 0 1px var(--accent);
	}

	.hl-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		margin-bottom: 0.35rem;
	}

	.hl-label {
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.045em;
		color: var(--muted);
	}

	.hl-title {
		font-size: 1.05rem;
		font-weight: 750;
		letter-spacing: -0.015em;
		overflow-wrap: anywhere;
	}

	.hl-meta {
		margin-top: 0.3rem;
		font-size: 0.79rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}

	.summary-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.25rem;
		margin-bottom: 0.65rem;
	}

	.task-pills {
		display: flex;
		flex-wrap: nowrap;
		overflow-x: auto;
		gap: 0.45rem;
		padding-bottom: 0.25rem;
		margin-bottom: 0.85rem;
	}

	.task-pills .pill-btn {
		white-space: nowrap;
		flex-shrink: 0;
	}

	.lens-bar {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.2rem;
		padding: 0.25rem;
		border-radius: var(--radius-md);
		background: var(--surface);
		border: 1px solid var(--border);
	}

	.lens-btn {
		font: inherit;
		font-size: 0.82rem;
		font-weight: 600;
		padding: 0.38rem 0.85rem;
		border-radius: var(--radius-sm);
		border: 0;
		background: transparent;
		color: var(--muted);
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			color 0.15s ease;
	}

	.lens-btn:hover {
		color: var(--text);
	}

	.lens-btn.active {
		background: var(--surface-card);
		color: var(--text);
		box-shadow: var(--shadow-sm);
	}

	.board-title-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.sd-sub {
		display: block;
		color: var(--muted);
		font-size: 0.78em;
		font-weight: 400;
	}

	.inline-stats {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.82rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}

	.inline-stats strong {
		color: var(--text);
	}

	.main-board {
		margin-top: 0;
	}

	.board-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem 1rem;
		margin-bottom: 0.5rem;
	}

	.board-head h2 {
		margin: 0;
		font-size: 1.08rem;
	}

	.board-ctx {
		margin: 0.2rem 0 0;
	}

	.entity-cell {
		background: none;
		min-width: 11rem;
	}

	.entity-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		font-weight: 650;
	}

	.best-metric {
		font-weight: 700;
		color: var(--verified-text);
	}

	.board-footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		margin-top: 0.75rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
		font-size: 0.84rem;
	}

	.footer-cta :global(a) {
		font-weight: 650;
		text-decoration: none;
	}

	.footer-cta :global(a:hover) {
		text-decoration: underline;
	}

	.latest-section h2 {
		margin-top: 0;
		margin-bottom: 0.75rem;
	}

	.runs-list {
		list-style: none;
		padding: 0;
		margin: 0;
	}

	.run-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.35rem 1rem;
		padding: 0.65rem 0;
		border-bottom: 1px solid var(--border);
	}

	.run-row:first-child {
		padding-top: 0.2rem;
	}

	.run-row:last-child {
		border-bottom: 0;
		padding-bottom: 0;
	}

	.run-main {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
		min-width: 0;
	}

	.run-main :global(a) {
		font-weight: 600;
		text-decoration: none;
	}

	.run-main :global(a:hover) {
		text-decoration: underline;
	}
</style>
