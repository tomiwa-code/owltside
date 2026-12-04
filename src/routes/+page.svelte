<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Seo from '$lib/seo/Seo.svelte';
	import SiteFooter from '$components/SiteFooter.svelte';
	import {
		SITE_DEFAULT_DESCRIPTION,
		breadcrumbJsonLd,
		clip,
		faqJsonLd,
		itemListJsonLd,
		organizationJsonLd,
		siteOrigin,
		watDateLabel,
		websiteJsonLd
	} from '$lib/seo/site';
	import { formatMoney } from '$lib/utils/money';
	import type { EventItem } from '$lib/types';
	import {
		ArrowRight,
		CalendarDays,
		MapPin,
		QrCode,
		ShieldCheck,
		Sparkles,
		Ticket,
		Users,
		Wallet
	} from '@lucide/svelte';

	// The load always provides these; the fallbacks only matter when the
	// component is rendered outside the router (component tests).
	let { data } = $props();
	const origin = $derived(data?.origin || siteOrigin(page.url.origin));
	const events = $derived(data?.upcoming ?? []);
	const featured = $derived(data?.featured ?? events[0] ?? null);
	const cities = $derived(data?.cities ?? []);

	const session = $derived(page.data.session);

	/**
	 * The splash redirect (`/` → `/home` or `/auth/login`) is what a signed-in
	 * PWA user expects, but it used to be the *only* thing `/` did — so the most
	 * authoritative URL on the domain was a blank loading bar to a crawler.
	 *
	 * Now the landing content is server-rendered above the fold. A visitor who
	 * already has a session is still moved along immediately; a guest (or a
	 * crawler, or a link-preview agent) reads and can browse the real page.
	 */
	$effect(() => {
		if (!session) return;
		const raw = page.url.searchParams.get('next') ?? '';
		const safe =
			raw.startsWith('/') &&
			!raw.startsWith('//') &&
			!raw.includes('\\') &&
			raw !== '/' &&
			!raw.startsWith('/?') &&
			!raw.startsWith('/#') &&
			!raw.startsWith('/auth/');
		goto(safe ? raw : '/home', { replaceState: true });
	});

	const faqs = [
		{
			q: 'How do I buy event tickets on Owltside?',
			a: 'Open any event, choose a ticket tier and quantity, and pay in Nigerian Naira (NGN). Your pass appears in your Owltside wallet immediately, and a receipt is issued to the email on your account.'
		},
		{
			q: 'Do I need to install an app to use my ticket?',
			a: 'No. Owltside is an installable web app: your pass opens in any mobile browser and can also be added to your home screen. The QR gate pass works even when the venue has poor network, because the token is signed and rotates on the device.'
		},
		{
			q: 'Is Owltside available outside Nigeria?',
			a: 'Owltside operates in Nigeria only, priced in NGN. You can browse events from anywhere, but tickets, organizers and payouts are limited to Nigerian venues and verified Nigerian bank accounts.'
		},
		{
			q: 'How do organizers get paid?',
			a: 'Organizers publish an event, sell tickets, and scan attendees in at the gate. After the event closes, settlement is requested from the organizer console and paid out to a verified Nigerian bank account.'
		}
	];

	const categoryLabel: Record<string, string> = {
		tech: 'Tech & conferences',
		music: 'Music',
		design: 'Design',
		conferences: 'Conferences',
		workshops: 'Workshops',
		food: 'Food & drink',
		nightlife: 'Nightlife'
	};

	const jsonLd = $derived([
		organizationJsonLd(origin),
		websiteJsonLd(origin),
		breadcrumbJsonLd([{ name: 'Home', path: '/' }], origin),
		itemListJsonLd(events, origin, 'Upcoming events in Nigeria'),
		faqJsonLd(faqs)
	]);

	const steps = [
		{
			icon: Sparkles,
			title: 'Discover what is on',
			body: 'Browse verified events in Lagos, Abuja and across Nigeria — filter by city, date, category or price.'
		},
		{
			icon: Ticket,
			title: 'Buy in NGN, instantly',
			body: 'Pick a tier, pay with your card through Paystack, and get a signed QR pass in your wallet right away.'
		},
		{
			icon: QrCode,
			title: 'Scan in at the gate',
			body: 'The pass token rotates every few seconds, so a screenshot cannot be reused. Organizers scan it offline-first.'
		}
	] as const;

	const organizerPerks = [
		{ icon: CalendarDays, title: 'Publish in minutes', body: 'Draft, review and publish a ticketed event with tiers, promo codes and gate staff.' },
		{ icon: ShieldCheck, title: 'Zero speculation', body: 'Verified accounts, moderated listings and a public refund policy in NGN.' },
		{ icon: Wallet, title: 'Settle to your bank', body: 'Track sales live and request a payout to a verified Nigerian bank account.' }
	] as const;
