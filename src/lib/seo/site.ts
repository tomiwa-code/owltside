import { env as publicEnv } from '$env/dynamic/public';
import type { EventItem, Profile } from '$lib/types';
import { hasEventEnded } from '$lib/utils/event-status';

/**
 * Single source of truth for how Owltside presents itself to search engines.
 *
 * Everything here is deliberately pure: the page components and the sitemap /
 * robots endpoints all derive titles, descriptions and structured data from
 * these helpers, so the canonical URL, the Open Graph card and the JSON-LD
 * block can never drift apart.
 */

export const SITE_NAME = 'Owltside';
export const SITE_TAGLINE = 'Everything happening around you.';
/** Used only when nothing better (env or the incoming request) is available. */
export const SITE_FALLBACK_ORIGIN = 'https://owltside.com';

export const SITE_DEFAULT_TITLE = 'Owltside — Event Tickets & QR Gate Passes in Nigeria';
export const SITE_DEFAULT_DESCRIPTION =
	'Discover events in Lagos, Abuja and across Nigeria, buy tickets in NGN, and walk in with a rotating QR gate pass. Organizers publish, sell and settle payouts on Owltside.';

export const SITE_OG_IMAGE = '/og-image.png';
export const SITE_OG_IMAGE_WIDTH = 1200;
export const SITE_OG_IMAGE_HEIGHT = 630;

/** Official profiles, mirrored from the in-app SocialLinks component. */
export const SITE_SOCIAL_PROFILES = [
	'https://instagram.com/owltside',
	'https://x.com/owltsideng',
	'https://tiktok.com/@owltsideng'
];

export const SITE_LOGO = '/owl-icon.png';
export const SITE_SUPPORT_EMAIL = 'support@owltside.com';
export const SITE_SUPPORT_PHONE = '+2349071401036';

/** The crawlable, indexable surface of the public web app. */
export const PUBLIC_ROUTE_PATTERNS: RegExp[] = [
	/^\/$/,
	/^\/home\/?$/,
	/^\/explore\/?$/,
	/^\/events\/[^/]+\/?$/,
	/^\/users\/[^/]+\/?$/,
	/^\/legal\/?$/
];

/**
 * True for the small set of routes that may appear in search results.
 * Everything else (auth, wallet, inbox, organizer console, checkout, settings,
 * API endpoints) is private app surface and is explicitly kept out of the index.
 */
export function isPublicPath(pathname: string): boolean {
	const path = pathname.split('?')[0].split('#')[0] || '/';
	return PUBLIC_ROUTE_PATTERNS.some((pattern) => pattern.test(path));
}

/**
 * The canonical origin for absolute URLs: an explicit PUBLIC_APP_URL wins
 * (preview deploys, custom domains), otherwise the request's own origin.
 */
export function siteOrigin(requestOrigin?: string): string {
	const configured = (publicEnv.PUBLIC_APP_URL ?? '').trim();
	if (configured) {
		try {
			const url = new URL(configured);
			if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin;
		} catch {
			/* fall through to the request origin */
		}
	}
	if (requestOrigin) {
		try {
			return new URL(requestOrigin).origin;
		} catch {
			/* fall through to the brand default */
		}
	}
	return SITE_FALLBACK_ORIGIN;
}

