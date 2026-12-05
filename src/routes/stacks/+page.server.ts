import { stackDirectoryData } from '#lib/server/directories.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => stackDirectoryData();
