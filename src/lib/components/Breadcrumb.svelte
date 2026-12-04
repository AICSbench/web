<script lang="ts">
	import type { Crumb } from '#lib/breadcrumb.ts';
	import Link from './Link.svelte';

	let { items }: { items: readonly Crumb[] } = $props();
</script>

{#if items.length > 1}
	<nav class="breadcrumb" aria-label="Breadcrumb">
		<ol>
			{#each items as item, index (index)}
				<li>
					{#if index > 0}<span class="sep" aria-hidden="true">/</span>{/if}
					{#if item.path && index < items.length - 1}
						<Link path={item.path}>{item.label}</Link>
					{:else}
						<span class="current" aria-current={index === items.length - 1 ? 'page' : undefined}>
							{item.label}
						</span>
					{/if}
				</li>
			{/each}
		</ol>
	</nav>
{/if}

<style>
	.breadcrumb {
		margin: 0 0 0.85rem;
		font-size: 0.85rem;
	}

	ol {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.4rem;
		padding: 0;
		margin: 0;
	}

	li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-width: 0;
	}

	.sep {
		color: var(--muted);
		opacity: 0.65;
		user-select: none;
	}

	.current {
		color: var(--muted);
		overflow-wrap: anywhere;
	}
</style>
