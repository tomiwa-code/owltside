import { publicEvents } from '$lib/server/seo-data';
import { cityFacets } from '$lib/utils/location-facets';
import { SITE_NAV_LINKS, siteOrigin } from '$lib/seo/site';
import type { RequestHandler } from './$types';

/**
 * XML sitemap for the public web app.
 *
 * Listed: the landing page, the event feed, explore, legal, every published
 * event and every organizer/profile that actually has a public page.
 * Excluded: auth, wallet, checkout, inbox, organizer console, settings,
 * notifications and every API route — those are private app surface.
 */
const CATEGORIES = ['music', 'tech', 'nightlife', 'conferences', 'workshops', 'food', 'design'] as const;

const CACHE_CONTROL = 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400';

const xmlEscape = (value: string) =>
	value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');

interface Entry {
	loc: string;
	lastmod?: string;
	changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';
	priority?: string;
}

function render(entries: Entry[]): string {
	const urls = entries
		.map(
			(entry) => `\t<url>
\t\t<loc>${xmlEscape(entry.loc)}</loc>${
				entry.lastmod ? `\n\t\t<lastmod>${entry.lastmod}</lastmod>` : ''
			}${entry.changefreq ? `\n\t\t<changefreq>${entry.changefreq}</changefreq>` : ''}${
				entry.priority ? `\n\t\t<priority>${entry.priority}</priority>` : ''
			}
\t</url>`
		)
		.join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export const GET: RequestHandler = async ({ url, cookies }) => {
	const origin = siteOrigin(url.origin);
	const events = await publicEvents(cookies, { limit: 200 });

	const entries: Entry[] = [
		{ loc: `${origin}/`, changefreq: 'daily', priority: '1.0' },
		{ loc: `${origin}/home`, changefreq: 'hourly', priority: '0.9' },
		{ loc: `${origin}/explore`, changefreq: 'hourly', priority: '0.9' },
		{ loc: `${origin}/legal`, changefreq: 'monthly', priority: '0.3' }
	];

	for (const event of events) {
		entries.push({
			loc: `${origin}/events/${event.slug}`,
			changefreq: 'daily',
			priority: '0.8'
		});
	}

	const organizers = new Map<string, string>();
	for (const event of events) {
		if (event.organizer?.handle) organizers.set(event.organizer.handle, event.organizer.id);
	}
	for (const handle of organizers.keys()) {
		entries.push({
			loc: `${origin}/users/${handle}`,
			changefreq: 'weekly',
			priority: '0.6'
		});
	}

	// City and category landing pages: real filtered views with their own copy,
	// so they are indexable and self-canonical (see the explore route). Only
	// facets that currently have events are listed — no empty pages in the index.
	for (const facet of cityFacets(events)) {
		entries.push({
			loc: `${origin}/explore?zone=${encodeURIComponent(facet.city)}`,
			changefreq: 'daily',
			priority: '0.7'
		});
	}
	for (const category of CATEGORIES) {
		entries.push({ loc: `${origin}/explore?category=${category}`, changefreq: 'daily', priority: '0.6' });
	}

	// Discovery rows for the footer/sitemap link graph — kept in one place so
	// the two never disagree about which public URLs exist.
	for (const link of SITE_NAV_LINKS) {
		const loc = `${origin}${link.href}`;
		if (entries.some((entry) => entry.loc === loc)) continue;
		entries.push({ loc, changefreq: 'weekly', priority: '0.5' });
	}

	return new Response(render(entries), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': CACHE_CONTROL
		}
	});
};
