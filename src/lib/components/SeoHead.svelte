<script lang="ts" module>
	/**
	 * JSON for an inline <script>: JSON.stringify, then every <, > and & as a Unicode
	 * escape (not an HTML entity), so no value can close the script element.
	 */
	export function scriptJson(value: unknown): string {
		return JSON.stringify(value)
			.replaceAll('<', '\\u003c')
			.replaceAll('>', '\\u003e')
			.replaceAll('&', '\\u0026');
	}
</script>

<script lang="ts">
	let {
		title,
		description,
		canonical,
		jsonLd,
		ogImage
	}: {
		title: string;
		description: string;
		canonical: string;
		jsonLd: object;
		ogImage?: string;
	} = $props();

	const script = $derived(`<script type="application/ld+json">${scriptJson(jsonLd)}</` + 'script>');
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content="index, follow" />
	<link rel="canonical" href={canonical} />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="en_US" />
	<meta property="og:site_name" content="AICSbench" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	{#if ogImage}
		<meta property="og:image" content={ogImage} />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={title} />
	{/if}
	<meta name="twitter:card" content={ogImage ? 'summary_large_image' : 'summary'} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	{#if ogImage}
		<meta name="twitter:image" content={ogImage} />
		<meta name="twitter:image:alt" content={title} />
	{/if}
	<!-- The only {@html} in the app: scriptJson() escapes <, > and &, so values cannot leave the script. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- reviewed: JSON-LD serialized by scriptJson() -->
	{@html script}
</svelte:head>
