import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

/** The organizer ledger the scan load reads through `/api/organizer`. */
const ledger = vi.hoisted(() => ({ payload: { events: [] as unknown[] } }));

import { load } from '../../src/routes/(app)/organizer/scan/+page';
import ScanPage from '../../src/routes/(app)/organizer/scan/+page.svelte';
import OrganizerPage from '../../src/routes/(app)/organizer/+page.svelte';
import type { EventItem } from '$lib/types';

/**
 * The organizer payload the console loads. Built inline (datasource is mocked
 * here) but complete: every stats money field the console renders must exist.
 */
const payloadFor = (events: EventItem[] = []) => ({
	events,
	stats: {
		revenue: 0,
		netRevenue: 0,
		refunds: 0,
		refunded: 0,
		revenueDeltaPct: null as number | null,
		checkedIn: 0,
		capacity: 0,
		orders: 0,
		soldPct: 0,
		soldLastHour: 0,
		payout: 0,
		held: 0
	},
	settlements: {},
	checkins: [],
	orders: []
});

const gatedEvent = {
	id: 'e-rooftop',
	slug: 'yaba-rooftop-sessions',
	title: 'Yaba Rooftop Sessions',
	startsAt: new Date().toISOString(),
	venue: 'Rooftop @44',
	city: 'Lagos',
	tiers: [{ id: 'tier-gen', name: 'General', price: 12_000, sold: 3, capacity: 10 }],
	gates: [{ id: 'gate-0', name: 'Gate 1', modes: ['QR'], staff: [] }]
} as unknown as EventItem;

type ScanLoad = { organizer: { events: EventItem[] }; initialEventId: string };

const fetchLedger = vi.fn(async () => new Response(JSON.stringify(ledger.payload)));

const loadPage = (query = '') =>
	load({
		fetch: fetchLedger,
		url: new URL(`http://localhost/organizer/scan${query}`)
	} as never) as Promise<ScanLoad>;

/** Layout data every (app) route receives. */
const layoutData = {
	session: { userId: 'u-ada', email: 'ada@owltside.app', handle: 'adaobi', name: 'Ada Obi', role: 'organizer' as const },
	demoMode: true,
	operatingIdentity: 'organizer' as const,
	currentProfile: null,
	followingIds: [],
	unread: 0,
	inboxUnread: 0,
	followLoadError: false
};

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
	vi.unstubAllGlobals();
});

