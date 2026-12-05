import { homeBoardData, homeHighlights } from '#lib/server/directories.ts';
import { pageData } from '#lib/server/pages.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	const data = pageData('home');
	return {
		...data,
		highlights: homeHighlights(data.page),
		board: homeBoardData()
	};
};
