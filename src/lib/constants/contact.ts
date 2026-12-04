/**
 * Official Owltside contact details.
 *
 * Single source of truth for the support email and phone number so the
 * settings UI, help links and legal policies never drift apart. The phone
 * number accepts both voice calls and WhatsApp messages.
 */

export const SUPPORT_EMAIL = 'support@owltside.com';

/** E.164 format, used for `tel:` links. */
export const SUPPORT_PHONE_E164 = '+2349071401036';

/** Human-readable format, used for display text. */
export const SUPPORT_PHONE_DISPLAY = '+234 907 140 1036';

export const SUPPORT_MAILTO_URL = `mailto:${SUPPORT_EMAIL}`;

export const SUPPORT_TEL_URL = `tel:${SUPPORT_PHONE_E164}`;

/** WhatsApp click-to-chat link (`wa.me` expects the number without `+`). */
export const SUPPORT_WHATSAPP_URL = `https://wa.me/${SUPPORT_PHONE_E164.slice(1)}`;

/** Build a `mailto:` link, optionally with a pre-filled subject. */
export function supportMailto(subject?: string): string {
	return subject ? `${SUPPORT_MAILTO_URL}?subject=${encodeURIComponent(subject)}` : SUPPORT_MAILTO_URL;
}
