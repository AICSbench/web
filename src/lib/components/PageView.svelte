<script lang="ts">
	// The frame every page kind shares: SEO head, breadcrumbs, title, description,
	// SWE-bench-style tab switcher for multi-section pages, sections and links.
	import { onMount, type Snippet } from 'svelte';
	import Breadcrumb from './Breadcrumb.svelte';
	import Leaderboard from './Leaderboard.svelte';
	import Link from './Link.svelte';
	import Matrix from './Matrix.svelte';
	import SeoHead from './SeoHead.svelte';
	import type { Crumb } from '#lib/breadcrumb.ts';
	import type { ModelEntry } from '#lib/models/catalog.ts';
	import type { Page, Section } from '#lib/types/export.ts';

	let {
		data,
		children,
		headerMeta,
		afterSections,
		collapseVerified = false,
		collapseLabel = 'Leaderboard per task'
	}: {
		data: {
			page: Page;
			seo: { title: string; description: string };
			canonical: string;
			ogImage?: string;
			breadcrumbs?: Crumb[];
			jsonLd: object;
			providers?: Record<string, string>[];
			profile?: ModelEntry | null;
		};
		children?: Snippet;
		headerMeta?: Snippet;
		afterSections?: Snippet;
		collapseVerified?: boolean;
		collapseLabel?: string;
	} = $props();

	const page = $derived(data.page);
	const sections = $derived(
		page.sections.map((section, index) => ({
			section,
			providers: data.providers?.[index] ?? {}
		}))
	);
	const verified = $derived(sections.filter((entry) => entry.section.verified_only));
	const community = $derived(sections.filter((entry) => !entry.section.verified_only));

	// Progressive enhancement: without JS every section renders in full; with JS
	// active, pages with multiple verified sections present a clean tab bar.
	let enhanced = $state(false);
	let activeTab = $state<number | 'all'>(0);

	onMount(() => {
		enhanced = true;
	});

	$effect(() => {
		// Reset to first tab when navigating to a different page.
		void page.path;
		activeTab = 0;
	});

	const uniqueTaskCount = $derived(
		new Set(verified.map((entry) => entry.section.fixed.task).filter(Boolean)).size
	);

	function baseTabLabel(section: Section): string {
		const f = section.fixed;
		const parts: string[] = [];
		if (f.task && page.kind !== 'task' && uniqueTaskCount > 1) parts.push(f.task);
		if (f.stack) parts.push(f.stack);
		if (f.harness) parts.push(f.harness);
		if (f.model) parts.push(f.model);
		if (parts.length > 0) return parts.join(' · ');
		return section.heading.replace(/^By\s+/i, '');
	}

	const tabLabels = $derived.by(() => {
		const bases = verified.map((entry) => baseTabLabel(entry.section));
		const counts: Record<string, number> = {};
		for (const label of bases) counts[label] = (counts[label] ?? 0) + 1;
		return verified.map((entry, index) => {
			const base = bases[index];
			if ((counts[base] ?? 0) > 1 && entry.section.fixed.suite_sha256) {
				return `${base} · ${entry.section.fixed.suite_sha256.slice(0, 6)}`;
			}
			return base;
		});
	});

	const showTabs = $derived(enhanced && verified.length > 1);
	const visibleVerified = $derived(
		showTabs && activeTab !== 'all'
			? [{ entry: verified[activeTab], key: activeTab }].filter((item) => item.entry !== undefined)
			: verified.map((entry, key) => ({ entry, key }))
	);
	const relatedLinks = $derived(
		page.path === '/' ? page.links.filter((link) => !link.path.startsWith('/runs/')) : page.links
	);
</script>

<SeoHead
	title={`${data.seo.title} · AICSbench`}
	description={data.seo.description}
	canonical={data.canonical}
	ogImage={data.ogImage}
	jsonLd={data.jsonLd}
/>