export function absoluteUrl(path: string, origin: string): string {
	if (/^https?:\/\//i.test(path)) return path;
	const clean = path.startsWith('/') ? path : `/${path}`;
	return `${origin.replace(/\/$/, '')}${clean}`;
}

/** Collapse whitespace and cut at a word boundary so meta text stays on one line. */
export function clip(text: string, max = 160): string {
	const collapsed = (text ?? '').replace(/\s+/g, ' ').trim();
	if (collapsed.length <= max) return collapsed;
	const slice = collapsed.slice(0, max - 1);
	const boundary = slice.lastIndexOf(' ');
	const cut = boundary > Math.floor(max * 0.6) ? slice.slice(0, boundary) : slice;
	return `${cut.replace(/[\s.,;:–—-]+$/, '')}…`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** WAT (UTC+1, no DST) date label, e.g. "Sat 14 Mar 2026". */
export function watDateLabel(iso: string | undefined | null): string {
	if (!iso) return '';
	const ms = Date.parse(iso);
	if (Number.isNaN(ms)) return '';
	const wat = new Date(ms + 60 * 60 * 1000);
	const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wat.getUTCDay()];
	return `${weekday} ${wat.getUTCDate()} ${MONTHS[wat.getUTCMonth()]} ${wat.getUTCFullYear()}`;
}

/** ISO-8601 with the fixed WAT offset, which is what schema.org wants for startDate. */
function watIso(iso: string): string {
	const ms = Date.parse(iso);
	if (Number.isNaN(ms)) return iso;
	return new Date(ms + 60 * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, '+01:00');
}

export function eventSeoTitle(event: Pick<EventItem, 'title' | 'city' | 'startsAt'>): string {
	// The title tag is the single strongest on-page signal, so the event name
	// leads. The date/city context follows while it fits (~65 chars is what a
	// result shows); the brand suffix is only dropped when it does not.
	const date = watDateLabel(event.startsAt);
	const place = event.city ? `in ${event.city.split(',')[0].trim()}` : '';
	const context = [date, place].filter(Boolean).join(' ');
	const withContext = context ? `${event.title} — ${context}` : event.title;
	const branded = `${withContext} | ${SITE_NAME}`;
	return branded.length <= 70 ? branded : clip(withContext, 68);
}

export function eventSeoDescription(
	event: Pick<EventItem, 'title' | 'description' | 'venue' | 'city' | 'startsAt'>
): string {
	const date = watDateLabel(event.startsAt);
	const where = [event.venue, event.city].filter(Boolean).join(', ');
	const lead = [date, where].filter(Boolean).join(' · ');
	const body = (event.description ?? '').replace(/\s+/g, ' ').trim();
	return clip(body ? `${lead}: ${body}` : `${event.title}${lead ? ` — ${lead}` : ''}. Tickets on Owltside.`, 158);
}

export function profileSeoTitle(profile: Pick<Profile, 'name' | 'handle'>): string {
	return `${profile.name} (@${profile.handle}) — events & tickets | ${SITE_NAME}`;
}

export function profileSeoDescription(
	profile: Pick<Profile, 'name' | 'handle' | 'bio' | 'city'>
): string {
	const bio = (profile.bio ?? '').trim();
	const where = profile.city ? ` in ${profile.city}` : '';
	if (bio) return clip(`${profile.name} (@${profile.handle})${where} on Owltside. ${bio}`, 158);
	return clip(
		`${profile.name} (@${profile.handle})${where} on Owltside — see the events they host or speak at, follow their profile and get tickets.`,
		158
	);
}

/** Rows of the internal link table both the footer and the sitemap reuse. */
export const SITE_NAV_LINKS = [
	{ label: 'Explore events', href: '/explore', description: 'Search every published event in Nigeria' },
	{ label: 'Event feed', href: '/home', description: 'What is happening around you right now' },
	{ label: 'Legal & policies', href: '/legal', description: 'Refunds, terms, privacy and organizer agreement' }
] as const;

/* ───────────────────────────── structured data ───────────────────────────── */

export type JsonLd = Record<string, unknown>;

export function organizationJsonLd(origin: string): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'Organization',
		'@id': `${origin}/#organization`,
		name: SITE_NAME,
		legalName: 'Owltside',
		url: origin,
		logo: {
			'@type': 'ImageObject',
			url: absoluteUrl(SITE_LOGO, origin),
			width: 512,
			height: 512
		},
		image: absoluteUrl(SITE_OG_IMAGE, origin),
		description: SITE_DEFAULT_DESCRIPTION,
		slogan: SITE_TAGLINE,
		sameAs: SITE_SOCIAL_PROFILES,
		areaServed: { '@type': 'Country', name: 'Nigeria' },
		contactPoint: [
			{
				'@type': 'ContactPoint',
				contactType: 'customer support',
				email: SITE_SUPPORT_EMAIL,
				telephone: SITE_SUPPORT_PHONE,
				url: absoluteUrl('/legal', origin),
				availableLanguage: ['en', 'en-NG']
			}
		]
	};
}

/** WebSite + SearchAction: this is what invites a sitelinks search box. */
export function websiteJsonLd(origin: string): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		'@id': `${origin}/#website`,
		name: SITE_NAME,
		alternateName: ['Owltside Nigeria', 'Owltside Events'],
		url: origin,
		description: SITE_DEFAULT_DESCRIPTION,
		inLanguage: 'en-NG',
		publisher: { '@id': `${origin}/#organization` },
		potentialAction: {
			'@type': 'SearchAction',
			target: {
				'@type': 'EntryPoint',
				urlTemplate: `${origin}/explore?q={search_term_string}`
			},
			'query-input': 'required name=search_term_string'
		}
	};
}

export function breadcrumbJsonLd(
	items: Array<{ name: string; path: string }>,
	origin: string
): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: absoluteUrl(item.path, origin)
		}))
	};
}

export function faqJsonLd(faqs: Array<{ q: string; a: string }>): JsonLd | null {
	if (!faqs.length) return null;
	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faqs.map((faq) => ({
			'@type': 'Question',
			name: faq.q,
			acceptedAnswer: { '@type': 'Answer', text: faq.a }
		}))
	};
}

function eventPosterUrl(event: EventItem, origin: string): string {
	const src = event.cover?.src;
	return src ? absoluteUrl(src, origin) : absoluteUrl(SITE_OG_IMAGE, origin);
}

/**
 * schema.org/Event. Google's event rich result needs name, startDate,
 * location and (for paid tickets) an offers block — all of it is real data
 * from the event payload, never invented.
 */
