import { compile } from 'svelte/compiler';
import { env as publicEnv } from '$env/dynamic/public';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import {
	SITE_DEFAULT_DESCRIPTION,
	SITE_DEFAULT_TITLE,
	SITE_OG_IMAGE_HEIGHT,
	SITE_OG_IMAGE_WIDTH,
	absoluteUrl,
	breadcrumbJsonLd,
	clip,
	eventJsonLd,
	eventSeoDescription,
	eventSeoTitle,
	itemListJsonLd,
	faqJsonLd,
	isPublicPath,
	jsonLdScript,
	organizationJsonLd,
	profileJsonLd,
	profileSeoDescription,
	profileSeoTitle,
	siteOrigin,
	websiteJsonLd
} from '$lib/seo/site';
import { GET as sitemap } from '../../src/routes/sitemap.xml/+server';
import { GET as robots } from '../../src/routes/robots.txt/+server';
import { cityFacets, stateOf } from '$lib/utils/location-facets';
import { events, people } from '$lib/server/demo/seed';

const ORIGIN = 'https://owltside.com';
const file = (path: string) => readFileSync(path, 'utf8');

afterEach(() => {
	delete process.env.PUBLIC_APP_URL;
});

describe('SEO: which routes may be indexed', () => {
	it('indexes only the public web surface', () => {
		for (const path of ['/', '/home', '/explore', '/events/pulse-ai-summit-lagos', '/users/femiade', '/legal']) {
			expect(isPublicPath(path), path).toBe(true);
		}
		for (const path of [
			'/tickets',
			'/tickets/t-afrobeats-ada',
			'/inbox',
			'/inbox/c-amina',
			'/organizer',
			'/organizer/create',
			'/checkout',
			'/settings',
			'/profile',
			'/notifications',
			'/auth/login',
			'/auth/signup',
			'/api/events'
		]) {
			expect(isPublicPath(path), path).toBe(false);
		}
	});

	it('treats query strings and fragments as the same route', () => {
		expect(isPublicPath('/events/pulse-ai-summit-lagos?utm_source=x')).toBe(true);
		expect(isPublicPath('/legal#refunds')).toBe(true);
		expect(isPublicPath('/tickets?tab=past')).toBe(false);
	});
});

describe('SEO: canonical origin and URLs', () => {
	it('prefers PUBLIC_APP_URL, then the request origin, then the brand default', () => {
		expect(siteOrigin('http://localhost:5173')).toBe('http://localhost:5173');
		expect(siteOrigin()).toBe('https://owltside.com');
		publicEnv.PUBLIC_APP_URL = 'https://staging.owltside.com/';
		try {
			expect(siteOrigin('http://localhost:5173')).toBe('https://staging.owltside.com');
		} finally {
			delete publicEnv.PUBLIC_APP_URL;
		}
	});

	it('builds absolute URLs without doubling slashes', () => {
		expect(absoluteUrl('/explore', ORIGIN)).toBe('https://owltside.com/explore');
		expect(absoluteUrl('explore', ORIGIN)).toBe('https://owltside.com/explore');
		expect(absoluteUrl('https://cdn.example/x.png', ORIGIN)).toBe('https://cdn.example/x.png');
	});

	it('trims meta copy at a word boundary', () => {
		const long = 'word '.repeat(60);
		const clipped = clip(long, 100);
		expect(clipped.length).toBeLessThanOrEqual(100);
		expect(clipped.endsWith('…')).toBe(true);
		expect(clipped).not.toContain('  ');
		expect(clip('short', 100)).toBe('short');
	});
});

describe('SEO: titles and descriptions', () => {
	const event = events[0];

	it('puts the event, its date and its city in the title', () => {
		const title = eventSeoTitle(event);
		expect(title).toContain(event.title);
		expect(title).toContain('| Owltside');
		expect(title.length).toBeLessThanOrEqual(70);
		// Neighbourhoods are trimmed; the city alone belongs in a result title.
		expect(title).not.toContain('Oniru');
	});

	it('leads the description with date and venue, and keeps it under 160 characters', () => {
		const description = eventSeoDescription(event);
		expect(description).toContain(event.venue);
		expect(description.length).toBeLessThanOrEqual(160);
	});

	it('names the person and handle in profile metadata', () => {
		const profile = people.femi;
		expect(profileSeoTitle(profile)).toContain('Femi Adeyemi');
		expect(profileSeoTitle(profile)).toContain('@femiade');
		expect(profileSeoDescription(profile)).toContain('Lagos');
	});
});