describe('gate scanner readiness', () => {
	it('stays open instead of redirecting when no event exists yet', async () => {
		ledger.payload = payloadFor();

		const result = await loadPage();

		expect(result.organizer.events).toEqual([]);
		expect(result.initialEventId).toBe('');
	});

	it('prefers the requested event, then an event that has a gate configured', async () => {
		const withoutGate = { id: 'e-plain', title: 'Plain Event', gates: [] } as unknown as EventItem;
		ledger.payload = payloadFor([withoutGate, gatedEvent]);

		expect((await loadPage()).initialEventId).toBe('e-rooftop');
		expect((await loadPage('?eventId=e-plain')).initialEventId).toBe('e-plain');
	});

	it('opens the security-token step when there is no event at all', () => {
		render(ScanPage, {
			props: {
				data: { ...layoutData, organizer: payloadFor(), initialEventId: '' }
			}
		});

		// Same first step as a fully set-up event: verify the security token.
		expect(screen.getAllByText(/Verify Security Token/i).length).toBeGreaterThan(0);
		expect(screen.getAllByText(/Terminal mode/i).length).toBeGreaterThan(0);
		expect(screen.getAllByLabelText(/^Digit \d$/).length).toBeGreaterThanOrEqual(6);
		expect(screen.queryByText(/No event to scan yet/i)).toBeNull();
	});

	it('opens the security-token step when the event has no gate configured yet', () => {
		render(ScanPage, {
			props: {
				data: {
					...layoutData,
					organizer: payloadFor([{ id: 'e-plain', title: 'Plain Event', gates: [] } as unknown as EventItem]),
					initialEventId: 'e-plain'
				}
			}
		});

		expect(screen.getAllByText(/Verify Security Token/i).length).toBeGreaterThan(0);
		expect(screen.getAllByText(/Terminal mode/i).length).toBeGreaterThan(0);
		expect(screen.queryByText(/no gate yet/i)).toBeNull();
	});

	it('arms the scanner for an event that already has a gate', () => {
		render(ScanPage, {
			props: {
				data: {
					...layoutData,
					organizer: payloadFor([gatedEvent]),
					initialEventId: 'e-rooftop'
				}
			}
		});

		expect(screen.getAllByText(/Verify Security Token/i).length).toBeGreaterThan(0);
		expect(screen.queryByText(/No event to scan yet/i)).toBeNull();
	});

	it('keeps the dashboard scanner entry point usable before any event exists', () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response(JSON.stringify(payloadFor())))
		);

		render(OrganizerPage, {
			props: { data: { ...layoutData, payload: payloadFor() } }
		});

		const scannerLinks = screen.getAllByRole('link', { name: /Open Ticket Scanner/i });
		expect(scannerLinks.length).toBeGreaterThan(0);
		expect(scannerLinks[0].getAttribute('href')).toBe('/organizer/scan');

		const desktopLink = screen.getAllByRole('link', { name: /Open Camera QR Scanner/i });
		expect(desktopLink.length).toBeGreaterThan(0);
		expect(desktopLink[0].getAttribute('href')).toBe('/organizer/scan');
	});

	it('copies just the terminal link until a PIN is generated, then includes that PIN', async () => {
		const user = userEvent.setup();
		let finishGeneration!: (response: Response) => void;
		const tokenResponse = new Promise<Response>((resolve) => { finishGeneration = resolve; });
		const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
			if (String(url).includes('/api/organizer/gate-token')) {
				// No event or gate to scope to — an empty body asks for the
				// organizer's standalone terminal PIN.
				expect(JSON.parse(String(init?.body ?? '{}'))).toEqual({});
				return tokenResponse;
			}
			return new Response(JSON.stringify(payloadFor()));
		});
		vi.stubGlobal('fetch', fetchMock);

		render(OrganizerPage, {
			props: { data: { ...layoutData, payload: payloadFor() } }
		});

		const link = `${location.origin}/organizer/scan`;
		const copy = screen.getAllByRole('button', { name: 'Copy scanner link' })[0];
		await user.click(copy);
		expect(await navigator.clipboard.readText()).toBe(link);

		const generateButtons = screen.getAllByRole('button', { name: /Generate PIN/i });
		expect(generateButtons.length).toBeGreaterThan(0);
		for (const button of generateButtons) expect(button).not.toBeDisabled();

		await user.click(generateButtons[0]);
		expect(copy).toBeDisabled();
		finishGeneration(Response.json({ gate: null, code: '424242' }));
		await screen.findAllByText('424242');
		await user.click(screen.getAllByRole('button', { name: 'Copy link & PIN' })[0]);
		expect(await navigator.clipboard.readText()).toBe(`${link}\nPIN: 424242`);
		expect(fetchMock.mock.calls.filter(([url]) => url === '/api/organizer/gate-token')).toHaveLength(1);
	});

	it('pastes the displayed, rotated gate PIN rather than digits from the event URL', async () => {
		const user = userEvent.setup();
		const event = {
			...gatedEvent,
			id: 'e-987654',
			gates: [
				...(gatedEvent.gates ?? []),
				{ id: 'gate-2', name: 'Gate 2', modes: ['QR'], staff: [] }
			]
		};
		const payload = payloadFor([{ ...gatedEvent, id: 'e-no-gates', gates: [] }, event]);
		const issuePin = vi.fn().mockReturnValueOnce('654321').mockReturnValueOnce('001234');
		vi.stubGlobal('fetch', async (url: string, init?: RequestInit) =>
			Response.json(url === '/api/organizer/gate-token'
				? { code: issuePin(JSON.parse(String(init?.body))) }
				: payload)
		);
		const dashboard = render(OrganizerPage, { props: { data: { ...layoutData, payload } } });
		const link = `${location.origin}/organizer/scan?eventId=${event.id}`;
		const mobileButton = (name: string) => screen.getAllByRole('button', { name })[1];
		await user.click(mobileButton('Generate PIN'));
		await screen.findAllByText('654321');

		// A PIN generated for Gate 1 must not be shared for Gate 2.
		const gateSelect = screen.getAllByRole('combobox', { name: 'PIN gate' })[1];
		await user.selectOptions(gateSelect, 'Gate 2');
		await user.click(mobileButton('Copy scanner link'));
		expect(await navigator.clipboard.readText()).toBe(link);
		await user.selectOptions(gateSelect, 'Gate 1');
		await user.click(mobileButton('Rotate PIN'));
		await screen.findAllByText('001234');
		await user.click(mobileButton('Copy link & PIN'));
		expect(await navigator.clipboard.readText()).toBe(`${link}\nPIN: 001234`);
		expect(issuePin).toHaveBeenCalledTimes(2);
		expect(issuePin).toHaveBeenLastCalledWith({ eventId: event.id, gate: 'Gate 1' });

		dashboard.unmount();
		render(ScanPage, { props: { data: { ...layoutData, organizer: payload, initialEventId: event.id } } });
		await user.click(screen.getAllByLabelText('Digit 1')[1]);
		await user.paste();
		for (const [i, digit] of [...'001234'].entries()) {
			expect(screen.getAllByLabelText(`Digit ${i + 1}`)[1]).toHaveValue(digit);
		}
	});

	it('rejects a link without a PIN instead of filling the pad from its digits', async () => {
		const user = userEvent.setup();
		render(ScanPage, { props: { data: { ...layoutData, organizer: payloadFor(), initialEventId: '' } } });
		await user.click(screen.getAllByLabelText('Digit 1')[0]);
		await user.paste('https://gate42.example/organizer/scan?eventId=e-987654');
		expect(screen.getAllByRole('button', { name: /Arm scanner/i })[0]).toBeDisabled();
		for (const cell of screen.getAllByLabelText(/^Digit \d$/)) expect(cell).toHaveValue('');
		expect(screen.getAllByRole('alert')[0]).toHaveTextContent(/six-digit PIN/i);

		await user.paste('098765');
		expect(screen.getAllByRole('button', { name: /Arm scanner/i })[0]).toBeEnabled();
		expect(screen.getAllByLabelText('Digit 1')[0]).toHaveValue('0');
		expect(screen.queryByRole('alert')).toBeNull();
	});

	it('points the dashboard scanner entry point at the event that has a gate', () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response(JSON.stringify(payloadFor([gatedEvent]))))
		);

		render(OrganizerPage, {
			props: { data: { ...layoutData, payload: payloadFor([gatedEvent]) } }
		});

		const scannerLinks = screen.getAllByRole('link', { name: /Open Ticket Scanner/i });
		expect(scannerLinks[0].getAttribute('href')).toBe('/organizer/scan?eventId=e-rooftop');
	});
});
