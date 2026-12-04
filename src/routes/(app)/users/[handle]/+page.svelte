<script lang="ts">
	import FollowButton from '$components/FollowButton.svelte';
	import {
	BadgeCheck,
	Bell,
	CalendarDays,
	Clock,
	Crown,
	Flag,
	Globe,
	Link2,
	Mic,
	Search,
	UserCheck,
	UserPlus,
	Users
} from '@lucide/svelte';

	import Avatar from '$components/Avatar.svelte';
	import Chip from '$components/Chip.svelte';
	import EventRow from '$components/EventRow.svelte';
	import Sheet from '$components/Sheet.svelte';
	import TopBar from '$components/TopBar.svelte';
	import { page } from '$app/state';
	import ConnectionsSheet from '$components/ConnectionsSheet.svelte';
	import ReportSheet from '$components/ReportSheet.svelte';
	import { toast } from '$lib/state/toast.svelte';
	import { hasEventEnded } from '$lib/utils/event-status';
import type { EventItem } from '$lib/types';
	import Seo from '$lib/seo/Seo.svelte';
	import {
		SITE_OG_IMAGE,
		breadcrumbJsonLd,
		organizationJsonLd,
		profileJsonLd,
		profileSeoDescription,
		profileSeoTitle,
		siteOrigin
	} from '$lib/seo/site';

	let { data } = $props();
	const profile = $derived(data.profile);
	const isDemoMode = $derived(Boolean((data as { demoMode?: boolean }).demoMode ?? page.data.demoMode));

	type ProfileCategory = 'all' | 'organized' | 'past' | 'roles';
	let category = $state('all' as ProfileCategory);
	let followersOpen = $state(false);
	let followingOpen = $state(false);
	// You cannot report your own profile.
	const isOwnProfile = $derived(page.data.session?.userId === profile.id);
	const origin = $derived(siteOrigin(page.url.origin));
	const jsonLd = $derived([
		organizationJsonLd(origin),
		breadcrumbJsonLd(
			[
				{ name: 'Home', path: '/' },
				{ name: 'Explore events', path: '/explore' },
				{ name: profile.name, path: `/users/${profile.handle}` }
			],
			origin
		),
		profileJsonLd(profile, data.events ?? [], origin)
	]);
	let reportOpen = $state(false);

	const isPastEvent = (event: EventItem) => hasEventEnded(event) || event.status === 'closed';
	const organizedEvents = $derived(data.events.filter((event) => event.organizer?.id === profile.id));
	const upcomingOrganized = $derived(organizedEvents.filter((event) => !isPastEvent(event)));
	const pastOrganized = $derived(organizedEvents.filter(isPastEvent));
	const pastEvents = $derived(data.events.filter(isPastEvent));
	const roleEvents = $derived(
		data.events.filter((event) => {
			if (event.organizer?.id === profile.id) return false;
			return event.speakers.some(
				(speaker) =>
					speaker.id === profile.id &&
					!speaker.displayOnly &&
					(!speaker.invited || speaker.inviteStatus === 'accepted')
			);
		})
	);

	const filtered = $derived(
		category === 'organized'
			? organizedEvents
			: category === 'past'
				? pastEvents
				: category === 'roles'
					? roleEvents
					: data.events
	);

	const heading = $derived(
		category === 'organized'
			? 'Organized Events'
			: category === 'past'
				? 'Past Events'
				: category === 'roles'
					? 'Event Roles'
					: 'Events & sessions'
	);

	function speakerFor(event: EventItem) {
		return event.speakers.find(
			(speaker) => speaker.id === profile.id && (!speaker.invited || speaker.inviteStatus === 'accepted')
		);
	}

	const MONO = 'font-code text-[11px] tracking-[0.12em] uppercase';
	const MONO_DESKTOP = 'font-code text-label-badge tracking-[0.14em] uppercase';

	// session avatar for header (logged-in user, never the visited profile)
	const session = $derived((page.data as { session?: typeof page.data.session }).session ?? (data as { session?: typeof page.data.session }).session ?? null);
	const sessionName = $derived(session?.name ?? profile.name);
	const sessionHandle = $derived(session?.handle ?? profile.handle);
	const sessionAvatar = $derived((session as { avatarUrl?: string | null })?.avatarUrl ?? null);
	const sessionAvatarColor = $derived((session as { avatarColor?: string | null })?.avatarColor ?? profile.avatarColor);




