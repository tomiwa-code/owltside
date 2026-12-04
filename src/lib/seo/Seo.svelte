<script lang="ts">
	import { page } from '$app/state';
	import {
		SITE_NAME,
		SITE_OG_IMAGE,
		SITE_OG_IMAGE_HEIGHT,
		SITE_OG_IMAGE_WIDTH,
		absoluteUrl,
		jsonLdScript,
		siteOrigin,
		type JsonLd
	} from '$lib/seo/site';

	/**
	 * Everything a crawler and a social card need, in one place.
	 *
	 * `robots` is opt-in: only the public, indexable pages pass `robots="index"`.
	 * The default keeps every private app screen (`/tickets`, `/inbox`,
	 * `/checkout`, …) out of search results even if it is linked somewhere.
	 */
	let {
		title,
		description,
		path,
		type = 'website',
		image = SITE_OG_IMAGE,
		robots = 'noindex, nofollow',
		jsonLd = [],
		origin
	}: {
		title: string;
		description: string;
		path?: string;
		type?: 'website' | 'article' | 'profile';
		image?: string;
		robots?: 'index' | 'noindex' | 'noindex, follow' | 'noindex, nofollow';
		jsonLd?: Array<JsonLd | null | undefined>;
		origin?: string;
	} = $props();

	const base = $derived(origin ?? siteOrigin(page.url.origin));
	const canonical = $derived(absoluteUrl(path ?? page.url.pathname, base));
	const socialImage = $derived(absoluteUrl(image, base));
	const robotsContent = $derived(robots === 'index' ? 'index, follow, max-image-preview:large' : robots);
	const blocks = $derived(jsonLd.filter((block): block is JsonLd => Boolean(block)));
</script>

<svelte:head>
	<title>{title}</title>
	<link rel="canonical" href={canonical} />
	<meta name="robots" content={robotsContent} />
	<meta name="description" content={description} />

	<!-- Open Graph (WhatsApp, X, LinkedIn, Facebook link previews) -->
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={socialImage} />
	<meta property="og:image:width" content={String(SITE_OG_IMAGE_WIDTH)} />
	<meta property="og:image:height" content={String(SITE_OG_IMAGE_HEIGHT)} />
	<meta property="og:image:alt" content={`${SITE_NAME} — event discovery, ticketing and gate passes in Nigeria`} />
	<meta property="og:locale" content="en_NG" />

	<!-- Twitter / X cards -->
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:site" content="@owltsideng" />
	<meta name="twitter:creator" content="@owltsideng" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={socialImage} />

	{#each blocks as block}
		{@html jsonLdScript(block)}
	{/each}
</svelte:head>
