<script lang="ts">
	import { page } from '$app/state';
	import {
		SITE_NAME,
		SITE_DEFAULT_DESCRIPTION,
		SITE_DEFAULT_TITLE,
		isPublicPath
	} from '$lib/seo/site';
	import {
		AudioLines,
		CalendarDays,
		ChevronRight,
		Mail,
	Music,
	Scale,
	Sparkles
	} from '@lucide/svelte';

	/**
	 * Internal links rendered in the page footer of `/`, `/home` and `/explore`.
	 *
	 * Google builds the sitelinks under a brand result from the site's internal
	 * link graph and from the anchors a crawler can read, so these are plain,
	 * descriptive `<a href>` links — no client-side routing tricks, no JS-only
	 * menu. The same rows feed the XML sitemap, so the two can never disagree.
	 */
	const columns = [
		{
			title: 'Discover',
			icon: Sparkles,
			links: [
				{ label: 'All events in Nigeria', href: '/explore', sub: 'Search every published event' },
				{ label: 'Music & nightlife', href: '/explore?category=nightlife', sub: 'Concerts, DJ sets, afterparties' },
				{ label: 'Tech & conferences', href: '/explore?category=tech', sub: 'Summits, hackathons, meetups' },
				{ label: 'Free events only', href: '/explore?free=1', sub: 'Zero-cost tickets, still gate-checked' }
			]
		},
		{
			title: 'Cities',
			icon: Music,
			links: [
				{ label: 'Events in Lagos', href: '/explore?zone=Lagos', sub: 'Mainland, Island and Lekki' },
				{ label: 'Events in Abuja', href: '/explore?zone=Abuja', sub: 'FCT happenings and conferences' },
				{ label: 'Events in Port Harcourt', href: '/explore?zone=Rivers', sub: 'Rivers nightlife and community' },
				{ label: 'Events in Kano', href: '/explore?zone=Kano', sub: 'Northern culture and business' }
			]
		},
		{
			title: 'Owltside',
			icon: CalendarDays,
			links: [
				{ label: 'Today’s event feed', href: '/home', sub: 'Live signals around you' },
				{ label: 'How ticketing works', href: '/legal#tsa', sub: 'Organizer ticket services agreement' },
				{ label: 'Refund policy', href: '/legal#refunds', sub: 'Fees, transfers and cancellations' },
				{ label: 'Contact support', href: '/legal#support', sub: 'Email, phone and WhatsApp' }
			]
		}
	] as const;

	const isPublic = $derived(isPublicPath(page.url.pathname));
	const socials = [
		{ label: 'Instagram', href: 'https://instagram.com/owltside' },
		{ label: 'X', href: 'https://x.com/owltsideng' },
		{ label: 'TikTok', href: 'https://tiktok.com/@owltsideng' }
	] as const;
</script>

{#if isPublic}
	<footer class="mt-16 border-t border-surface-glass-border bg-surface-container-low" aria-labelledby="site-footer-title">
		<div class="mx-auto w-full max-w-[1400px] px-5 md:px-8 xl:px-10 py-10 md:py-12">
			<div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
				<div class="max-w-2xl">
					<h2 id="site-footer-title" class="font-display text-headline-md text-on-surface">
						{SITE_NAME} — {SITE_DEFAULT_TITLE.split('— ')[1] ?? 'events, tickets and gate passes'}
					</h2>
					<p class="mt-2 text-body-sm leading-relaxed text-on-surface-variant">
						{SITE_DEFAULT_DESCRIPTION}
					</p>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					{#each socials as social (social.label)}
						<a
							href={social.href}
							target="_blank"
							rel="noopener noreferrer external"
							class="h-9 px-3 rounded-lg border border-surface-glass-border bg-surface-container text-body-sm text-on-surface-variant hover:text-on-surface hover:border-primary/40 transition-colors inline-flex items-center gap-2"
						>
							{social.label}
						</a>
					{/each}
					<a
						href="mailto:support@owltside.com"
						class="h-9 px-3 rounded-lg border border-surface-glass-border bg-surface-container text-body-sm text-on-surface-variant hover:text-on-surface hover:border-primary/40 transition-colors inline-flex items-center gap-2"
					>
						<Mail class="h-4 w-4" aria-hidden="true" />
						support@owltside.com
					</a>
				</div>
			</div>

			<div class="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
				{#each columns as column (column.title)}
					<nav aria-label={`${column.title} links`} class="flex flex-col gap-3">
						<p class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">
							<column.icon class="h-3.5 w-3.5 text-primary" aria-hidden="true" />
							{column.title}
						</p>
						<ul class="flex flex-col gap-2">
							{#each column.links as link (link.href + link.label)}
								<li>
									<a href={link.href} class="group flex items-start gap-2 text-body-sm text-on-surface hover:text-primary transition-colors">
										<ChevronRight class="mt-0.5 h-3.5 w-3.5 shrink-0 text-outline group-hover:text-primary" aria-hidden="true" />
										<span class="min-w-0">
											<span class="block font-medium">{link.label}</span>
											<span class="block text-label-badge text-on-surface-variant">{link.sub}</span>
										</span>
									</a>
								</li>
							{/each}
						</ul>
					</nav>
				{/each}
			</div>

			<div class="mt-8 flex flex-col gap-3 border-t border-surface-glass-border pt-5 text-label-badge text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
				<p class="flex flex-wrap items-center gap-x-3 gap-y-1">
					<span class="inline-flex items-center gap-1.5"><AudioLines class="h-3.5 w-3.5" aria-hidden="true" /> Nigerian Naira (NGN) only</span>
					<span aria-hidden="true">·</span>
					<span class="inline-flex items-center gap-1.5"><Scale class="h-3.5 w-3.5" aria-hidden="true" /> <a href="/legal" class="hover:text-on-surface underline underline-offset-2">Legal &amp; policies</a></span>
				</p>
				<p>© {new Date().getFullYear()} {SITE_NAME}. Built for Nigeria.</p>
			</div>
		</div>
	</footer>
{/if}
