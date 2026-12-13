<script lang="ts">
	import Link from '#lib/components/Link.svelte';
	import Metric from '#lib/components/Metric.svelte';
	import PageView from '#lib/components/PageView.svelte';
	import ReproduceRun from '#lib/components/ReproduceRun.svelte';
	import {
		day,
		duration,
		estimatedUsd,
		meanCount,
		percent,
		providerLabel,
		securityBadgeTier,
		securityBreakdown,
		securityFindingMean,
		securityGrade,
		securityRawDelta,
		securityScore,
		securitySeverityCounts,
		usd,
		versionChanged
	} from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const run = $derived(data.run!);
	const first = $derived(run.trials[0]);
	const verified = $derived(first?.verified ?? false);
	const groups = $derived(run.groups);
	const combinations = $derived(groups.reduce((count, group) => count + group.rows.length, 0));
	const passedTrials = $derived(run.trials.filter((trial) => trial.status === 'passed').length);
	const scoredTrials = $derived(
		run.trials.filter(
			(trial) =>
				!trial.rate_limited && trial.security_score !== null && trial.security_score !== undefined
		)
	);
	const hasSecurity = $derived(scoredTrials.length > 0);
	const hasTrialSecurity = $derived(
		run.trials.some((trial) => trial.security_score !== null && trial.security_score !== undefined)
	);
	const meanRunSecurity = $derived(
		scoredTrials.length === 0
			? null
			: scoredTrials.reduce((sum, trial) => sum + (trial.security_score as number), 0) /
					scoredTrials.length
	);
	const meanRunSecurityRaw = $derived.by(() => {
		const raw = run.trials
			.filter(
				(trial) =>
					!trial.rate_limited &&
					trial.security_raw_score !== null &&
					trial.security_raw_score !== undefined
			)
			.map((trial) => trial.security_raw_score as number);
		return raw.length === 0 ? null : raw.reduce((sum, value) => sum + value, 0) / raw.length;
	});
	const tokens = (n: number) => n.toLocaleString('en-US');
	const meanTokens = (n: number) => tokens(Math.round(n));
</script>

