import { redirect } from '@sveltejs/kit';
import { publicEvents } from '$lib/server/seo-data';
import { cityFacets } from '$lib/utils/location-facets';
import { siteOrigin } from '$lib/seo/site';
import type { PageServerLoad } from './$types';

/**
 * The landing page is server-rendered so search engines, link previews and
 * first-paint visitors all get the real catalogue instead of an empty shell.
 *
 * Auth returns still win: Supabase may fall back to the Site URL when a
 * redirect URL is not allowlisted, so a same-origin PKCE return is forwarded
 * to the callback before anything else happens.
 */
export const load: PageServerLoad = async ({ url, cookies }) => {
	if (['code', 'token_hash', 'error', 'error_description'].some((key) => url.searchParams.has(key))) {
		const params = new URLSearchParams();
		for (const key of ['code', 'token_hash', 'type', 'error', 'error_description']) {
			const value = url.searchParams.get(key);
			if (value) params.set(key, value);
		}
		redirect(303, `/auth/callback?${params}`);
	}

	const events = await publicEvents(cookies, { limit: 24 });
	const upcoming = [...events].sort(
		(a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)
	);
	const featured = upcoming.find((event) => event.featured) ?? upcoming[0] ?? null;

	return {
		origin: siteOrigin(url.origin),
		upcoming: upcoming.slice(0, 9),
		featured,
		cities: cityFacets(events)
	};
};
