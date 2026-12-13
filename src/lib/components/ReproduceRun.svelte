<script lang="ts">
	import type { Reproduce } from '#lib/types/export.ts';

	// Renders the command core's site export built (AICSbench/web#30). The site builds
	// nothing: the block is printed and copied exactly as exported.
	let { reproduce }: { reproduce: Reproduce } = $props();

	let status = $state<'idle' | 'copied' | 'failed'>('idle');
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		clearTimeout(timer);
		try {
			await navigator.clipboard.writeText(reproduce.text);
			status = 'copied';
		} catch {
			status = 'failed';
		}
		timer = setTimeout(() => (status = 'idle'), 2000);
	}

	$effect(() => () => clearTimeout(timer));
</script>

<section class="card" aria-labelledby="reproduce">
	<div class="head">
		<h2 id="reproduce">Reproduce this run</h2>
		<button type="button" class="copy" onclick={copy}>
			{status === 'copied' ? 'Copied!' : 'Copy'}
		</button>
	</div>
	<p class="sub">
		{#if reproduce.kind === 'command'}
			Run this with <code>uvx</code> to repeat the benchmark with the same agents, stacks, trials and
			seed.
		{:else if reproduce.kind === 'gateway'}
			This run used a custom endpoint, so the command reruns its recorded configuration against a
			gateway you provide. The configuration is in <code>manifest.json</code> under Downloads.
		{:else}
			This run used settings that have no command-line flag, so the command reruns its recorded
			configuration from <code>manifest.json</code> under Downloads.
		{/if}
	</p>
	<pre><code>{reproduce.text}</code></pre>
	<p class="status" role="status" aria-live="polite">
		{#if status === 'copied'}Command copied to the clipboard.{:else if status === 'failed'}Copying
			failed. Select the command and copy it instead.{/if}
	</p>
	{#if reproduce.notes.length > 0}
		<ul class="notes">
			{#each reproduce.notes as note, index (index)}
				<li>{note}</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}

	.head h2 {
		margin: 0;
	}

	.copy {
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface-card);
		color: inherit;
		cursor: pointer;
		font: inherit;
		font-size: 0.85rem;
		font-weight: 600;
		min-width: 5.5rem;
		padding: 0.35rem 0.8rem;
	}

	.copy:hover {
		border-color: var(--accent);
	}

	.copy:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	pre {
		background: var(--surface);
		border-radius: var(--radius-md);
		margin: 0.75rem 0 0;
		overflow-x: auto;
		padding: 0.9rem 1rem;
	}

	pre code {
		background: transparent;
		font-size: 0.82rem;
		line-height: 1.6;
		overflow-wrap: normal;
		padding: 0;
		white-space: pre;
	}

	.status {
		color: var(--muted);
		font-size: 0.85rem;
		margin: 0.4rem 0 0;
		min-height: 1.3em;
	}

	.notes {
		color: var(--muted);
		font-size: 0.9rem;
		margin: 0.5rem 0 0;
		padding-left: 1.2rem;
	}

	.notes li + li {
		margin-top: 0.3rem;
	}
</style>
