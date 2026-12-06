// Build-time data for the model index and profiles. The catalog is local and
// version-controlled; the result summaries read the same export as every other
// page, so a profile shows exactly the trials the rest of the site shows.
import { loadExport } from '../load-export.ts';
import { MODEL_CATALOG, baselineTier, type ModelEntry } from '../models/catalog.ts';
import { summarizeModelResults, type ModelResults } from '../models/results.ts';
import type { Crumb } from '../breadcrumb.ts';
import { absolute, breadcrumbJsonLd } from './pages.ts';

export interface ModelIndexEntry {
	model: ModelEntry;
	results: ModelResults;
}

export function modelIndexData() {
	const site = loadExport();
	const path = '/models/';
	const url = absolute(path);
	const siteUrl = absolute('/');
	const title = 'AI Coding Models: Specs, Pricing & Benchmarks';
	const description =
		'Explore AI coding model profiles with published context windows and baseline API prices. See verified AICSbench results by agent and stack where available.';
	const breadcrumbs: Crumb[] = [{ label: 'Home', path: '/' }, { label: 'Models' }];
	return {
		models: MODEL_CATALOG.map((model) => ({
			model,
			results: summarizeModelResults(model, site.trials)
		})) satisfies ModelIndexEntry[],
		canonical: url,
		ogImage: absolute('/og-image.png'),
		breadcrumbs,
		title,
		description,
		jsonLd: {
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: title,
			description,
			url,
			inLanguage: 'en',
			dateModified: site.info.built_at,
			isPartOf: { '@type': 'WebSite', name: 'AICSbench', url: siteUrl },
			breadcrumb: breadcrumbJsonLd(breadcrumbs, url),
			mainEntity: {
				'@type': 'ItemList',
				numberOfItems: MODEL_CATALOG.length,
				itemListElement: MODEL_CATALOG.map((model, index) => ({
					'@type': 'ListItem',
					position: index + 1,
					name: model.displayName,
					url: absolute(`/models/${model.slug}/`)
				}))
			}
		}
	};
}

export function modelProfileData(model: ModelEntry) {
	const site = loadExport();
	const path = `/models/${model.slug}/`;
	const url = absolute(path);
	const siteUrl = absolute('/');
	const results = summarizeModelResults(model, site.trials);
	const runPaths = new Map(
		site.pages.filter((page) => page.kind === 'run').map((page) => [page.params.run_id, page.path])
	);
	const title = `${model.displayName}: Specs, Pricing & Coding Benchmarks`;
	const description = `Explore ${model.displayName} by ${model.maker}: published context window, baseline API pricing, and verified AI coding benchmark results where available.`;
	const baseline = baselineTier(model);
	const breadcrumbs: Crumb[] = [
		{ label: 'Home', path: '/' },
		{ label: 'Models', path: '/models/' },
		{ label: model.displayName }
	];
	const properties: object[] = [];
	if (model.specifications.contextWindowTokens !== null) {
		properties.push({
			'@type': 'PropertyValue',
			name: 'Context window',
			value: model.specifications.contextWindowTokens,
			unitText: 'tokens'
		});
	}
	if (baseline.inputUsdPerMillion !== null) {
		properties.push({
			'@type': 'PropertyValue',
			name: 'Input price per 1M tokens',
			description: baseline.label,
			value: baseline.inputUsdPerMillion,
			unitText: 'USD'
		});
	}
	if (baseline.outputUsdPerMillion !== null) {
		properties.push({
			'@type': 'PropertyValue',
			name: 'Output price per 1M tokens',
			description: baseline.label,
			value: baseline.outputUsdPerMillion,
			unitText: 'USD'
		});
	}
	return {
		model,
		results,
		runPaths,
		canonical: url,
		ogImage: absolute('/og-image.png'),
		breadcrumbs,
		title,
		description,
		jsonLd: {
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: title,
			description,
			url,
			inLanguage: 'en',
			dateModified: site.info.built_at,
			about: {
				'@type': 'Product',
				name: model.displayName,
				identifier: model.canonicalId,
				additionalProperty: properties
			},
			isPartOf: { '@type': 'WebSite', name: 'AICSbench', url: siteUrl },
			breadcrumb: breadcrumbJsonLd(breadcrumbs, url)
		}
	};
}