{#if data.breadcrumbs && data.breadcrumbs.length > 1}
	<Breadcrumb items={data.breadcrumbs} />
{/if}

<header class="page-header" class:is-home={page.path === '/'}>
	<div class="header-row">
		<div class="header-copy">
			<h1>{page.title}</h1>
			<p class="lead">{page.description}</p>
		</div>
		{#if headerMeta}
			<div class="header-meta">
				{@render headerMeta()}
			</div>
		{/if}
	</div>

	{#if data.profile}
		<p class="model-profile">
			<Link path={`/models/${data.profile.slug}/`}>
				Model profile: {data.profile.displayName}
			</Link>
		</p>
	{/if}
</header>

{@render children?.()}

{#snippet verifiedContent()}
	{#if showTabs}
		<div class="section-tabs" role="group" aria-label="Benchmark slices">
			{#each tabLabels as label, index (index)}
				<button
					type="button"
					class="pill-btn"
					class:active={activeTab === index}
					aria-pressed={activeTab === index}
					onclick={() => (activeTab = index)}
				>
					{label}
				</button>
			{/each}
			<button
				type="button"
				class="pill-btn"
				class:active={activeTab === 'all'}
				aria-pressed={activeTab === 'all'}
				onclick={() => (activeTab = 'all')}
			>
				All ({verified.length})
			</button>
		</div>
	{/if}

	{#each visibleVerified as { entry, key } (key)}
		{#if entry.section.matrix}
			<Matrix section={entry.section} matrix={entry.section.matrix} providers={entry.providers} />
		{:else}
			<Leaderboard section={entry.section} providers={entry.providers} />
		{/if}
	{/each}
{/snippet}

{#if collapseVerified && verified.length > 0}
	<details class="collapsed-sections">
		<summary>
			<span>{collapseLabel}</span>
			<span class="sub">({verified.length} slices)</span>
		</summary>
		<div class="collapsed-body">
			{@render verifiedContent()}
		</div>
	</details>
{:else}
	{@render verifiedContent()}
{/if}

{@render afterSections?.()}

{#if community.length > 0}
	<div class="community-banner">
		<h2 class="community-heading">Community results</h2>
		<p class="sub">
			These runs are not verified by a maintainer. They are listed apart and never mixed into the
			verified rankings above.
		</p>
	</div>
	{#each community as entry, index (index)}
		{#if entry.section.matrix}
			<Matrix
				section={entry.section}
				matrix={entry.section.matrix}
				providers={entry.providers}
				headingLevel={3}
			/>
		{:else}
			<Leaderboard section={entry.section} providers={entry.providers} headingLevel={3} />
		{/if}
	{/each}
{/if}

{#if relatedLinks.length > 0}
	<nav class="related" aria-label="Related pages">
		<h2>Related pages</h2>
		<ul class="related-grid">
			{#each relatedLinks as link (link.path)}
				<li><Link path={link.path}>{link.label}</Link></li>
			{/each}
		</ul>
	</nav>
{/if}

<style>
	.page-header {
		margin-bottom: 1.35rem;
		padding-bottom: 0.95rem;
		border-bottom: 1px solid var(--border);
	}

	.page-header.is-home {
		margin-bottom: 1.15rem;
		padding-bottom: 0.95rem;
	}

	.header-row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.65rem 1.5rem;
	}

	.header-copy {
		min-width: 0;
		flex: 1 1 24rem;
	}

	.header-meta {
		flex-shrink: 0;
	}

	.page-header.is-home .lead {
		margin-bottom: 0;
	}

	.section-tabs {
		display: flex;
		flex-wrap: nowrap;
		overflow-x: auto;
		gap: 0.45rem;
		padding: 0.15rem 0 0.6rem;
		margin: 0.25rem 0 0.5rem;
	}

	.section-tabs .pill-btn {
		white-space: nowrap;
		flex-shrink: 0;
	}

	.collapsed-sections {
		margin: 1.5rem 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		padding: 0 0.85rem;
	}

	.collapsed-sections > summary {
		cursor: pointer;
		padding: 0.75rem 0.15rem;
		font-weight: 650;
		font-size: 0.92rem;
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}

	.collapsed-body {
		padding-bottom: 0.75rem;
	}

	.model-profile {
		margin: 0.75rem 0 0;
	}

	.model-profile :global(a) {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.35rem 0.75rem;
		border-radius: 999px;
		background: var(--accent-soft);
		border: 1px solid var(--accent-border);
		font-size: 0.88rem;
		font-weight: 600;
		text-decoration: none;
	}

	.model-profile :global(a:hover) {
		border-color: var(--accent);
	}

	.community-banner {
		margin-top: 2.25rem;
		padding-top: 1.25rem;
		border-top: 1px dashed var(--border-strong);
	}

	.community-heading {
		margin-top: 0;
	}

	.related {
		margin-top: 2.25rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
	}

	.related h2 {
		margin-top: 0;
		margin-bottom: 0.75rem;
	}

	.related-grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr));
		gap: 0.55rem;
		padding: 0;
		margin: 0;
	}

	.related-grid li :global(a) {
		display: block;
		padding: 0.55rem 0.85rem;
		background: var(--surface-card);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		text-decoration: none;
		font-size: 0.9rem;
		font-weight: 500;
		transition:
			border-color 0.15s ease,
			background-color 0.15s ease;
	}

	.related-grid li :global(a:hover) {
		border-color: var(--accent);
		background: var(--surface-hover);
	}
</style>
