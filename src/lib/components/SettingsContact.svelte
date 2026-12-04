<script lang="ts">
	import { Mail, MessageCircle, Phone } from '@lucide/svelte';
	import {
		SUPPORT_EMAIL,
		SUPPORT_MAILTO_URL,
		SUPPORT_PHONE_DISPLAY,
		SUPPORT_TEL_URL,
		SUPPORT_WHATSAPP_URL
	} from '$lib/constants/contact';
	import SocialLinks from './SocialLinks.svelte';
</script>

<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
	<section aria-label="Contact us" class="min-w-0 rounded-xl border border-surface-glass-border bg-surface-container p-5 md:p-6">
		<h2 class="font-display text-headline-md text-on-surface">Contact us</h2>
		<p class="mt-1 text-body-sm text-on-surface-variant">Email us, or call / WhatsApp us on the number below.</p>
		<div class="mt-3 space-y-1">
			<a
				href={SUPPORT_MAILTO_URL}
				class="flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 text-body-sm text-on-surface transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
			>
				<Mail class="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
				<span class="min-w-0 break-all">{SUPPORT_EMAIL}</span>
			</a>
			<a
				href={SUPPORT_TEL_URL}
				class="flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 text-body-sm text-on-surface transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
			>
				<Phone class="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
				<span>{SUPPORT_PHONE_DISPLAY}</span>
			</a>
			<a
				href={SUPPORT_WHATSAPP_URL}
				target="_blank"
				rel="noopener noreferrer external"
				class="flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 text-body-sm text-on-surface transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
			>
				<MessageCircle class="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
				<span>WhatsApp · {SUPPORT_PHONE_DISPLAY}</span>
			</a>
		</div>
	</section>

	<section aria-label="Follow for updates" class="min-w-0 rounded-xl border border-surface-glass-border bg-surface-container p-5 md:p-6">
		<h2 class="font-display text-headline-md text-on-surface">Follow for updates</h2>
		<SocialLinks />
	</section>
</div>