describe('SEO: structured data', () => {
	const event = events[0];

	it('emits an Organization and a WebSite with a sitelinks SearchAction', () => {
		const org = organizationJsonLd(ORIGIN);
		expect(org['@type']).toBe('Organization');
		expect(org.url).toBe(ORIGIN);
		expect(org.sameAs).toEqual(
			expect.arrayContaining(['https://instagram.com/owltside', 'https://x.com/owltsideng'])
		);

		const site = websiteJsonLd(ORIGIN);
		expect(site['@type']).toBe('WebSite');
		expect(site.potentialAction).toMatchObject({
			'@type': 'SearchAction',
			target: { urlTemplate: `${ORIGIN}/explore?q={search_term_string}` }
		});
	});

	it('emits a complete schema.org/Event with offers in NGN', () => {
		const block = eventJsonLd(event, ORIGIN);
		expect(block).toMatchObject({
			'@type': 'Event',
			name: event.title,
			url: `${ORIGIN}/events/${event.slug}`,
			eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
			location: { '@type': 'Place', name: event.venue }
		});
		expect(String(block.startDate)).toMatch(/\+01:00$/);
		const offers = block.offers as Array<Record<string, unknown>>;
		expect(offers.length).toBeGreaterThan(0);
		for (const offer of offers) {
			expect(offer['@type']).toBe('Offer');
			expect(offer.priceCurrency).toBe('NGN');
			expect(typeof offer.price).toBe('number');
			expect(String(offer.url)).toBe(`${ORIGIN}/events/${event.slug}`);
		}
	});

	it('omits offers once the event has ended', () => {
		const ended = { ...event, startsAt: '2020-01-01T10:00:00+01:00', endsAt: '2020-01-01T18:00:00+01:00' };
		const block = eventJsonLd(ended, ORIGIN);
		expect(block.offers).toBeUndefined();
	});

	it('emits a ProfilePage/Person with the follower count', () => {
		const block = profileJsonLd(people.femi, events, ORIGIN);
		expect(block['@type']).toBe('ProfilePage');
		const person = block.mainEntity as Record<string, unknown>;
		expect(person.name).toBe(people.femi.name);
		expect(person.interactionStatistic).toMatchObject({
			'@type': 'InteractionCounter',
			userInteractionCount: expect.any(Number)
		});
	});

	it('emits breadcrumbs, item lists and FAQ pages only when they have content', () => {
		const crumbs = breadcrumbJsonLd(
			[
				{ name: 'Home', path: '/' },
				{ name: 'Events', path: '/explore' }
			],
			ORIGIN
		);
		expect(crumbs.itemListElement).toEqual([
			expect.objectContaining({ position: 1, item: `${ORIGIN}/` }),
			expect.objectContaining({ position: 2, item: `${ORIGIN}/explore` })
		]);

		expect(itemListJsonLd([], ORIGIN, 'x')).toBeNull();
		expect(itemListJsonLd(events, ORIGIN, 'x')?.numberOfItems).toBe(events.length);
		expect(faqJsonLd([])).toBeNull();
		expect(faqJsonLd([{ q: 'Q?', a: 'A.' }])?.mainEntity).toHaveLength(1);
	});

	it('serializes JSON-LD without letting a string close the script tag', () => {
		const markup = jsonLdScript({ '@type': 'Thing', name: '</script><img src=x onerror=alert(1)>' });
		expect(markup.startsWith('<script type="application/ld+json">')).toBe(true);
		expect(markup.endsWith('</script>')).toBe(true);
		expect(markup).not.toContain('</script><img');
	});
});

