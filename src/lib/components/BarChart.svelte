<script lang="ts">
	// Bars drawn as inline SVG, prerendered with the page. Each row's label and value are
	// HTML text above its bar, so a long label wraps instead of running into the value.
	import { duration, percent, securityGrade, securityScore } from '#lib/format.ts';
	import type { Row } from '#lib/types/export.ts';

	let {
		rows,
		metric,
		label
	}: { rows: Row[]; metric: 'success' | 'time' | 'security'; label: string } = $props();

	const title = $derived(
		metric === 'success'
			? `Success rate by ${label}`
			: metric === 'security'
				? `Mean security score by ${label}`
				: `Mean agent time by ${label}, ± 1 SD`
	);

	// Largest value on the time axis: mean plus one standard deviation.
	const timeMax = $derived(
		Math.max(0, ...rows.map((row) => (row.mean_seconds ?? 0) + (row.stdev_seconds ?? 0)))
	);

	function share(value: number): number {
		const max = metric === 'success' ? 1 : metric === 'security' ? 100 : timeMax;
		return max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
	}

	function text(row: Row): string {
		if (metric === 'success') return `${percent(row.success_rate)} (${row.passed}/${row.trials})`;
		if (metric === 'security') {
			const score = row.mean_security_score;
			if (score === null || score === undefined) return 'unavailable';
			const raw = row.mean_security_raw_score;
			const rawPart =
				raw !== null && raw !== undefined && Math.round(raw) !== Math.round(score)
					? ` (raw ${Math.round(raw)})`
					: '';
			return `${securityScore(score)} [${securityGrade(score)}]${rawPart}`;
		}
		if (row.mean_seconds === null) return 'unavailable';
		const sd = ` ± ${row.stdev_seconds === null ? 'SD unavailable' : duration(row.stdev_seconds)}`;
		return `${duration(row.mean_seconds)}${sd}`;
	}
</script>

<figure class="chart">
	<figcaption>{title}</figcaption>
	<ul>
		{#each rows as row, index (index)}
			<li>
				<div class="head">
					<span class="label">{row.value}</span>
					<span
						class="value"
						class:missing={(metric === 'time' && row.mean_seconds === null) ||
							(metric === 'security' &&
								(row.mean_security_score === null || row.mean_security_score === undefined))}
					>
						{text(row)}
					</span>
				</div>
				<svg width="100%" height="10" aria-hidden="true">
					<rect class="track" x="0" y="1" width="100%" height="8" rx="4" />
					{#if metric === 'success'}
						<rect class="bar" x="0" y="1" width="{share(row.success_rate)}%" height="8" rx="4" />
					{:else if metric === 'security'}
						{#if row.mean_security_score !== null && row.mean_security_score !== undefined}
							<rect
								class="bar security"
								x="0"
								y="1"
								width="{share(row.mean_security_score)}%"
								height="8"
								rx="4"
							/>
						{/if}
					{:else if row.mean_seconds !== null}
						<rect
							class="bar time"
							x="0"
							y="1"
							width="{share(row.mean_seconds)}%"
							height="8"
							rx="4"
						/>
						{#if row.stdev_seconds !== null && row.stdev_seconds > 0}
							{@const low = share(Math.max(0, row.mean_seconds - row.stdev_seconds))}
							{@const high = share(row.mean_seconds + row.stdev_seconds)}
							<line class="whisker" x1="{low}%" x2="{high}%" y1="5" y2="5" />
							<line class="whisker" x1="{low}%" x2="{low}%" y1="1" y2="9" />
							<line class="whisker" x1="{high}%" x2="{high}%" y1="1" y2="9" />
						{/if}
					{/if}
				</svg>
			</li>
		{/each}
	</ul>
</figure>

<style>
	.chart {
		margin: 0;
		min-width: 0;
	}

	figcaption {
		color: var(--muted);
		font-size: 0.78rem;
		font-weight: 650;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		margin-bottom: 0.75rem;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	li {
		margin-bottom: 0.7rem;
	}

	li:last-child {
		margin-bottom: 0;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0 0.75rem;
		font-size: 0.84rem;
		line-height: 1.35;
		margin-bottom: 0.25rem;
	}

	.label {
		min-width: 0;
		font-weight: 500;
		overflow-wrap: anywhere;
	}

	.value {
		margin-left: auto;
		font-variant-numeric: tabular-nums;
		font-weight: 600;
		white-space: nowrap;
	}

	.missing {
		color: var(--muted);
		font-weight: 400;
		font-style: italic;
	}

	svg {
		display: block;
		overflow: visible;
	}

	.track {
		fill: var(--track);
	}

	.bar {
		fill: var(--bar);
	}

	.bar.time {
		fill: var(--bar-time);
	}

	.bar.security {
		fill: var(--bar-security);
	}

	.whisker {
		stroke: var(--whisker);
		stroke-width: 1.75;
		stroke-linecap: round;
	}
</style>
