import { navMenuData } from '#lib/server/directories.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({
	navMenu: navMenuData()
});