</script>

<Seo
	title={profileSeoTitle(profile)}
	description={profileSeoDescription(profile)}
	path="/users/{profile.handle}"
	type="profile"
	image={profile.avatarUrl ?? SITE_OG_IMAGE}
	robots="index"
	{origin}
	{jsonLd}
/>

<!-- ── Desktop console (md+) — mirrors app header + community profile ── -->
<!-- ── Desktop (md+) — Profile & Pass Portfolio layout (mirrors /profile) but bound to visited profile data ── -->
<div class="hidden md:flex flex-col min-h-dvh bg-surface-base text-on-surface">


	<div class="mx-auto w-full max-w-[1400px] px-6 xl:px-10 pt-10 pb-2 flex flex-wrap items-end justify-between gap-4">
		<div class="min-w-0">
			<p class="font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-variant">Profile &amp; pass portfolio</p>
			<!-- The page H1 is the person, not the template title: "Profile & Pass
			     Portfolio" repeated on every profile URL tells a crawler nothing. -->
			<h1 class="mt-1 font-display text-[30px] leading-9 font-bold tracking-tight text-on-surface">
				{profile.name}{#if profile.verified}<span class="sr-only"> (verified)</span>{/if}
			</h1>
			<p class="text-body-md text-on-surface-variant mt-2">Public identity, vault readiness and the pass calendar for {profile.name}.</p>
		</div>
		<div class="flex items-center gap-3">
			<FollowButton profileId={profile.id} />
			{#if !isOwnProfile}
				<button
					type="button"
					data-report-target="profile"
					onclick={() => (reportOpen = true)}
					aria-label="Report this profile"
					title="Report this profile"
					class="h-10 px-4 rounded-full border border-surface-glass-border bg-surface-container text-on-surface-variant hover:text-error text-body-sm font-semibold flex items-center gap-2 transition-colors"
				>
					<Flag class="w-4 h-4" /> Report profile
				</button>
			{/if}
		</div>
	</div>

	<div class="mx-auto w-full max-w-[1400px] px-6 xl:px-10 pt-8">
		<section class="rounded-xl border border-surface-glass-border bg-surface-container overflow-hidden">
			<div class="relative h-32 overflow-hidden" style="background: linear-gradient(140deg, {profile.avatarColor} 0%, #1e1b4b 45%, #0b1326 100%);">
				{#if profile.bannerUrl}<img src={profile.bannerUrl} alt="{profile.name}'s profile banner" class="absolute inset-0 w-full h-full object-cover" />{/if}
				<div class="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-surface-container"></div>
				<span class="absolute top-3 right-4 {MONO_DESKTOP} text-on-surface-variant">{profile.city ?? 'Somewhere loud'}</span>
			</div>
			<div class="px-6 pb-6 flex flex-wrap items-start gap-6 justify-between">
				<span class="flex items-start gap-5 -mt-10 relative min-w-0">
					<a href="/users/{profile.handle}" aria-label="View {profile.name}'s profile" class="relative shrink-0 block hover:opacity-90 transition-opacity">
						<span class="block w-24 h-24 rounded-full overflow-hidden shadow-2xl p-0.5 bg-gradient-to-tr from-primary to-accent-emerald">
							<span class="block w-full h-full rounded-full bg-surface-container flex items-center justify-center">
								<Avatar name={profile.name} color={profile.avatarColor} src={profile.avatarUrl} size="xl" />
							</span>
						</span>
					</a>
					<span class="min-w-0 pt-1">
						<span class="flex items-center flex-wrap gap-2">
							<span class="font-display text-headline-lg text-on-surface tracking-tight">{profile.name}</span>
							{#if profile.verified}<BadgeCheck class="w-5 h-5 text-tertiary shrink-0" aria-label="Verified member" />{/if}
						</span>
						<span class="{MONO_DESKTOP} text-outline block mt-1.5">@{profile.handle} • {profile.city ?? 'Somewhere loud'}</span>
						{#if profile.bio}<span class="block text-body-md text-on-surface-variant mt-2 leading-relaxed max-w-xl">{profile.bio}</span>{/if}
						<span class="flex items-center gap-4 mt-2.5 flex-wrap">
							<span class="inline-flex items-center gap-1.5 {MONO_DESKTOP} text-tertiary"><Globe class="w-3.5 h-3.5" /> Owltside.com/{profile.handle}</span>
							{#if profile.link}<a href={profile.link} target="_blank" rel="noreferrer" class="inline-flex items-center gap-1.5 {MONO_DESKTOP} text-on-surface-variant hover:text-primary"><Link2 class="w-3.5 h-3.5" /> {profile.link.replace('https://','')}</a>{:else}<span class="inline-flex items-center gap-1.5 {MONO_DESKTOP} text-on-surface-variant"><Link2 class="w-3.5 h-3.5" /> @{profile.handle}</span>{/if}
						</span>
					</span>
				</span>
				<span class="flex items-center gap-3 flex-wrap">
					<span class="rounded-lg border border-surface-glass-border bg-surface-container-high/60 px-6 py-3 text-center">
						<span class="block font-display text-headline-md font-semibold text-primary">{data.events.length}</span>
						<span class="{MONO_DESKTOP} text-on-surface-variant block mt-0.5">Events</span>
					</span>
					<button type="button" onclick={() => (followingOpen = true)} class="rounded-lg border border-surface-glass-border bg-surface-container-high/60 px-6 py-3 text-center hover:bg-surface-container-high transition-colors text-left">
						<span class="block font-display text-headline-md font-semibold text-on-surface">{profile.following.toLocaleString()}</span>
						<span class="{MONO_DESKTOP} text-on-surface-variant block mt-0.5">Following</span>
					</button>
					<button type="button" onclick={() => (followersOpen = true)} class="rounded-lg border border-surface-glass-border bg-surface-container-high/60 px-6 py-3 text-center hover:bg-surface-container-high transition-colors text-left">
						<span class="block font-display text-headline-md font-semibold text-on-surface">{profile.followers.toLocaleString()}</span>
						<span class="{MONO_DESKTOP} text-on-surface-variant block mt-0.5">Followers</span>
					</button>
				</span>
			</div>
		</section>
	</div>

	<div class="mx-auto w-full max-w-[1400px] px-6 xl:px-10 pt-5">
		<div role="tablist" aria-label="Profile sections" class="inline-flex items-center gap-1 rounded-full border border-surface-glass-border bg-surface-container p-1">
			<button type="button" role="tab" aria-selected="true" class="h-10 px-4 rounded-full text-body-sm font-semibold flex items-center gap-2 bg-primary text-on-primary">Events <span class="font-code text-label-badge">{data.events.length}</span></button>
		</div>
	</div>

	<div class="mx-auto w-full max-w-[1400px] px-6 xl:px-10 py-6 flex flex-col gap-6">
			<div class="flex items-center justify-between">
				<span class="text-label-badge text-on-surface-variant uppercase tracking-wider">{heading}</span>
				<span class="text-label-badge text-outline-variant">{filtered.length} total</span>
			</div>
			<div class="flex gap-2 flex-wrap">
				<Chip label={`All · ${data.events.length}`} icon={CalendarDays} active={category === 'all'} onclick={() => (category = 'all')} />
				<Chip label={`Organized · ${organizedEvents.length}`} icon={Crown} active={category === 'organized'} onclick={() => (category = 'organized')} />
				<Chip label={`Past · ${pastEvents.length}`} icon={Clock} active={category === 'past'} onclick={() => (category = 'past')} />
				<Chip label={`Event Roles · ${roleEvents.length}`} icon={Mic} active={category === 'roles'} onclick={() => (category = 'roles')} />
			</div>
			{#if category === 'all'}
				{#if upcomingOrganized.length}
					<div class="flex flex-col gap-3">
						<span class="text-label-badge text-on-surface-variant uppercase tracking-wider">Organized</span>
						<div class="grid md:grid-cols-2 gap-3">
							{#each upcomingOrganized as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer'} />
							{/each}
						</div>
					</div>
				{/if}
				{#if pastOrganized.length}
					<div class="flex flex-col gap-3">
						<span class="flex items-center gap-1.5 text-label-badge text-on-surface-variant uppercase tracking-wider">
							<Clock class="w-3.5 h-3.5" /> Past <span class="text-outline-variant normal-case tracking-normal">· {pastOrganized.length} ended</span>
						</span>
						<div class="grid md:grid-cols-2 gap-3">
							{#each pastOrganized as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer · Past'} />
							{/each}
						</div>
					</div>
				{/if}
				<div class="flex flex-col gap-3">
					<span class="flex items-center gap-1.5 text-label-badge text-on-surface-variant uppercase tracking-wider">
						<Mic class="w-3.5 h-3.5" /> Event Roles {#if roleEvents.length}<span class="text-outline-variant normal-case tracking-normal">· {roleEvents.length} accepted</span>{/if}
					</span>
					{#if roleEvents.length}
						<div class="grid md:grid-cols-2 gap-3">
							{#each roleEvents as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Speaker'} />
							{/each}
						</div>
					{:else}
						<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">
							No accepted event roles yet - when {profile.name} accepts a speaker invitation, the role will appear here for anyone viewing this profile.
						</p>
					{/if}
				</div>
			{:else if category === 'organized'}
				<div class="flex flex-col gap-3">
					{#if organizedEvents.length}
						{#if upcomingOrganized.length}
							<div class="grid md:grid-cols-2 gap-3">
								{#each upcomingOrganized as event (event.id)}
									{@const profileSpeaker = speakerFor(event)}
									<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer'} />
								{/each}
							</div>
						{/if}
						{#if pastOrganized.length}
							<div class="flex flex-col gap-3 pt-2">
								<span class="flex items-center gap-1.5 text-label-badge text-on-surface-variant uppercase tracking-wider">
									<Clock class="w-3.5 h-3.5" /> Past <span class="text-outline-variant normal-case tracking-normal">· {pastOrganized.length} ended</span>
								</span>
								<div class="grid md:grid-cols-2 gap-3">
									{#each pastOrganized as event (event.id)}
										{@const profileSpeaker = speakerFor(event)}
										<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer · Past'} />
									{/each}
								</div>
							</div>
						{/if}
					{:else}
						<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">No organized events yet.</p>
					{/if}
				</div>
			{:else if category === 'past'}
				<div class="flex flex-col gap-3">
					{#if pastEvents.length}
						<div class="grid md:grid-cols-2 gap-3">
							{#each pastEvents as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={event.organizer?.id === profile.id ? 'Organizer · Past' : profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Speaker'} />
							{/each}
						</div>
					{:else}
						<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">No past events yet.</p>
					{/if}
				</div>
			{:else}
				<div class="flex flex-col gap-3">
					{#if roleEvents.length}
						<div class="grid md:grid-cols-2 gap-3">
							{#each roleEvents as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Speaker'} />
							{/each}
						</div>
					{:else}
						<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">
							No accepted event roles yet - when {profile.name} accepts a speaker invitation, the role will appear here for anyone viewing this profile.
						</p>
					{/if}
				</div>
			{/if}
		</div>
	<footer class="mt-4 border-t border-surface-glass-border">
		<div class="mx-auto w-full max-w-[1400px] px-6 xl:px-10 py-6 flex flex-col lg:flex-row items-center justify-between gap-3">
			<span class="flex items-center gap-3">
				<span class="font-display font-bold text-on-surface tracking-tight">OWLTSIDE</span>
				<span class="w-px h-4 bg-outline-variant/40"></span>
				<span class="{MONO_DESKTOP} text-on-surface-variant">Event Ticketing Architecture</span>
			</span>
			<span class="flex items-center gap-5">
				<span class="{MONO_DESKTOP} text-on-surface-variant">© {new Date().getFullYear()} Owltside Protocol</span>
			</span>
		</div>
	</footer>
</div>


<!-- ── Mobile (unchanged layout, now md:hidden) ── -->
<div class="md:hidden flex flex-col min-h-dvh bg-surface">
<TopBar back title={`@${profile.handle}`} subtitle="Community profile" />

<main class="flex flex-col relative w-full  pb-28 bg-surface min-h-dvh">
	<div class="flex flex-col w-full md:max-w-3xl md:mx-auto">
		<div class="relative w-full h-36 overflow-hidden">
			<div class="w-full h-full" style="background: linear-gradient(140deg, {profile.avatarColor}33 0%, var(--color-surface) 80%), linear-gradient(var(--color-surface-container-low), var(--color-surface-base));"></div>
			{#if profile.bannerUrl}<img src={profile.bannerUrl} alt="{profile.name}'s profile banner" class="absolute inset-0 w-full h-full object-cover" />{/if}
			<div class="absolute inset-0 bg-gradient-to-b from-transparent to-surface"></div>
		</div>
		<div class="px-gutter -mt-10 relative z-10 flex flex-col gap-space-md">
			<div class="flex items-end justify-between">
				<a href="/users/{profile.handle}" aria-label="View {profile.name}'s profile" class="block hover:opacity-90 transition-opacity">
					<div class="w-20 h-20 rounded-full p-0.5 bg-surface">
						<Avatar name={profile.name} color={profile.avatarColor} src={profile.avatarUrl} size="xl" />
					</div>
				</a>
				<div class="flex items-center gap-2">
					{#if !isOwnProfile}
						<button type="button" data-report-target="profile" aria-label="Report this profile" onclick={() => (reportOpen = true)} class="w-10 h-10 rounded-full bg-surface-container border border-surface-glass-border text-on-surface-variant flex items-center justify-center active:scale-90 transition-transform">
							<Flag class="w-4 h-4" />
						</button>
					{/if}
					<FollowButton profileId={profile.id} />
				</div>
			</div>

			<div>
				<h1 class="font-display text-headline-lg-mobile text-on-surface tracking-tight flex items-center gap-2">
					{profile.name}
					{#if profile.verified}<BadgeCheck class="w-5 h-5 text-tertiary shrink-0" aria-label="Verified member" />{/if}
				</h1>
				<p class="font-code text-label-code text-outline mt-0.5">@{profile.handle} • {profile.city ?? 'Somewhere loud'}</p>
				{#if profile.bio}<p class="text-body-md text-on-surface-variant mt-2">{profile.bio}</p>{/if}
				{#if profile.link}
					<span class="inline-flex items-center gap-1 text-label-badge text-tertiary mt-2"><Globe class="w-3.5 h-3.5" />{profile.link.replace('https://', '')}</span>
				{/if}
			</div>

			<div class="grid grid-cols-2 gap-2 bg-surface-container-low rounded-xl p-3 shadow-md">
				<button type="button" onclick={() => (followersOpen = true)} class="flex flex-col items-center rounded-lg hover:bg-surface-container transition-colors py-1 active:scale-[0.98]">
					<span class="font-display text-headline-md text-primary font-semibold">{profile.followers.toLocaleString()}</span>
					<span class="text-label-badge text-on-surface-variant tracking-wider uppercase">Followers</span>
				</button>
				<button type="button" onclick={() => (followingOpen = true)} class="flex flex-col items-center rounded-lg hover:bg-surface-container transition-colors py-1 active:scale-[0.98]">
					<span class="font-display text-headline-md text-on-surface font-semibold">{profile.following.toLocaleString()}</span>
					<span class="text-label-badge text-on-surface-variant tracking-wider uppercase">Following</span>
				</button>
			</div>

			{#if data.events.length}
				<div class="flex flex-col gap-space-xs">
					<div class="flex items-center justify-between">
						<span class="text-label-badge text-on-surface-variant uppercase tracking-wider">{heading}</span>
						<span class="text-label-badge text-outline-variant">{filtered.length} total</span>
					</div>
					<div class="flex gap-2 overflow-x-auto pb-1 -mx-gutter px-gutter scrollbar-none">
						<Chip label={`All · ${data.events.length}`} icon={CalendarDays} active={category === 'all'} onclick={() => (category = 'all')} />
						<Chip label={`Organized · ${organizedEvents.length}`} icon={Crown} active={category === 'organized'} onclick={() => (category = 'organized')} />
						<Chip label={`Past · ${pastEvents.length}`} icon={Clock} active={category === 'past'} onclick={() => (category = 'past')} />
						<Chip label={`Event Roles · ${roleEvents.length}`} icon={Mic} active={category === 'roles'} onclick={() => (category = 'roles')} />
					</div>
				</div>

				{#if category === 'all'}
					{#if upcomingOrganized.length}
						<div class="flex flex-col gap-space-xs pb-2">
							<span class="text-label-badge text-on-surface-variant uppercase tracking-wider">Organized</span>
							{#each upcomingOrganized as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer'} />
							{/each}
						</div>
					{/if}
					{#if pastOrganized.length}
						<div class="flex flex-col gap-space-xs pb-2">
							<span class="flex items-center gap-1.5 text-label-badge text-on-surface-variant uppercase tracking-wider">
								<Clock class="w-3.5 h-3.5" /> Past · {pastOrganized.length}
							</span>
							{#each pastOrganized as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer · Past'} />
							{/each}
						</div>
					{/if}
					<div class="flex flex-col gap-space-xs pb-6">
						<span class="flex items-center gap-1.5 text-label-badge text-on-surface-variant uppercase tracking-wider">
							<Mic class="w-3.5 h-3.5" /> Event Roles {#if roleEvents.length}<span class="text-outline-variant normal-case tracking-normal">· {roleEvents.length} accepted</span>{/if}
						</span>
						{#if roleEvents.length}
							{#each roleEvents as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Speaker'} />
							{/each}
						{:else}
							<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">
								No accepted event roles yet - when {profile.name} accepts a speaker invitation, the role will appear here for anyone viewing this profile.
							</p>
						{/if}
					</div>
				{:else if category === 'organized'}
					<div class="flex flex-col gap-space-xs pb-6">
						{#if organizedEvents.length}
							{#each upcomingOrganized as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer'} />
							{/each}
							{#if pastOrganized.length}
								<span class="flex items-center gap-1.5 pt-2 text-label-badge text-on-surface-variant uppercase tracking-wider">
									<Clock class="w-3.5 h-3.5" /> Past · {pastOrganized.length}
								</span>
								{#each pastOrganized as event (event.id)}
									{@const profileSpeaker = speakerFor(event)}
									<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Organizer · Past'} />
								{/each}
							{/if}
						{:else}
							<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">No organized events yet.</p>
						{/if}
					</div>
				{:else if category === 'past'}
					<div class="flex flex-col gap-space-xs pb-6">
						{#if pastEvents.length}
							{#each pastEvents as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={event.organizer?.id === profile.id ? 'Organizer · Past' : profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Speaker'} />
							{/each}
						{:else}
							<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">No past events yet.</p>
						{/if}
					</div>
				{:else}
					<div class="flex flex-col gap-space-xs pb-6">
						{#if roleEvents.length}
							{#each roleEvents as event (event.id)}
								{@const profileSpeaker = speakerFor(event)}
								<EventRow {event} roleLabel={profileSpeaker?.role ? `Event role · ${profileSpeaker.role}` : 'Speaker'} />
							{/each}
						{:else}
							<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">
								No accepted event roles yet - when {profile.name} accepts a speaker invitation, the role will appear here for anyone viewing this profile.
							</p>
						{/if}
					</div>
				{/if}
			{:else}
				<div class="flex flex-col gap-space-xs pb-6">
					<span class="text-label-badge text-on-surface-variant uppercase tracking-wider">Events & sessions</span>
					<p class="text-body-sm text-on-surface-variant">No events yet.</p>
					<div class="flex gap-2 overflow-x-auto pb-1 -mx-gutter px-gutter scrollbar-none">
						<Chip label="All · 0" icon={CalendarDays} active={category === 'all'} onclick={() => (category = 'all')} />
						<Chip label="Event Roles · 0" icon={Mic} active={category === 'roles'} onclick={() => (category = 'roles')} />
					</div>
					<p class="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-4 border border-surface-glass-border">
						No accepted event roles yet - when this member accepts a speaker invitation, the role will appear here for anyone viewing this profile.
					</p>
				</div>
			{/if}
		</div>
	</div>
</main>
</div>

<ConnectionsSheet open={followersOpen} profileId={profile.id} kind="followers" close={() => (followersOpen = false)} />
<ConnectionsSheet open={followingOpen} profileId={profile.id} kind="following" close={() => (followingOpen = false)} />

<!-- Report profile: goes to the trust & safety review queue in the admin console -->
{#if !isOwnProfile}
	<ReportSheet
		open={reportOpen}
		targetType="profile"
		targetId={profile.id}
		targetLabel={`@${profile.handle}`}
		close={() => (reportOpen = false)}
	/>
{/if}
