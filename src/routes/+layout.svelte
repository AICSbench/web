<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import Link from '#lib/components/Link.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const navItems = [
		{ path: '/leaderboard/', label: 'Leaderboard' },
		{ path: '/models/', label: 'Models' },
		{ path: '/compare/', label: 'Compare' },
		{ path: '/methodology/', label: 'Methodology' }
	] as const;

	function isActive(target: string): boolean {
		const routeId = page.route.id;
		if (!routeId) return false;
		const prefix = target.replace(/\/$/, '');
		return routeId === prefix || routeId.startsWith(`${prefix}/`);
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} type="image/svg+xml" />
</svelte:head>

<a class="skip" href="#main">Skip to content</a>
<header class="site">
	<nav aria-label="Site">
		<span class="brand">
			<Link path="/">
				<span class="brand-inner">
					<svg class="brand-mark" viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
						<defs>
							<linearGradient id="nav-brand-grad" x1="0" y1="0" x2="1" y2="1">
								<stop offset="0%" stop-color="#2563eb" />
								<stop offset="100%" stop-color="#0d9488" />
							</linearGradient>
						</defs>
						<rect width="32" height="32" rx="7" fill="url(#nav-brand-grad)" />
						<rect x="7" y="17" width="4.5" height="8" rx="1.2" fill="#93c5fd" />
						<rect x="13.75" y="11" width="4.5" height="14" rx="1.2" fill="#ffffff" />
						<rect x="20.5" y="7" width="4.5" height="18" rx="1.2" fill="#5eead4" />
					</svg>
					<strong>AICSbench</strong>
				</span>
			</Link>
		</span>
		<div class="nav-links">
			{#each navItems as item (item.path)}
				{@const active = isActive(item.path)}
				<span class="nav-item" class:active>
					<Link path={item.path} aria-current={active ? 'page' : undefined}>{item.label}</Link>
				</span>
			{/each}
		</div>
	</nav>
</header>
<main id="main" tabindex="-1">
	{@render children()}
</main>
<footer class="site">
	<div class="footer-inner">
		<div class="footer-brand">
			<p class="footer-title"><strong>AICSbench</strong></p>
			<p class="footer-copy">
				Reproducible benchmarks for AI coding agents across harnesses, models, and stacks.
			</p>
		</div>
		<div class="footer-meta">
			<p>
				Results are published under
				<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Download the data:
				<Link path="/data/trials.json">trials.json</Link> ·
				<Link path="/data/meta.json">meta.json</Link>.
			</p>
			<p class="footer-links">
				<Link path="/leaderboard/">Leaderboard</Link> ·
				<Link path="/models/">Models</Link> ·
				<Link path="/compare/">Compare</Link> ·
				<Link path="/methodology/">Methodology</Link> ·
				<a href="https://github.com/aicsbench/data">Submit a run</a>
			</p>
		</div>
	</div>
</footer>

<style>
	.skip {
		position: absolute;
		left: -9999px;
		z-index: 100;
	}

	.skip:focus {
		left: 1rem;
		top: 0.75rem;
		background: var(--surface-card);
		color: var(--text);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-sm);
		padding: 0.4rem 0.75rem;
		box-shadow: var(--shadow-md);
		text-decoration: none;
	}

	header.site {
		position: sticky;
		top: 0;
		z-index: 40;
		border-bottom: 1px solid var(--border);
		background: color-mix(in srgb, var(--bg) 88%, transparent);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 1.25rem;
		max-width: 74rem;
		margin: 0 auto;
		padding: 0.7rem 1.25rem;
	}

	.brand :global(a) {
		color: var(--text);
		text-decoration: none;
	}

	.brand-inner {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		font-size: 1.05rem;
		letter-spacing: -0.02em;
	}

	.brand-mark {
		display: block;
		flex-shrink: 0;
	}

	.nav-links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.2rem;
	}

	.nav-item :global(a) {
		display: inline-block;
		padding: 0.35rem 0.75rem;
		border-radius: var(--radius-sm);
		color: var(--muted);
		font-size: 0.92rem;
		font-weight: 550;
		text-decoration: none;
		transition:
			background-color 0.15s ease,
			color 0.15s ease;
	}

	.nav-item :global(a:hover) {
		background: var(--surface-hover);
		color: var(--text);
	}

	.nav-item.active :global(a) {
		background: var(--accent-soft);
		color: var(--link);
		font-weight: 600;
	}

	main:focus {
		outline: none;
	}

	main {
		flex: 1;
		width: 100%;
		max-width: 74rem;
		margin: 0 auto;
		padding: 1.75rem 1.25rem 3rem;
	}

	footer.site {
		border-top: 1px solid var(--border);
		background: var(--surface);
		color: var(--muted);
		font-size: 0.86rem;
		margin-top: auto;
	}

	.footer-inner {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 1rem 2rem;
		max-width: 74rem;
		margin: 0 auto;
		padding: 1.5rem 1.25rem;
	}

	.footer-brand p,
	.footer-meta p {
		margin: 0 0 0.35rem;
	}

	.footer-title {
		color: var(--text);
		font-size: 0.95rem;
	}

	.footer-copy {
		max-width: 38ch;
	}

	.footer-links {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.5rem;
	}

	@media (max-width: 600px) {
		nav {
			padding: 0.65rem 1rem;
		}

		main {
			padding: 1.25rem 1rem 2.25rem;
		}

		.footer-inner {
			padding: 1.25rem 1rem;
		}
	}
</style>