<PageView {data}>
	<dl class="kpi-grid" aria-label="Run summary">
		<div class="kpi-card">
			<dt>Verification</dt>
			<dd>
				{#if verified}<span class="badge verified">Verified run</span>{:else}<span
						class="badge community"
					>
						Community result
					</span><span class="kpi-sub">Not verified by a maintainer.</span>{/if}
			</dd>
		</div>
		<div class="kpi-card">
			<dt>Trials passed</dt>
			<dd>
				{passedTrials}/{run.trials.length}
				{#if run.trials.length > 0}
					<span class="kpi-sub">{percent(passedTrials / run.trials.length)} pass rate</span>
				{/if}
			</dd>
		</div>
		{#if meanRunSecurity !== null}
			{@const runSecGrade = securityGrade(meanRunSecurity)}
			{@const runRawDelta = securityRawDelta(meanRunSecurity, meanRunSecurityRaw)}
			<div class="kpi-card">
				<dt>Mean security</dt>
				<dd>
					{securityScore(meanRunSecurity)}
					<span class="badge {securityBadgeTier(runSecGrade, meanRunSecurity)}">{runSecGrade}</span>
					<span class="kpi-sub">
						{#if runRawDelta !== null}raw {runRawDelta} ·
						{/if}{scoredTrials.length}/{run.trials.length} scored
					</span>
				</dd>
			</div>
		{/if}
		<div class="kpi-card">
			<dt>Coverage</dt>
			<dd>
				{groups.length}
				{groups.length === 1 ? 'stack' : 'stacks'}
				<span class="kpi-sub">
					{combinations}
					{combinations === 1 ? 'combination' : 'combinations'}
				</span>
			</dd>
		</div>
		<div class="kpi-card">
			<dt>Submitted</dt>
			<dd>
				{day(run.submission.submitted_at)}
				<span class="kpi-sub">Platform {run.submission.platform_version}</span>
			</dd>
		</div>
	</dl>

	<section class="card" aria-label="Run metadata">
		<dl class="facts">
			<dt>Run ID</dt>
			<dd><code>{data.page.params.run_id}</code></dd>
			<dt>Task</dt>
			<dd>
				<Link path="/tasks/{data.page.params.task}/">{data.page.params.task}</Link>
				version {data.page.params.task_version}
			</dd>
			<dt>Submitter</dt>
			<dd>
				{run.submission.submitter.name}
				{#if run.submission.submitter.github !== null}
					(<a href="https://github.com/{run.submission.submitter.github}">
						@{run.submission.submitter.github}
					</a>){/if}
			</dd>
			<dt>Submitted</dt>
			<dd>{day(run.submission.submitted_at)}</dd>
			<dt>Notes</dt>
			<dd>
				{#if run.submission.notes}{run.submission.notes}{:else}<span class="unavailable">
						none
					</span>{/if}
			</dd>
			<dt>Platform version</dt>
			<dd>{run.submission.platform_version}</dd>
			<dt>Logs</dt>
			<dd>
				{#if run.submission.logs_included}<span class="badge verified">
						Logs available
					</span>{:else}<span class="unavailable">not included</span>{/if}
			</dd>
			<dt>Acceptance suite</dt>
			<dd><code>{first?.suite_sha256 ?? 'unavailable'}</code></dd>
			<dt>Raw bundle</dt>
			<dd>
				{#if run.bundle !== null}<a href="https://github.com/aicsbench/data/tree/main/{run.bundle}">
						{run.bundle}
					</a> on GitHub{:else}<span class="unavailable"> unavailable </span>{/if}
			</dd>
			<dt>Downloads</dt>
			<dd>
				<ul class="inline">
					{#each run.files as file (file)}
						<li><Link path="/{file}">{file.split('/').pop()}</Link></li>
					{/each}
				</ul>
			</dd>
		</dl>
	</section>

	{#if data.page.reproduce}
		<ReproduceRun reproduce={data.page.reproduce} />
	{/if}

	<section class="card" aria-labelledby="stack-summary">
		<h2 id="stack-summary">Summary by stack</h2>
		<p class="sub">
			{run.trials.length} trials in {groups.length}
			{groups.length === 1 ? 'stack' : 'stacks'}, split into {combinations}
			{combinations === 1
				? 'stack + harness + model combination'
				: 'stack + harness + model combinations'}. Each combination has its own row. Mean agent time
			covers timed passed trials; rate-limited trials are excluded. Mean total tokens includes all
			trials with recorded token usage, regardless of outcome. Cache hit is cached input tokens over
			input tokens, summed over the trials that reported both. Mean repairs covers trials that
			recorded a repair count. Mean estimated API cost includes only priced trials and is not a
			bill. See the <Link path="/methodology/">pricing methodology</Link>.
		</p>
		<!-- A scrollable region must be focusable so keyboard users can scroll it (WCAG 2.1.1). -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="table-scroll" role="region" aria-labelledby="stack-summary" tabindex="0">
			<table aria-label="Summary by stack">
				<thead>
					<tr>
						<th scope="col">Stack</th>
						<th scope="col">Harness</th>
						<th scope="col">Model</th>
						<th scope="col" class="num">Trials</th>
						<th scope="col" class="num">Passed</th>
						<th scope="col" class="num">Pass rate</th>
						<th scope="col" class="num">Mean agent time</th>
						<th scope="col" class="num">Mean total tokens</th>
						<th scope="col" class="num">Cache hit</th>
						<th scope="col" class="num">Mean repairs</th>
						<th scope="col" class="num">Mean est. API cost</th>
						{#if hasSecurity}
							<th scope="col" class="num">Mean security</th>
						{/if}
					</tr>
				</thead>
				{#each groups as group (group.stack)}
					<tbody>
						{#each group.rows as row, rowIndex (JSON.stringify([row.harness, row.model]))}
							<tr>
								{#if rowIndex === 0}
									<th scope="rowgroup" rowspan={group.rows.length} class="stack-cell">
										{group.stack}
									</th>
								{/if}
								<td>{row.harness}</td>
								<td>{row.model}</td>
								<td class="num">{row.trials}</td>
								<td class="num">{row.passed}</td>
								<td class="num">{percent(row.pass_rate)}</td>
								<td class="num">
									<Metric value={row.mean_agent_seconds} format={duration} />
									{#if row.mean_agent_seconds !== null}
										<span class="sub">({row.timed} timed)</span>
									{/if}
								</td>
								<td class="num">
									<Metric value={row.mean_total_tokens} format={meanTokens} />
									<span class="sub">({row.token_samples}/{row.trials} recorded)</span>
								</td>
								<td class="num">
									<Metric value={row.cache_hit_rate} format={percent} />
									<span class="sub nowrap">({row.cache_samples}/{row.trials} recorded)</span>
								</td>
								<td class="num">
									<Metric value={row.mean_repairs} format={meanCount} />
									<span class="sub nowrap">({row.repair_samples}/{row.trials} recorded)</span>
								</td>
								<td class="num">
									<Metric value={row.estimatedCostUsd} format={estimatedUsd} />
									<span class="sub nowrap">({row.pricedTrials}/{row.trials} priced)</span>
								</td>
								{#if hasSecurity}
									<td class="num">
										{#if row.mean_security_score !== null}
											{@const grade = securityGrade(row.mean_security_score)}
											{@const rawDelta = securityRawDelta(
												row.mean_security_score,
												row.mean_security_raw_score
											)}
											<span class="badge {securityBadgeTier(grade, row.mean_security_score)}">
												{grade}
											</span>
											<strong>{securityScore(row.mean_security_score)}</strong>
											{#if rawDelta !== null}
												<span class="sub">(raw {rawDelta})</span>
											{/if}
											{#if row.mean_security_critical !== null && row.mean_security_critical > 0}
												<span class="badge danger" title="Mean critical security findings/exploits">
													{securityFindingMean(row.mean_security_critical)}C
												</span>
											{/if}
											{#if row.mean_security_high !== null && row.mean_security_high > 0}
												<span class="badge warn" title="Mean high security findings/exploits">
													{securityFindingMean(row.mean_security_high)}H
												</span>
											{/if}
											<span class="sub">({row.security_samples}/{row.trials} scored)</span>
										{:else}
											<span class="unavailable">unavailable</span>
										{/if}
									</td>
								{/if}
							</tr>
						{/each}
					</tbody>
				{/each}
			</table>
		</div>
	</section>

	{#if data.insights.length > 0}
		<section class="card" aria-labelledby="benchmark-insights">
			<h2 id="benchmark-insights">Benchmark Insights</h2>
			<div class="prose">
				{#each data.insights as paragraph, index (index)}
					<p>{paragraph}</p>
				{/each}
			</div>
		</section>
	{/if}

	<section class="card" aria-labelledby="trials">
		<h2 id="trials">Trials by stack</h2>
		<p class="sub">
			Expand a stack to see its individual trials. Estimates use the model recorded in the export,
			which may reflect the requested model rather than a confirmed served model.
		</p>
		{#each groups as group (group.stack)}
			<details class="stack-group">
				<summary>
					<span class="stack-name">{group.stack}</span>
					<span class="sub">
						{group.trials.length}
						{group.trials.length === 1 ? 'trial' : 'trials'}
					</span>
				</summary>
				<!-- A scrollable region must be focusable so keyboard users can scroll it (WCAG 2.1.1). -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<div class="table-scroll" role="region" aria-label="Trials in {group.stack}" tabindex="0">
					<table aria-label="Trials in {group.stack}">
						<thead>
							<tr>
								<th scope="col">Trial</th>
								<th scope="col">Status</th>
								<th scope="col">Harness</th>
								<th scope="col">Model</th>
								<th scope="col">Provider</th>
								<th scope="col">Stack</th>
								<th scope="col" class="num">Agent time</th>
								<th scope="col" class="num">Tests</th>
								{#if hasTrialSecurity}
									<th scope="col" class="num">Security</th>
								{/if}
								<th scope="col" class="num">Tokens</th>
								<th scope="col" class="num">Cache hit</th>
								<th scope="col" class="num">Repairs</th>
								<th scope="col" class="num">Reported cost</th>
								<th scope="col" class="num">Est. API cost</th>
							</tr>
						</thead>
						<tbody>
							{#each group.trials as trial (trial.trial_id)}
								<tr>
									<th scope="row" class="nowrap"><code>{trial.trial_id}</code></th>
									<td>
										{trial.status}{#if trial.rate_limited}
											<span class="badge warn">rate-limited</span>{/if}
									</td>
									<td>
										{trial.harness}
										<span class="sub">
											{#if trial.harness_version !== null}{trial.harness_version}{:else}version
												unavailable{/if}
										</span>
									</td>
									<td class="nowrap">
										{trial.model}{#if trial.reasoning_effort !== null}
											<span class="sub">({trial.reasoning_effort})</span>{/if}
									</td>
									<td>
										{#if trial.provider !== null && trial.provider !== undefined}{trial.provider}{:else}<span
												class="unavailable"
											>
												{providerLabel('unknown')}
											</span>{/if}{#if trial.endpoint_host !== null && trial.endpoint_host !== undefined}
											<span class="sub">via {trial.endpoint_host}</span>{/if}
									</td>
									<td>
										{trial.stack}<br />
										<span class="sub nowrap">
											{trial.language}
											{trial.language_version_installed ?? trial.language_version} · {trial.framework}
											{trial.framework_version_installed ?? trial.framework_version}
										</span>
										{#if versionChanged(trial)}
											<br /><span class="badge warn">version changed during trial</span>
										{/if}
									</td>
									<td class="num"><Metric value={trial.agent_seconds} format={duration} /></td>
									<td class="num">
										{#if trial.tests_total !== null && trial.tests_passed !== null}{trial.tests_passed}/{trial.tests_total}{:else}<span
												class="unavailable"
											>
												unavailable
											</span>{/if}
									</td>
									{#if hasTrialSecurity}
										{@const breakdown = securityBreakdown(trial)}
										{@const sev = securitySeverityCounts(trial)}
										<td class="num">
											{#if trial.security_score !== null && trial.security_score !== undefined}
												{@const grade = trial.security_grade ?? securityGrade(trial.security_score)}
												{@const rawDelta = securityRawDelta(
													trial.security_score,
													trial.security_raw_score
												)}
												<span class="badge {securityBadgeTier(grade, trial.security_score)}">
													{grade}
												</span>
												<strong>{securityScore(trial.security_score)}</strong>
												{#if rawDelta !== null}
													<span class="sub">(raw {rawDelta})</span>
												{/if}
												{#if sev.critical > 0}
													<span class="badge danger" title="Critical security findings/exploits">
														{sev.critical}C
													</span>
												{/if}
												{#if sev.high > 0}
													<span class="badge warn" title="High security findings/exploits">
														{sev.high}H
													</span>
												{/if}
												{#if breakdown}
													<br /><span class="sub nowrap">{breakdown}</span>
												{/if}
											{:else}
												<span class="unavailable">unavailable</span>
											{/if}
										</td>
									{/if}
									<td class="num"><Metric value={trial.total_tokens} format={tokens} /></td>
									<td class="num"><Metric value={trial.cacheHitRate} format={percent} /></td>
									<td class="num"><Metric value={trial.repairs} format={String} /></td>
									<td class="num"><Metric value={trial.cost_usd} format={usd} /></td>
									<td class="num">
										<Metric value={trial.estimatedCostUsd} format={estimatedUsd} />
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</details>
		{/each}
	</section>
</PageView>

<style>
	.stack-group {
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		margin: 0.75rem 0;
		padding: 0 0.5rem;
	}

	.stack-group > summary {
		cursor: pointer;
		padding: 0.7rem 0.5rem;
		font-weight: 600;
		border-radius: var(--radius-sm);
		transition: background-color 0.15s ease;
	}

	.stack-group > summary:hover {
		background: var(--surface-hover);
	}

	.stack-group[open] {
		background: var(--surface-card);
		padding-bottom: 0.5rem;
	}

	.stack-group[open] > summary {
		border-bottom: 1px solid var(--border);
		margin-bottom: 0.65rem;
		border-radius: 0;
	}

	.stack-name {
		margin-right: 0.75rem;
	}

	.stack-group > summary .sub {
		font-weight: 400;
	}

	th.stack-cell {
		vertical-align: middle;
	}
</style>