</script>

<Seo
	title="Owltside — Event Tickets & QR Gate Passes in Nigeria"
	description={SITE_DEFAULT_DESCRIPTION}
	path="/"
	robots="index"
	{origin}
	{jsonLd}
/>

<div class="min-h-dvh bg-surface-base text-on-surface">
	<!-- Brand bar -->
	<header class="sticky top-0 z-40 border-b border-surface-glass-border bg-surface-base/90 backdrop-blur-xl pt-safe">
		<div class="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-4 px-5 md:px-8">
			<a href="/" class="flex items-center gap-2.5" aria-label="Owltside home">
				<img src="/owl-icon.png" alt="" class="h-9 w-9 object-contain" />
				<span class="font-display text-headline-md font-bold tracking-tight">Owltside</span>
			</a>
			<nav class="hidden items-center gap-1 md:flex" aria-label="Primary">
				<a href="/home" class="rounded-lg px-3 py-2 text-body-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface">Event feed</a>
				<a href="/explore" class="rounded-lg px-3 py-2 text-body-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface">Explore</a>
				<a href="/legal" class="rounded-lg px-3 py-2 text-body-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface">Legal</a>
			</nav>
			<div class="flex items-center gap-2">
				<a href="/auth/login" class="hidden h-10 items-center rounded-lg px-4 text-body-sm font-medium text-on-surface transition-colors hover:bg-surface-container sm:flex">Sign in</a>
				<a href="/home" class="flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-body-sm font-semibold text-on-primary transition-colors hover:bg-primary-container">
					Browse events
					<ArrowRight class="h-4 w-4" aria-hidden="true" />
				</a>
			</div>
		</div>
	</header>

	<main>
		<!-- Hero -->
		<section class="relative overflow-hidden border-b border-surface-glass-border">
			<div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(99,102,241,0.28),transparent_55%),radial-gradient(circle_at_85%_15%,rgba(180,0,54,0.22),transparent_50%)]" aria-hidden="true"></div>
			<div class="relative mx-auto w-full max-w-[1400px] px-5 py-14 md:px-8 md:py-20 xl:px-10">
				<p class="inline-flex items-center gap-2 rounded-full border border-surface-glass-border bg-surface-container px-3 py-1 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">
					<span class="h-1.5 w-1.5 rounded-full bg-accent-emerald" aria-hidden="true"></span>
					Nigeria · NGN · QR gate passes
				</p>
				<h1 class="mt-5 max-w-3xl font-display text-[34px] font-bold leading-[1.06] tracking-tight md:text-[56px] xl:text-[64px]">
					Find your next event in Nigeria. Walk in with a QR pass.
				</h1>
				<p class="mt-4 max-w-2xl text-body-lg leading-relaxed text-on-surface-variant md:text-xl">
					Owltside is event discovery and instant ticketing for Lagos, Abuja and every city in between. Buy tickets in Naira, keep the pass in your wallet, and get scanned in seconds — no printing, no screenshots, no guessing.
				</p>
				<div class="mt-7 flex flex-col gap-3 sm:flex-row">
					<a href="/explore" class="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-body-md font-semibold text-on-primary transition-colors hover:bg-primary-container">
						Explore all events
						<ArrowRight class="h-4 w-4" aria-hidden="true" />
					</a>
					<a href="/home" class="flex h-12 items-center justify-center gap-2 rounded-xl border border-surface-glass-border bg-surface-container px-6 text-body-md font-semibold text-on-surface transition-colors hover:border-primary/40">
						<CalendarDays class="h-4 w-4" aria-hidden="true" />
						See what is happening today
					</a>
				</div>
				<dl class="mt-10 grid max-w-2xl grid-cols-3 gap-4">
					<div>
						<dt class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">Live events</dt>
						<dd class="font-display text-headline-lg text-on-surface">{events.length || '—'}</dd>
					</div>
					<div>
						<dt class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">Cities</dt>
						<dd class="font-display text-headline-lg text-on-surface">{cities.length || '—'}</dd>
					</div>
					<div>
						<dt class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">Currency</dt>
						<dd class="font-display text-headline-lg text-on-surface">NGN</dd>
					</div>
				</dl>
			</div>
		</section>

		<!-- Upcoming events: real, crawlable links to event pages -->
		<section class="border-b border-surface-glass-border" aria-labelledby="upcoming-events">
			<div class="mx-auto w-full max-w-[1400px] px-5 py-12 md:px-8 md:py-16 xl:px-10">
				<div class="flex flex-wrap items-end justify-between gap-3">
					<div>
						<h2 id="upcoming-events" class="font-display text-headline-lg text-on-surface">Upcoming events in Nigeria</h2>
						<p class="mt-1 text-body-sm text-on-surface-variant">Every listing below is a published, reviewed Owltside event.</p>
					</div>
					<a href="/explore" class="inline-flex items-center gap-1.5 text-body-sm font-semibold text-primary hover:underline">
						All events <ArrowRight class="h-4 w-4" aria-hidden="true" />
					</a>
				</div>

				{#if events.length}
					<ul class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each events.slice(0, 6) as event (event.id)}
							<li>
								<a href="/events/{event.slug}" class="flex h-full flex-col rounded-2xl border border-surface-glass-border bg-surface-container p-4 transition-colors hover:border-primary/40 hover:bg-surface-container-high">
									<span class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.12em] text-primary">
										<CalendarDays class="h-3.5 w-3.5" aria-hidden="true" />
										{watDateLabel(event.startsAt)}
									</span>
									<span class="mt-2 font-display text-headline-md text-on-surface">{event.title}</span>
									<span class="mt-1 flex items-center gap-1.5 text-body-sm text-on-surface-variant">
										<MapPin class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
										{event.venue}, {event.city}
									</span>
									<span class="mt-3 flex flex-wrap items-center gap-2 text-label-badge">
										<span class="rounded-full border border-surface-glass-border bg-surface-container-low px-2 py-0.5 text-on-surface-variant">{categoryLabel[event.category] ?? event.category}</span>
										<span class="rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-primary">
											{#if Math.min(...event.tiers.map((tier) => tier.price)) === 0}
												Free entry
											{:else}
												From {formatMoney(Math.min(...event.tiers.map((tier) => tier.price)))}
											{/if}
										</span>
									</span>
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="mt-6 rounded-xl border border-surface-glass-border bg-surface-container p-5 text-body-sm text-on-surface-variant">
						The catalogue is being refreshed. <a href="/explore" class="text-primary underline">Open Explore</a> to retry.
					</p>
				{/if}
			</div>
		</section>

		<!-- Featured -->
		{#if featured}
			<section class="border-b border-surface-glass-border bg-surface-container-low/50" aria-labelledby="featured-event">
				<div class="mx-auto grid w-full max-w-[1400px] gap-8 px-5 py-12 md:grid-cols-[1.1fr_1fr] md:items-center md:px-8 md:py-16 xl:px-10">
					<div>
						<p class="font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">Featured event</p>
						<h2 id="featured-event" class="mt-3 font-display text-[30px] font-bold leading-tight tracking-tight md:text-[40px]">
							<a href="/events/{featured.slug}" class="hover:text-primary">{featured.title}</a>
						</h2>
						<p class="mt-3 text-body-md leading-relaxed text-on-surface-variant">{clip(featured.description, 260)}</p>
						<ul class="mt-5 flex flex-col gap-2 text-body-sm text-on-surface">
							<li class="flex items-center gap-2"><CalendarDays class="h-4 w-4 text-primary" aria-hidden="true" /> {watDateLabel(featured.startsAt)} · {featured.city}</li>
							<li class="flex items-center gap-2"><MapPin class="h-4 w-4 text-primary" aria-hidden="true" /> {featured.venue}</li>
							<li class="flex items-center gap-2"><Users class="h-4 w-4 text-primary" aria-hidden="true" /> Hosted by <a href="/users/{featured.organizer.handle}" class="text-primary hover:underline">{featured.organizer.name}</a></li>
						</ul>
						<a href="/events/{featured.slug}" class="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-body-sm font-semibold text-on-primary transition-colors hover:bg-primary-container">
							<Ticket class="h-4 w-4" aria-hidden="true" />
							View tickets
						</a>
					</div>
					<div class="overflow-hidden rounded-2xl border border-surface-glass-border bg-surface-container p-2">
						<div class="aspect-video w-full overflow-hidden rounded-xl" style="background: linear-gradient(135deg, {featured.cover?.from ?? '#312e81'}, {featured.cover?.to ?? '#7c3aed'});">
							{#if featured.cover?.src}
								<img src={featured.cover.src} alt="{featured.title} event poster" class="h-full w-full object-cover" loading="lazy" />
							{:else}
								<div class="flex h-full w-full items-center justify-center">
									<Sparkles class="h-14 w-14 text-white/40" aria-hidden="true" />
								</div>
							{/if}
						</div>
					</div>
				</div>
			</section>
		{/if}

		<!-- How it works -->
		<section class="border-b border-surface-glass-border" aria-labelledby="how-it-works">
			<div class="mx-auto w-full max-w-[1400px] px-5 py-12 md:px-8 md:py-16 xl:px-10">
				<h2 id="how-it-works" class="font-display text-headline-lg text-on-surface">How Owltside ticketing works</h2>
				<p class="mt-1 max-w-2xl text-body-sm text-on-surface-variant">Three steps shared by attendees and organizers — the same gate pass is scanned either way.</p>
				<ol class="mt-7 grid gap-4 md:grid-cols-3">
					{#each steps as step, index (step.title)}
						<li class="rounded-2xl border border-surface-glass-border bg-surface-container p-5">
							<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
								<step.icon class="h-5 w-5" aria-hidden="true" />
							</span>
							<p class="mt-3 font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-variant">Step {index + 1}</p>
							<h3 class="mt-1 font-display text-headline-md text-on-surface">{step.title}</h3>
							<p class="mt-2 text-body-sm leading-relaxed text-on-surface-variant">{step.body}</p>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<!-- Organizers -->
		<section class="border-b border-surface-glass-border bg-surface-container-low/50" aria-labelledby="for-organizers">
			<div class="mx-auto w-full max-w-[1400px] px-5 py-12 md:px-8 md:py-16 xl:px-10">
				<div class="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-center">
					<div>
						<h2 id="for-organizers" class="font-display text-headline-lg text-on-surface">Sell out your next event</h2>
						<p class="mt-2 text-body-md leading-relaxed text-on-surface-variant">
							Publish a listing, set tiers and promo codes, and scan guests in from a phone. Owltside handles the wallet, the QR signature and the audit trail; you keep the door moving and watch sales land live.
						</p>
						<a href="/auth/signup" class="mt-5 inline-flex h-11 items-center gap-2 rounded-xl border border-surface-glass-border bg-surface-container px-5 text-body-sm font-semibold text-on-surface transition-colors hover:border-primary/40">
							Create an organizer account
							<ArrowRight class="h-4 w-4" aria-hidden="true" />
						</a>
					</div>
					<ul class="grid gap-3">
						{#each organizerPerks as perk (perk.title)}
							<li class="flex items-start gap-3 rounded-xl border border-surface-glass-border bg-surface-container p-4">
								<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
									<perk.icon class="h-4 w-4" aria-hidden="true" />
								</span>
								<span>
									<span class="block text-body-md font-semibold text-on-surface">{perk.title}</span>
									<span class="mt-0.5 block text-body-sm text-on-surface-variant">{perk.body}</span>
								</span>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</section>

		<!-- FAQ: the copy Google can lift into a rich FAQ result -->
		<section class="border-b border-surface-glass-border" aria-labelledby="faq">
			<div class="mx-auto w-full max-w-[1000px] px-5 py-12 md:px-8 md:py-16">
				<h2 id="faq" class="font-display text-headline-lg text-on-surface">Owltside questions, answered</h2>
				<div class="mt-6 flex flex-col gap-3">
					{#each faqs as faq (faq.q)}
						<details class="group rounded-xl border border-surface-glass-border bg-surface-container p-4" open={faq === faqs[0]}>
							<summary class="cursor-pointer list-none text-body-md font-semibold text-on-surface">
								{faq.q}
							</summary>
							<p class="mt-2 text-body-sm leading-relaxed text-on-surface-variant">{faq.a}</p>
						</details>
					{/each}
				</div>
			</div>
		</section>

		<!-- City + category hub: the internal link graph behind sitelinks -->
		{#if cities.length}
			<section class="border-b border-surface-glass-border" aria-labelledby="browse-by-city">
				<div class="mx-auto w-full max-w-[1400px] px-5 py-12 md:px-8 xl:px-10">
					<h2 id="browse-by-city" class="font-display text-headline-lg text-on-surface">Browse events by city</h2>
					<div class="mt-4 flex flex-wrap gap-2">
						{#each cities as city (city.city)}
							<a href="/explore?zone={encodeURIComponent(city.city)}" class="inline-flex items-center gap-2 rounded-full border border-surface-glass-border bg-surface-container px-3.5 py-1.5 text-body-sm text-on-surface transition-colors hover:border-primary/40 hover:text-primary">
								<MapPin class="h-3.5 w-3.5" aria-hidden="true" />
								{city.city}
								<span class="font-code text-[11px] text-on-surface-variant">{city.count}</span>
							</a>
						{/each}
					</div>
					<h2 id="browse-by-category" class="mt-8 font-display text-headline-lg text-on-surface">Browse by category</h2>
					<div class="mt-4 flex flex-wrap gap-2">
						{#each [['music', 'Music'], ['tech', 'Tech'], ['nightlife', 'Nightlife'], ['conferences', 'Conferences'], ['workshops', 'Workshops'], ['food', 'Food & drink'], ['design', 'Design']] as [id, label]}
							<a href="/explore?category={id}" class="rounded-full border border-surface-glass-border bg-surface-container px-3.5 py-1.5 text-body-sm text-on-surface transition-colors hover:border-primary/40 hover:text-primary">{label}</a>
						{/each}
					</div>
				</div>
			</section>
		{/if}
	</main>

	<SiteFooter />
</div>
