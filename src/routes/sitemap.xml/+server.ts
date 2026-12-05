import { loadExport } from '#lib/load-export.ts';
import { modelPaths } from '#lib/models/catalog.ts';
import { DIRECTORY_PATHS } from '#lib/server/directories.ts';
import { absolute } from '#lib/server/pages.ts';
import type { Page } from '#lib/types/export.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

function xml(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

function metaForKind(kind: Page['kind']): { priority: string; changefreq: string } {
	switch (kind) {
		case 'home':
			return { priority: '1.0', changefreq: 'daily' };
		case 'leaderboard':
		case 'compare':
			return { priority: '0.9', changefreq: 'daily' };
		case 'task':
			return { priority: '0.8', changefreq: 'weekly' };
		case 'methodology':
			return { priority: '0.7', changefreq: 'monthly' };
		case 'harness':
		case 'model':
		case 'stack':
			return { priority: '0.7', changefreq: 'weekly' };
		case 'run':
			return { priority: '0.6', changefreq: 'monthly' };
	}
}

export const GET: RequestHandler = () => {
	const site = loadExport();
	const lastmod = site.info.built_at ? `\n    <lastmod>${xml(site.info.built_at)}</lastmod>` : '';
	const pageUrls = site.pages.map((page) => {
		const { priority, changefreq } = metaForKind(page.kind);
		return `  <url>\n    <loc>${xml(absolute(page.path))}</loc>${lastmod}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
	});
	const modelUrls = modelPaths().map((path) => {
		const priority = path === '/models/' ? '0.9' : '0.8';
		return `  <url>\n    <loc>${xml(absolute(path))}</loc>${lastmod}\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
	});
	const directoryUrls = DIRECTORY_PATHS.map(
		(path) =>
			`  <url>\n    <loc>${xml(absolute(path))}</loc>${lastmod}\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`
	);
	const urls = [...pageUrls, ...modelUrls, ...directoryUrls].join('\n');
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
		{ headers: { 'content-type': 'application/xml' } }
	);
};
