import type { Cookies } from '@sveltejs/kit';
import { getSource } from '$lib/server/datasource';
import { createSupabase } from '$lib/server/supabase';
import type { EventItem } from '$lib/types';
import { isPubliclyVisible } from '$lib/utils/event-status';

export { cityFacets, stateOf } from '$lib/utils/location-facets';

/**
 * Server-only reads used by the crawlable public pages.
 *
 * These deliberately do **not** go through `/api/events`: a crawler that has to
 * execute JavaScript to discover the catalogue sees nothing, and a social
 * preview agent stops at the first byte. Reading the datasource directly means
 * the landing page, the sitemap and the event pages all ship fully rendered
 * links and structured data in the initial HTML.
 */

const CATALOGUE_LIMIT = 200;

export async function publicEvents(
	cookies: Cookies,
	filters: { limit?: number } = {}
): Promise<EventItem[]> {
	try {
		const events = await getSource(createSupabase(cookies)).listEvents({
			limit: filters.limit ?? CATALOGUE_LIMIT
		});
		return events.filter((event) => isPubliclyVisible(event));
	} catch {
		return [];
	}
}
