<script lang="ts">
	import Link from '#lib/components/Link.svelte';
	import PageView from '#lib/components/PageView.svelte';
	import { day, duration, percent, usd } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const formatTokens = (n: number) =>
		n >= 1000 ? `${(n / 1000).toFixed(1)}k` : Math.round(n).toLocaleString('en-US');

	const hasHighlights = $derived(
		data.highlights.topAgent !== null ||
			data.highlights.efficientHarness !== null ||
			data.highlights.fastestStack !== null
	);
</script>

<PageView {data}>
	{#if hasHighlights}
		<section class="highlights" aria-label="Benchmark highlights">
			{#if data.highlights.topAgent}
				{@const top = data.highlights.topAgent}
				<div class="highlight-card">
					<div class="hl-head">
						<span class="hl-label">Top Agent</span>
						<span class="badge verified">{percent(top.passRate)} pass</span>
					</div>
					<div class="hl-title">
						<Link path="/leaderboard/">{top.label}</Link>
					</div>
					<div class="hl-meta">
						{#if top.meanSeconds !== null}{duration(top.meanSeconds)} avg ·
						{/if}{top.passed}/{top.trials}
						trials · <Link path="/models/">All models →</Link>
					</div>
				</div>
			{/if}

			{#if data.highlights.efficientHarness}
				{@const h = data.highlights.efficientHarness}
				<div class="highlight-card">
					<div class="hl-head">
						<span class="hl-label">Most Efficient Harness</span>
						<span class="badge mixed">{percent(h.passRate)} pass</span>
					</div>
					<div class="hl-title">
						<Link path="/harnesses/">{h.name}</Link>
					</div>
					<div class="hl-meta">
						{#if h.meanTokens !== null}{formatTokens(h.meanTokens)} tok{/if}{#if h.meanTokens !== null && h.meanCostUsd !== null}
							·
						{/if}{#if h.meanCostUsd !== null}{usd(
								h.meanCostUsd
							)}{/if}{#if h.meanTokens === null && h.meanCostUsd === null && h.meanSeconds !== null}{duration(
								h.meanSeconds
							)} avg{/if} · <Link path="/harnesses/">Compare harnesses →</Link>
					</div>
				</div>
			{/if}

			{#if data.highlights.fastestStack}
				{@const s = data.highlights.fastestStack}
				<div class="highlight-card">
					<div class="hl-head">
						<span class="hl-label">Fastest Stack</span>
						<span class="badge verified">{percent(s.passRate)} pass</span>
					</div>
					<div class="hl-title">
						<Link path="/stacks/">{s.name}</Link>
					</div>
					<div class="hl-meta">
						{s.language}{#if s.meanSeconds !== null}
							· {duration(s.meanSeconds)} avg{/if}{#if s.meanTokens !== null}
							· {formatTokens(s.meanTokens)} tok{/if} · <Link path="/stacks/">All stacks →</Link>
					</div>
				</div>
			{/if}
		</section>
	{/if}

	<div class="summary-bar">
		<p class="sub intro-line">
			Verified acceptance-suite runs across harnesses, models, and stacks. Read the
			<Link path="/methodology/">methodology</Link> for how trials run and what each number means.
		</p>
		{#if data.siteStats && (data.siteStats.totalTrials > 0 || data.siteStats.models > 0)}
			<div class="inline-stats" aria-label="Benchmark overview">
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
	</div>

	{#if data.page.sections.some((section) => section.verified_only && (section.rows.length > 0 || (section.matrix?.rows.length ?? 0) > 0))}
		<h2 class="board-heading">Leaderboard per task</h2>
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
		background: var(--surface-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: 0.95rem 1.1rem;
		min-width: 0;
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

	.hl-title :global(a) {
		color: var(--text);
		text-decoration: none;
	}

	.hl-title :global(a:hover) {
		color: var(--link);
		text-decoration: underline;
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
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem 1.25rem;
		margin-bottom: 1rem;
	}

	.intro-line {
		margin: 0;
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

	.board-heading {
		margin: 0.75rem 0 0.5rem;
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
