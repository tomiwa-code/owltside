import type { EventItem } from '$lib/types';
import { NIGERIAN_STATES } from '$lib/constants/nigeria-states';

/**
 * Location facets for the public event catalogue.
 *
 * `explore?zone=` filters by state, but an event's `city` is often a
 * neighbourhood ("Victoria Island, Lagos"). These helpers bridge the two so
 * every city link the site renders lands on a non-empty, correctly filtered
 * view — and so the footer/landing links are never dead ends.
 */

/**
 * The state / metro an event belongs to, because that is the value
 * `explore?zone=` filters on — "Victoria Island, Lagos" becomes "Lagos".
 * Abuja is reported as "Abuja" (the FCT is deliberately not one of the 36
 * states, but it is how both attendees and the city picker name it).
 */
export function stateOf(event: Pick<EventItem, 'city' | 'venue'>): string {
	const raw = `${event.city ?? ''} ${event.venue ?? ''}`.toLowerCase();
	const parts = (event.city ?? '')
		.split(',')
		.map((part) => part.trim())
		.filter(Boolean);
	if (/\b(abuja|fct)\b/.test(raw)) return 'Abuja';
	if (/\bport harcourt\b/.test(raw)) return 'Rivers';
	for (const part of [parts[parts.length - 1], ...parts]) {
		const match = NIGERIAN_STATES.find((state) => state.toLowerCase() === part?.toLowerCase());
		if (match) return match;
	}
	const swept = NIGERIAN_STATES.find((state) => raw.includes(state.toLowerCase()));
	return swept ?? parts[parts.length - 1] ?? '';
}

export function cityFacets(events: EventItem[]): Array<{ city: string; count: number }> {
	const counts = new Map<string, number>();
	for (const event of events) {
		const state = stateOf(event);
		if (!state) continue;
		counts.set(state, (counts.get(state) ?? 0) + 1);
	}
	return [...counts]
		.map(([city, count]) => ({ city, count }))
		.sort((a, b) => b.count - a.count || a.city.localeCompare(b.city))
		.slice(0, 8);
}