export function eventJsonLd(event: EventItem, origin: string, now = Date.now()): JsonLd {
	const url = absoluteUrl(`/events/${event.slug}`, origin);
	const ended = hasEventEnded(event, now);
	const tiers = [...(event.tiers ?? [])].sort((a, b) => a.price - b.price);
	const paid = tiers.filter((tier) => tier.price > 0);
	const free = tiers.some((tier) => tier.price === 0);
	const locations: JsonLd = {
		'@type': 'Place',
		name: event.venue,
		address: {
			'@type': 'PostalAddress',
			streetAddress: event.venue,
			addressLocality: event.city,
			addressCountry: 'NG'
		},
		...(event.online ? { url } : {})
	};

	const block: JsonLd = {
		'@context': 'https://schema.org',
		'@type': 'Event',
		'@id': `${url}#event`,
		name: event.title,
		description: clip(event.description ?? event.title, 320),
		url,
		startDate: watIso(event.startsAt),
		// Owltside does not cancel listings; a past event stays a valid scheduled
		// event whose ticket availability simply drops out (see the offers guard).
		eventStatus: 'https://schema.org/EventScheduled',
		eventAttendanceMode: event.online
			? 'https://schema.org/OnlineEventAttendanceMode'
			: 'https://schema.org/OfflineEventAttendanceMode',
		location: locations,
		image: [eventPosterUrl(event, origin)],
		isAccessibleForFree: free,
		inLanguage: 'en-NG',
		keywords: [...(event.tags ?? []), event.category].filter(Boolean).join(', '),
		organizer: {
			'@type': 'Organization',
			name: event.organizer?.name ?? SITE_NAME,
			url: event.organizer?.handle
				? absoluteUrl(`/users/${event.organizer.handle}`, origin)
				: absoluteUrl('/home', origin)
		}
	};

	if (event.endsAt) block.endDate = watIso(event.endsAt);
	if (event.speakers?.length) {
		block.performer = event.speakers.slice(0, 10).map((speaker) => ({
			'@type': 'Person',
			name: speaker.name,
			...(speaker.handle ? { url: absoluteUrl(`/users/${speaker.handle}`, origin) } : {})
		}));
	}
	if (!ended && paid.length) {
		block.offers = paid.slice(0, 12).map((tier) => ({
			'@type': 'Offer',
			name: tier.name,
			url,
			price: tier.price,
			priceCurrency: 'NGN',
			availability:
				tier.capacity > 0 && tier.sold >= tier.capacity
					? 'https://schema.org/SoldOut'
					: 'https://schema.org/InStock',
			validFrom: watIso(new Date(now).toISOString()),
			...(tier.benefits ? { description: clip(tier.benefits, 120) } : {})
		}));
	}
	return block;
}

/** ProfilePage → Person, with the follower count as a real interaction stat. */
export function profileJsonLd(
	profile: Profile,
	events: EventItem[],
	origin: string
): JsonLd {
	const url = absoluteUrl(`/users/${profile.handle}`, origin);
	const upcoming = events.filter((event) => !hasEventEnded(event)).slice(0, 10);
	const block: JsonLd = {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		'@id': `${url}#profile`,
		url,
		name: profileSeoTitle(profile),
		inLanguage: 'en-NG',
		isPartOf: { '@id': `${origin}/#website` },
		mainEntity: {
			'@type': 'Person',
			name: profile.name,
			alternateName: `@${profile.handle}`,
			url,
			identifier: profile.handle,
			...(profile.bio ? { description: clip(profile.bio, 300) } : {}),
			...(profile.avatarUrl ? { image: absoluteUrl(profile.avatarUrl, origin) } : {}),
			...(profile.city
				? {
						homeLocation: {
							'@type': 'Place',
							name: profile.city,
							address: {
								'@type': 'PostalAddress',
								addressLocality: profile.city,
								addressCountry: 'NG'
							}
						}
					}
				: {}),
			...(profile.link ? { sameAs: [profile.link] } : {}),
			interactionStatistic: {
				'@type': 'InteractionCounter',
				interactionType: 'https://schema.org/FollowAction',
				userInteractionCount: profile.followers ?? 0
			}
		}
	};
	if (upcoming.length) {
		block.mainEntity = {
			...(block.mainEntity as JsonLd),
			subjectOf: upcoming.map((event) => ({
				'@type': 'Event',
				name: event.title,
				startDate: watIso(event.startsAt),
				url: absoluteUrl(`/events/${event.slug}`, origin)
			}))
		};
	}
	return block;
}

/** ItemList of the events on a collection page (explore / home / landing). */
export function itemListJsonLd(
	events: EventItem[],
	origin: string,
	name: string
): JsonLd | null {
	if (!events.length) return null;
	return {
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		name,
		itemListOrder: 'https://schema.org/ItemListOrderAscending',
		numberOfItems: events.length,
		itemListElement: events.slice(0, 20).map((event, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			url: absoluteUrl(`/events/${event.slug}`, origin),
			name: event.title
		}))
	};
}

/** Serialize a JSON-LD block for `{@html}` inside `<svelte:head>`. */
export function jsonLdScript(block: JsonLd): string {
	// `</script>` inside a string would end the tag early; escape it defensively.
	return `<script type="application/ld+json">${JSON.stringify(block).replace(/</g, '\\u003c')}</script>`;
}
