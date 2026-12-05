<script lang="ts">
	// A section's heading, its verified or community label, and a collapsible run config popover.
	import { FIXED_LABELS } from '#lib/format.ts';
	import type { Section } from '#lib/types/export.ts';

	let {
		section,
		id,
		level = 2,
		status
	}: {
		section: Section;
		id: string;
		level?: 2 | 3;
		status?: 'verified' | 'community' | 'mixed' | null;
	} = $props();

	const shownStatus = $derived(
		status === undefined ? (section.verified_only ? 'verified' : 'community') : status
	);

	const fixedEntries = $derived(
		Object.entries(section.fixed).filter(([, value]) => value !== undefined) as [string, string][]
	);

	function shown(key: string, value: string): string {
		return key === 'suite_sha256' ? value.slice(0, 8) : value;
	}
</script>

<div class="section-head">
	<div class="head-main">
		<svelte:element this={`h${level}`} {id}>{section.heading}</svelte:element>
		<p class="status">
			{#if shownStatus === 'verified'}
				<span class="badge verified">Verified runs</span>
			{:else if shownStatus === 'community'}
				<span class="badge community">Community results</span>
				<span class="sub">Unverified submissions, shown apart from verified runs.</span>
			{:else if shownStatus === 'mixed'}
				<span class="badge mixed">Verified and community runs</span>
			{/if}
		</p>
	</div>

	{#if fixedEntries.length > 0}
		<details class="run-config">
			<summary>Run config ({fixedEntries.length})</summary>
			<ul class="fixed" aria-label="Held fixed in this section">
				{#each fixedEntries as [key, value] (key)}
					<li>
						<span class="key">{Object.hasOwn(FIXED_LABELS, key) ? FIXED_LABELS[key] : key}</span>
						<code title={value}>{shown(key, value)}</code>
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</div>

<style>
	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		margin-bottom: 0.75rem;
	}

	.head-main {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem 0.75rem;
		min-width: 0;
	}

	.head-main :global(h2),
	.head-main :global(h3) {
		margin: 0;
		font-size: 1.05rem;
	}

	.status {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.45rem;
	}

	.run-config {
		position: relative;
		font-size: 0.78rem;
		flex-shrink: 0;
	}

	.run-config > summary {
		cursor: pointer;
		color: var(--muted);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		padding: 0.25rem 0.6rem;
		background: var(--surface);
		font-weight: 550;
		user-select: none;
		white-space: nowrap;
	}

	.run-config > summary:hover {
		color: var(--text);
		border-color: var(--border-strong);
	}

	.fixed {
		list-style: none;
		display: grid;
		gap: 0.35rem;
		padding: 0.65rem 0.85rem;
		margin: 0.4rem 0 0;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		font-size: 0.78rem;
		min-width: 15rem;
	}

	.fixed li {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 1rem;
	}

	.fixed code {
		background: transparent;
		padding: 0;
		font-size: 0.96em;
		color: var(--text);
	}

	.key {
		color: var(--muted);
	}
</style>
