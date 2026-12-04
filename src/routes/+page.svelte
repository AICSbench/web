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
		<dl class="kpi-grid" aria-label="Benchmark overview">
			<div class="kpi-card">
				<dt>Verified trials</dt>
				<dd>{data.siteStats.verifiedTrials.toLocaleString('en-US')}</dd>
			</div>
			<div class="kpi-card">
				<dt>Tasks</dt>
				<dd>{data.siteStats.tasks.toLocaleString('en-US')}</dd>
			</div>
			<div class="kpi-card">
				<dt>Published runs</dt>
				<dd>{data.siteStats.runs.toLocaleString('en-US')}</dd>
			</div>
			<div class="kpi-card">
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

	.intro {
		margin-bottom: 1.5rem;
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
