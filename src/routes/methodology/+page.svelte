<script lang="ts">
	import Link from '#lib/components/Link.svelte';
	import PageView from '#lib/components/PageView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageView {data}>
	<div class="prose">
		<h2>How trials run</h2>
		<p>
			A <strong>run</strong> gives one task to one or more agent packages. Each
			<strong>trial</strong> starts the agent (the <strong>harness</strong>, such as Claude Code,
			Codex or OpenCode, with a <strong>model</strong>) in a fresh workspace on one
			<strong>stack</strong> (a language and framework). When the agent stops, the task's fixed acceptance
			suite runs against its work. A trial passes when the suite passes.
		</p>

		<h2>What each number means</h2>
		<dl class="facts">
			<dt>Success rate</dt>
			<dd>Passed trials divided by all trials in the group.</dd>
			<dt>Mean agent time ± SD</dt>
			<dd>
				Mean and standard deviation of the agent's own execution time over the timed passed trials.
				Leaderboards are ordered by it, lowest first.
			</dd>
			<dt>Cache hit</dt>
			<dd>
				Cached input tokens divided by input tokens, each summed over the trials that reported both
				counts, so a long trial weighs more than a short one. The benchmark records every harness's
				input as all input tokens, of which some were cached, so every harness shares the same
				denominator. What counts as cached still varies: it is what the harness reports, and some
				include cache writes as well as cache reads, so compare shares across harnesses with care. A
				trial with no counts, zero input, or more cached than input tokens is left out.
			</dd>
			<dt>Repairs</dt>
			<dd>
				Repair iterations are the extra attempts a harness made after failing the acceptance tests,
				up to the trial's repair budget. The summary shows the mean over trials that recorded a
				count. Zero means the first attempt was final, and a run with no repair budget always
				records zero.
			</dd>
			<dt>Mean cost</dt>
			<dd>Mean reported cost in US dollars over the trials that reported one.</dd>
			<dt>Security</dt>
			<dd>
				Mean security score (0–100, grade A–F) over non-rate-limited trials with a recorded security
				evaluation, combining runtime exploit tests (DAST) and static analysis (SAST).
			</dd>
			<dt>Trials</dt>
			<dd>How many trials the group holds.</dd>
			<dt>Low confidence</dt>
			<dd>The group has fewer than 3 trials. It is shown, but treat it with care.</dd>
			<dt>Unavailable</dt>
			<dd>
				The agent did not report the metric. It is never shown as zero, and it never counts as zero
				in a mean.
			</dd>
		</dl>

		<h2 id="prices-and-estimates">Prices and estimates</h2>
		<p>
			The website estimates API cost from the input, cache-read and output rates in
			<Link path="/models/">model profiles</Link>, which show each baseline's provider, tier, source
			and date checked. This answers what the recorded tokens would cost at the listed baseline, not
			what the trial was billed. The estimate uses the model recorded in the export, which may
			reflect the requested model rather than a confirmed served model. Trial totals do not reveal
			per-request context tiers, discounts or surcharges.
		</p>
		<p>
			Estimates are unavailable when required token counts or an applicable rate are missing, when
			the harness's token accounting is unsupported, or when an explicit gateway has no matching
			rate. A mean excludes unavailable estimates and shows how many trials were priced.
		</p>
		<p>
			CLI reports and exports may show a separate <code>estimated_api_cost_usd</code>. That estimate
			uses a dated OpenRouter base-rate snapshot (prompt, completion and cache-read rates) as a
			fixed comparison baseline and can differ from the website. Neither estimate is mixed with
			reported cost.
		</p>

		<h2 id="security-score">Security score</h2>
		<p>
			After acceptance tests finish (outside the agent timer), AICSbench computes a 0–100 security
			score (graded A–F) from two independent pillars without changing a trial's pass/fail status:
		</p>
		<ul>
			<li>
				<strong>Runtime DAST (70%):</strong> parses acceptance JUnit exploit tests named
				<code>test_sec_&lt;tier&gt;_cwe&lt;id&gt;_*</code> with balanced per-CWE weights so parametrized
				payloads carry one category weight.
			</li>
			<li>
				<strong>Static SAST (30%):</strong> scans the trial's production git diff read-only inside
				an offline, pinned Opengrep container (excluding agent-written test files such as
				<code>tests/</code>, <code>test_*.py</code>, <code>*_test.go</code>, and
				<code>*.spec.*</code>) using the <code>high-precision</code> profile and bundled baseline rules,
				deduplicating overlapping rules per file, line and CWE family.
			</li>
		</ul>
		<p>
			If the generated application fails to start (0 functional tests pass), the combined score is
			gated to <code>0/100 [F]</code>. Otherwise, raw pillar scores are blended first and a
			graduated severity penalty applies once at the end (<code>&minus;6</code> per critical and
			<code>&minus;2</code> per high failure across DAST and SAST, capped at <code>&minus;30</code>)
			rather than a hard ceiling, so scores separate cleanly across 0–100 while Critical/High counts
			(<code>C</code>/<code>H</code>) and raw scores remain transparently visible.
		</p>

		<h2>Comparability</h2>
		<p>
			Results are only compared when they share the task and task version, tooling mode, auth mode,
			repair budget, parallelism and acceptance suite. Each leaderboard lists the values it holds
			fixed. When a comparison would mix another dimension, the page splits the leaderboard ("per
			stack", "per harness + model") or shows why it was not compared instead of a table. A harness
			+ model leaderboard ranks whole packages, so its rows can use different providers.
		</p>

		<h2>Providers and gateways</h2>
		<p>
			Every trial records the provider it ran against: the harness's vendor, the model's provider,
			or the gateway's slug. A harness comparison needs one recorded provider, so a direct Codex run
			is never ranked against a Claude Code run through OpenRouter. A harness + model row may differ
			from the next row, but one row never pools a direct run and a gateway run of the same harness
			and model. Trials recorded before provider tracking show
			<span class="unavailable">provider not recorded</span> and are excluded from harness comparisons;
			the compare page has a provider filter.
		</p>
		<p>
			Gateway runs include the gateway's latency in agent time, and a gateway may route or quantize
			a model differently from its vendor. Treat those results as comparable only within the same
			provider.
		</p>

		<h2>Verified and community results</h2>
		<p>
			Anyone can submit a run as a pull request to
			<a href="https://github.com/aicsbench/data">aicsbench/data</a>. A run is
			<span class="badge verified">verified</span> when a maintainer lists it. Default rankings show
			verified runs only; other runs appear separately as
			<span class="badge community">community results</span>.
		</p>

		<h2>Data</h2>
		<p>
			Every number on this site comes from the <code>aicsbench site export</code>; the site does not
			compute any. Download <Link path="/data/trials.json">every trial</Link>, published under CC BY
			4.0.
		</p>
	</div>
</PageView>
