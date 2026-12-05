<script lang="ts">
	// A section's heading, its verified or community label, and what it holds fixed.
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

	function shown(key: string, value: string): string {
		return key === 'suite_sha256' ? value.slice(0, 8) : value;
	}
</script>

<div class="section-head">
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
<ul class="fixed" aria-label="Held fixed in this section">
	{#each Object.entries(section.fixed) as [key, value] (key)}
		{#if value !== undefined}
			<li>
				<span class="key">{Object.hasOwn(FIXED_LABELS, key) ? FIXED_LABELS[key] : key}</span>
				<code title={value}>{shown(key, value)}</code>
			</li>
		{/if}
	{/each}
</ul>

<style>
	.section-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.35rem 0.75rem;
		margin-bottom: 0.45rem;
	}

	.section-head :global(h2),
	.section-head :global(h3) {
		margin: 0;
	}

	.status {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.45rem;
	}

	.fixed {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.85rem;
		padding: 0;
		margin: 0 0 0.85rem;
		font-size: 0.78rem;
		color: var(--muted);
	}

	.fixed li {
		display: inline-flex;
		align-items: baseline;
		gap: 0.25rem;
	}

	.fixed code {
		background: transparent;
		padding: 0;
		font-size: 0.96em;
		color: var(--text);
		opacity: 0.85;
	}

	.key {
		color: var(--muted);
	}
</style>
