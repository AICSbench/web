<script lang="ts">
	// The frame every page kind shares: SEO head, breadcrumbs, title, description, sections and links.
	import type { Snippet } from 'svelte';
	import Breadcrumb from './Breadcrumb.svelte';
	import Leaderboard from './Leaderboard.svelte';
	import Link from './Link.svelte';
	import Matrix from './Matrix.svelte';
	import SeoHead from './SeoHead.svelte';
	import type { Crumb } from '#lib/breadcrumb.ts';
	import type { ModelEntry } from '#lib/models/catalog.ts';
	import type { Page } from '#lib/types/export.ts';

	let {
		data,
		children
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
	<h1>{page.title}</h1>
	<p class="lead">{page.description}</p>

	{#if data.profile}
		<p class="model-profile">
			<Link path={`/models/${data.profile.slug}/`}>
				Model profile: {data.profile.displayName}
			</Link>
		</p>
	{/if}
</header>

{@render children?.()}

{#each verified as entry, index (index)}
	{#if entry.section.matrix}
		<Matrix section={entry.section} matrix={entry.section.matrix} providers={entry.providers} />
	{:else}
		<Leaderboard section={entry.section} providers={entry.providers} />
	{/if}
{/each}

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

{#if page.links.length > 0}
	<nav class="related" aria-label="Related pages">
		<h2>Related pages</h2>
		<ul class="related-grid">
			{#each page.links as link (link.path)}
				<li><Link path={link.path}>{link.label}</Link></li>
			{/each}
		</ul>
	</nav>
{/if}

<style>
	.page-header {
		margin-bottom: 1.5rem;
		padding-bottom: 1rem;
		border-bottom: 1px solid var(--border);
	}

	.page-header.is-home {
		margin-bottom: 1.25rem;
		padding: 1.75rem 1.75rem 1.5rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background:
			radial-gradient(circle at 88% 15%, var(--accent-soft), transparent 55%), var(--surface);
		box-shadow: var(--shadow-sm);
	}

	.page-header.is-home .lead {
		margin-bottom: 0;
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

	@media (max-width: 600px) {
		.page-header.is-home {
			padding: 1.25rem 1.1rem 1.15rem;
		}
	}
</style>
