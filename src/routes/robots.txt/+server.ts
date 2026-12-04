import { siteOrigin } from '$lib/seo/site';
import type { RequestHandler } from './$types';

/**
 * robots.txt, generated so the `Sitemap:` line always matches the origin the
 * site is actually served from (production, preview deploys, local dev).
 *
 * The allow-list mirrors the public surface; the disallow-list keeps every
 * private app route, per-user endpoint and auth flow out of the crawl budget.
 */
export const GET: RequestHandler = ({ url }) => {
	const origin = siteOrigin(url.origin);
	const body = `# Owltside — crawl the public event pages, leave the private app alone.
User-agent: *
Allow: /
Allow: /home
Allow: /explore
Allow: /events/
Allow: /users/
Allow: /legal

Disallow: /api/
Disallow: /auth/
Disallow: /inbox
Disallow: /notifications
Disallow: /tickets
Disallow: /organizer
Disallow: /settings
Disallow: /profile
Disallow: /checkout

# Aggressive SEO crawlers that ignore cache-control add no value here.
User-agent: AhrefsBot
Disallow: /

User-agent: SemrushBot
Disallow: /

User-agent: MJ12bot
Disallow: /

Sitemap: ${origin}/sitemap.xml
`;
	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=3600, s-maxage=86400'
		}
	});
};
