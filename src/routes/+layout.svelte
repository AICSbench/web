<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import Link from '#lib/components/Link.svelte';
	import { compactTokens, duration, estimatedUsd, percent, usdPerMillion } from '#lib/format.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const menu = $derived(data.navMenu);
	let dropdownDismissed = $state(false);

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		dropdownDismissed = true;
		if (
			document.activeElement instanceof HTMLElement &&
			document.activeElement.closest('.nav-dropdown')
		) {
			document.activeElement.blur();
		}
	}

	function isActive(target: string): boolean {
		const routeId = page.route.id;
		if (!routeId) return false;
		const prefix = target.replace(/\/$/, '');
		return routeId === prefix || routeId.startsWith(`${prefix}/`);
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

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

		<div
			class="nav-links"
			class:dropdown-dismissed={dropdownDismissed}
			onpointerleave={() => (dropdownDismissed = false)}
			onfocusin={() => (dropdownDismissed = false)}
		>
			<span class="nav-item" class:active={isActive('/leaderboard/')}>
				<Link path="/leaderboard/" aria-current={isActive('/leaderboard/') ? 'page' : undefined}>
					Leaderboard
				</Link>
			</span>

			<span class="nav-item" class:active={isActive('/tasks/')}>
				<Link path="/tasks/" aria-current={isActive('/tasks/') ? 'page' : undefined}>Tasks</Link>
			</span>

			<div class="nav-dropdown" class:active={isActive('/models/')}>
				<span class="nav-item has-caret" class:active={isActive('/models/')}>
					<Link path="/models/" aria-current={isActive('/models/') ? 'page' : undefined}>
						Models
					</Link>
				</span>
				<div class="dropdown-panel" role="region" aria-label="Top models">
					<div class="dropdown-card">
						<p class="dropdown-heading">Top Models</p>
						<ul class="dropdown-list">
							{#each menu.models as item (item.slug)}
								<li>
									<Link path={`/models/${item.slug}/`}>
										<span class="dd-main">
											<span class="dd-title">{item.displayName}</span>
											<span class="dd-sub">
												{item.maker}{#if item.inputUsdPerMillion !== null}
													· {usdPerMillion(item.inputUsdPerMillion)}/1M{/if}
											</span>
										</span>
										{#if item.passRate !== null}
											<span class="dd-metric">{percent(item.passRate)}</span>
										{:else}
											<span class="dd-muted">Specs</span>
										{/if}
									</Link>
								</li>
							{/each}
						</ul>
						<div class="dropdown-footer">
							<Link path="/models/">Other models →</Link>
						</div>
					</div>
				</div>
			</div>

			<div class="nav-dropdown" class:active={isActive('/harnesses/')}>
				<span class="nav-item has-caret" class:active={isActive('/harnesses/')}>
					<Link path="/harnesses/" aria-current={isActive('/harnesses/') ? 'page' : undefined}>
						Harnesses
					</Link>
				</span>
				<div class="dropdown-panel" role="region" aria-label="Top harnesses">
					<div class="dropdown-card">
						<p class="dropdown-heading">Top Harnesses</p>
						{#if menu.harnesses.length > 0}
							<ul class="dropdown-list">
								{#each menu.harnesses as item (item.name)}
									<li>
										<Link path={item.path}>
											<span class="dd-main">
												<span class="dd-title">{item.name}</span>
												{#if item.meanTokens !== null}
													<span class="dd-sub">{compactTokens(item.meanTokens)} tok</span>
												{/if}
												<span class="dd-sub">
													{item.estimatedCostUsd === null
														? '—'
														: estimatedUsd(item.estimatedCostUsd)}
													({item.pricedTrials}/{item.trials} priced)
												</span>
											</span>
											<span class="dd-metric">{percent(item.passRate)}</span>
										</Link>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="dd-empty">No verified harness runs yet.</p>
						{/if}
						<div class="dropdown-footer">
							<Link path="/harnesses/">Other harnesses →</Link>
						</div>
					</div>
				</div>
			</div>

			<div class="nav-dropdown" class:active={isActive('/stacks/')}>
				<span class="nav-item has-caret" class:active={isActive('/stacks/')}>
					<Link path="/stacks/" aria-current={isActive('/stacks/') ? 'page' : undefined}>
						Stacks
					</Link>
				</span>
				<div class="dropdown-panel" role="region" aria-label="Top stacks">
					<div class="dropdown-card">
						<p class="dropdown-heading">Top Stacks</p>
						{#if menu.stacks.length > 0}
							<ul class="dropdown-list">
								{#each menu.stacks as item (item.name)}
									<li>
										<Link path={item.path}>
											<span class="dd-main">
												<span class="dd-title">{item.name}</span>
												<span class="dd-sub">
													{item.language}{#if item.meanSeconds !== null}
														· {duration(item.meanSeconds)}{/if}
												</span>
											</span>
											<span class="dd-metric">{percent(item.passRate)}</span>
										</Link>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="dd-empty">No verified stack runs yet.</p>
						{/if}
						<div class="dropdown-footer">
							<Link path="/stacks/">Other stacks →</Link>
						</div>
					</div>
				</div>
			</div>

			<span class="nav-item" class:active={isActive('/compare/')}>
				<Link path="/compare/" aria-current={isActive('/compare/') ? 'page' : undefined}>
					Compare
				</Link>
			</span>
			<span class="nav-item" class:active={isActive('/methodology/')}>
				<Link path="/methodology/" aria-current={isActive('/methodology/') ? 'page' : undefined}>
					Methodology
				</Link>
			</span>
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
				<Link path="/tasks/">Tasks</Link> ·
				<Link path="/models/">Models</Link> ·
				<Link path="/harnesses/">Harnesses</Link> ·
				<Link path="/stacks/">Stacks</Link> ·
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
		background: color-mix(in srgb, var(--bg) 90%, transparent);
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
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.35rem 0.7rem;
		border-radius: var(--radius-sm);
		color: var(--muted);
		font-size: 0.9rem;
		font-weight: 550;
		text-decoration: none;
		transition:
			background-color 0.15s ease,
			color 0.15s ease;
	}

	.nav-item.has-caret :global(a)::after {
		content: '▾';
		font-size: 0.7em;
		opacity: 0.65;
	}

	.nav-item :global(a:hover),
	.nav-dropdown:hover > .nav-item :global(a) {
		background: var(--surface-hover);
		color: var(--text);
	}

	.nav-item.active :global(a) {
		background: var(--accent-soft);
		color: var(--link);
		font-weight: 600;
	}

	.nav-dropdown {
		position: relative;
	}

	.dropdown-panel {
		position: absolute;
		left: 0;
		top: 100%;
		padding-top: 0.4rem;
		width: 17rem;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transform: translateY(-2px);
		transition:
			opacity 0.14s ease,
			transform 0.14s ease,
			visibility 0.14s ease;
		z-index: 60;
	}

	.nav-links:not(.dropdown-dismissed) .nav-dropdown:hover > .dropdown-panel,
	.nav-links:not(.dropdown-dismissed) .nav-dropdown:focus-within > .dropdown-panel {
		opacity: 1;
		visibility: visible;
		pointer-events: auto;
		transform: translateY(0);
	}

	.dropdown-card {
		background: var(--surface-card);
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-md);
		padding: 0.4rem 0;
	}

	.dropdown-heading {
		margin: 0;
		padding: 0.3rem 0.85rem 0.25rem;
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
	}

	.dropdown-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.dropdown-list li :global(a) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.45rem 0.85rem;
		text-decoration: none;
		color: var(--text);
		transition: background-color 0.12s ease;
	}

	.dropdown-list li :global(a:hover) {
		background: var(--surface-hover);
	}

	.dd-main {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.dd-title {
		font-size: 0.84rem;
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.dd-sub {
		font-size: 0.73rem;
		color: var(--muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.dd-metric {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--verified-text);
		white-space: nowrap;
	}

	.dd-muted {
		font-size: 0.74rem;
		color: var(--muted);
		white-space: nowrap;
	}

	.dd-empty {
		margin: 0;
		padding: 0.45rem 0.85rem;
		font-size: 0.8rem;
		color: var(--muted);
		font-style: italic;
	}

	.dropdown-footer {
		border-top: 1px solid var(--border);
		margin-top: 0.25rem;
		padding-top: 0.25rem;
	}

	.dropdown-footer :global(a) {
		display: block;
		padding: 0.45rem 0.85rem;
		font-size: 0.82rem;
		font-weight: 650;
		color: var(--link);
		text-decoration: none;
	}

	.dropdown-footer :global(a:hover) {
		background: var(--surface-hover);
	}

	main:focus {
		outline: none;
	}

	main {
		flex: 1;
		width: 100%;
		max-width: 74rem;
		margin: 0 auto;
		padding: 1.5rem 1.25rem 3rem;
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

	@media (max-width: 760px) {
		.dropdown-panel {
			display: none;
		}

		.nav-item.has-caret :global(a)::after {
			content: none;
		}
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