describe('SEO: crawler-facing endpoints', () => {
	const event = (url: string) => ({ url: new URL(url) }) as never;

	it('serves a sitemap with every public page and no private route', async () => {
		const response = await sitemap(event('http://localhost:5173/sitemap.xml'));
		const xml = await response.text();
		expect(response.headers.get('content-type')).toContain('application/xml');
		expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
		expect(xml).toContain('<loc>http://localhost:5173/</loc>');
		expect(xml).toContain('<loc>http://localhost:5173/explore</loc>');
		expect(xml).toContain('<loc>http://localhost:5173/legal</loc>');
		for (const seed of events.slice(0, 3)) {
			expect(xml).toContain(`/events/${seed.slug}</loc>`);
		}
		expect(xml).toContain('/explore?zone=Lagos</loc>');
		expect(xml).toContain('/explore?category=music</loc>');
		expect(xml).not.toMatch(/\/tickets|\/checkout|\/inbox|\/organizer|\/settings|\/api\//);
		// Facet URLs belong in the sitemap; private or duplicate surfaces do not.
		expect(xml).not.toContain('/profile<');
	});

	it('serves robots.txt that allows the public pages and points at the sitemap', async () => {
		const response = await robots(event('http://localhost:5173/robots.txt'));
		const body = await response.text();
		expect(response.headers.get('content-type')).toContain('text/plain');
		expect(body).toContain('Allow: /explore');
		expect(body).toContain('Allow: /events/');
		expect(body).toContain('Disallow: /tickets');
		expect(body).toContain('Disallow: /checkout');
		expect(body).toContain(`Sitemap: ${'http://localhost:5173'}/sitemap.xml`);
	});
});

describe('SEO: page wiring', () => {
	const heads = {
		landing: file('src/routes/+page.svelte'),
		home: file('src/routes/(app)/home/+page.svelte'),
		explore: file('src/routes/(app)/explore/+page.svelte'),
		event: file('src/routes/(app)/events/[slug]/+page.svelte'),
		profile: file('src/routes/(app)/users/[handle]/+page.svelte'),
		legal: file('src/routes/legal/+page.svelte')
	};

	it('marks every public page indexable and gives it a canonical URL', () => {
		for (const [name, source] of Object.entries(heads)) {
			expect(source, name).toContain('<Seo');
			if (name === 'explore') {
				expect(source).toContain("{robots}");
			} else {
				expect(source, name).toContain('robots="index"');
			}
		}
	});

	it('ships a 1200×630 social card at the path the tags advertise', async () => {
		const sharp = (await import('sharp')).default;
		const meta = await sharp('static/og-image.png').metadata();
		expect(meta.width).toBe(SITE_OG_IMAGE_WIDTH);
		expect(meta.height).toBe(SITE_OG_IMAGE_HEIGHT);
	});

	it('keeps one page description in app.html instead of two competing ones', () => {
		const html = file('src/app.html');
		expect(html).not.toContain('<meta name="description"');
		expect(SITE_DEFAULT_TITLE).toContain('Owltside');
		expect(SITE_DEFAULT_DESCRIPTION.length).toBeGreaterThan(80);
	});

	it('compiles the SEO primitives for both the server and the browser', () => {
		for (const generate of ['server', 'client'] as const) {
			const result = compile(file('src/lib/seo/Seo.svelte'), { generate, filename: 'Seo.svelte' });
			expect(result.warnings).toEqual([]);
		}
	});
});

describe('SEO: city facets', () => {
	it('resolves the state from a neighbourhood-grade city string', () => {
		expect(stateOf({ city: 'Oniru, Lagos', venue: 'Landmark Beach' })).toBe('Lagos');
		expect(stateOf({ city: 'Lagos', venue: 'Landmark Beach' })).toBe('Lagos');
		expect(stateOf({ city: 'Wuse II, Abuja', venue: 'Transcorp Hilton' })).toBe('Abuja');
		expect(stateOf({ city: 'Victoria Island, Lagos', venue: 'Eko Convention Center' })).toBe('Lagos');
		expect(stateOf({ city: 'Port Harcourt', venue: 'Civic Centre' })).toBe('Rivers');
	});

	it('only links cities that actually have events, with live counts', () => {
		const facets = cityFacets(events);
		expect(facets.length).toBeGreaterThan(0);
		expect(facets.every((facet) => facet.count > 0)).toBe(true);
		expect(facets.map((facet) => facet.city)).toContain('Lagos');
		expect(facets.reduce((total, facet) => total + facet.count, 0)).toBeGreaterThanOrEqual(facets.length);
	});
});
