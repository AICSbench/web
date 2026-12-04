<script lang="ts">
	import Link from '#lib/components/Link.svelte';
	import PageView from '#lib/components/PageView.svelte';
	import { day } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageView {data}>
	<div class="hero-actions">
		<span class="action primary"><Link path="/leaderboard/">Cross-task leaderboard</Link></span>
		<span class="action"><Link path="/compare/">Interactive compare</Link></span>
		<span class="action"><Link path="/models/">Model catalog</Link></span>
	</div>

	{#if data.siteStats && (data.siteStats.totalTrials > 0 || data.siteStats.models > 0)}
		<dl class="stats-grid" aria-label="Benchmark overview">
			<div class="stat-card">
				<dt>Verified trials</dt>
				<dd>{data.siteStats.verifiedTrials.toLocaleString('en-US')}</dd>
			</div>
			<div class="stat-card">
				<dt>Tasks</dt>
				<dd>{data.siteStats.tasks.toLocaleString('en-US')}</dd>
			</div>
			<div class="stat-card">
				<dt>Published runs</dt>
				<dd>{data.siteStats.runs.toLocaleString('en-US')}</dd>
			</div>
			<div class="stat-card">
				<dt>Model profiles</dt>
				<dd>{data.siteStats.models.toLocaleString('en-US')}</dd>
			</div>
		</dl>
	{/if}

	<div class="prose intro">
		<p>
			AICSbench runs AI coding agents (a <strong>harness</strong> such as Claude Code or Codex,
			driving a <strong>model</strong>) on the same tasks in different languages and frameworks, and
			checks the result with a fixed acceptance suite. Leaderboards below hold verified runs only,
			ordered by mean agent time over passed trials, with the success rate beside it. Read the <Link
				path="/methodology/"
			>
				methodology
			</Link> for how trials run and what each number means.
		</p>
	</div>

	{#if data.latestRuns.length > 0}
		<section class="latest-section" aria-labelledby="latest-runs">
			<h2 id="latest-runs">Latest runs</h2>
			<ul class="runs-grid">
				{#each data.latestRuns as run (run.path)}
					<li class="run-card">
						<div class="run-top">
							<Link path={run.path}>{run.title}</Link>
							{#if run.verified}<span class="badge verified">Verified</span>{:else}<span
									class="badge community"
								>
									Community
								</span>{/if}
						</div>
						<div class="run-meta">
							<span class="sub">{run.task} v{run.task_version} · {day(run.submitted_at)}</span>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if data.page.sections.some((section) => section.verified_only && (section.rows.length > 0 || (section.matrix?.rows.length ?? 0) > 0))}
		<h2>Leaderboard per task</h2>
	{:else}
		<p class="unavailable">No verified runs yet.</p>
	{/if}
</PageView>

<style>
	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin: 0 0 1.25rem;
	}

	.action :global(a) {
		display: inline-flex;
		align-items: center;
		padding: 0.5rem 0.95rem;
		border-radius: var(--radius-md);
		border: 1px solid var(--border-strong);
		background: var(--surface-card);
		color: var(--text);
		font-size: 0.9rem;
		font-weight: 600;
		text-decoration: none;
		box-shadow: var(--shadow-sm);
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.action :global(a:hover) {
		background: var(--surface-hover);
		border-color: var(--accent);
	}

	.action.primary :global(a) {
		background: var(--btn-primary-bg);
		border-color: var(--btn-primary-bg);
		color: #ffffff;
	}

	.action.primary :global(a:hover) {
		background: var(--btn-primary-hover);
		border-color: var(--btn-primary-hover);
		color: #ffffff;
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(10.5rem, 100%), 1fr));
		gap: 0.75rem;
		margin: 0 0 1.5rem;
	}

	.stat-card {
		background: var(--surface-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: 0.85rem 1rem;
		box-shadow: var(--shadow-sm);
	}

	.stat-card dt {
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		margin-bottom: 0.2rem;
	}

	.stat-card dd {
		margin: 0;
		font-size: 1.5rem;
		font-weight: 750;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	.intro {
		margin-bottom: 1.5rem;
	}

	.latest-section {
		margin: 1.5rem 0 2rem;
	}

	.latest-section h2 {
		margin-top: 0;
	}

	.runs-grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));
		gap: 0.65rem;
		padding: 0;
		margin: 0;
	}

	.run-card {
		background: var(--surface-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: 0.8rem 0.95rem;
		box-shadow: var(--shadow-sm);
		transition: border-color 0.15s ease;
	}

	.run-card:hover {
		border-color: var(--border-strong);
	}

	.run-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.35rem 0.5rem;
		font-weight: 600;
	}

	.run-top :global(a) {
		text-decoration: none;
	}

	.run-top :global(a:hover) {
		text-decoration: underline;
	}

	.run-meta {
		margin-top: 0.3rem;
	}
</style>
