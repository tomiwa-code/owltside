# Owltside 🦉

Event discovery, instant ticketing and live gate check-in — a mobile-first,
installable **PWA** built with **SvelteKit 2 + Svelte 5 (runes)**, **TypeScript**,
**Tailwind CSS v4** and **Embla Carousel**, backed by **Supabase** (Postgres +
Auth + Realtime) with **Paystack** payments.

The UI implements the provided design sources exactly (the “Evently Pulse”
visual language: deep-slate glassmorphism, Space Grotesk / Inter /
JetBrains Mono, indigo `#c0c1ff` primary, coral/cyan accents).

## Search visibility (public web only)

Only the public web surface is crawlable, and it is crawlable **without
JavaScript** — the landing page, event pages and sitemap are server-rendered so
Googlebot, Bingbot and social preview agents see real content on the first byte.

| Surface | Indexed | What it ships |
| --- | --- | --- |
| `/` | yes | Server-rendered catalogue, FAQ, `Organization`, `WebSite` + `SearchAction`, `ItemList`, `FAQPage` |
| `/home` | yes | Live feed, `ItemList` of what is on |
| `/explore` | yes | Hub, `ItemList` |
| `/explore?zone=Lagos`, `/explore?category=music` | yes | Long-tail city/category pages, self-canonical |
| `/explore?q=…`, price/gate filters | no | `noindex, follow`, canonical back to `/explore` |
| `/events/[slug]` | yes | `schema.org/Event` with NGN offers, `FAQPage`, breadcrumbs |
| `/users/[handle]` | yes | `ProfilePage` + `Person`, links to hosted events |
| `/legal` | yes | Policies, `Organization`, breadcrumbs |
| `/tickets`, `/inbox`, `/checkout`, `/organizer`, `/settings`, `/profile`, `/notifications`, `/auth/*`, `/api/*` | no | `X-Robots-Tag: noindex, nofollow` + `Disallow` in robots.txt |

Everything is derived from one module (`src/lib/seo/site.ts`) and one component
(`src/lib/seo/Seo.svelte`), so the title, description, canonical, Open Graph
card and JSON-LD cannot drift apart. `/sitemap.xml` and `/robots.txt` are
generated from the same data (the sitemap only lists pages that actually exist,
including live city/category facets).

**Deploy checklist**

1. Set `PUBLIC_APP_URL` to the real origin (e.g. `https://owltside.com`) — it is
   the source of every canonical and Open Graph URL.
2. Submit `https://<origin>/sitemap.xml` in Google Search Console and Bing Webmaster
   Tools, and verify the domain property.
3. Check a rich result for one event in the
   [Rich Results Test](https://search.google.com/test/rich-results).
4. Sitelinks under the brand result are earned, not declared: Google builds them
   from an internal link graph plus `WebSite`/`SearchAction` data. The footer,
   the landing-page city/category hub and the sitemap exist to feed that graph —
   links there should stay descriptive (`/explore?zone=Lagos`, not "click here").

Preview OG cards locally at `http://localhost:5173/og-image.png` (1200×630).

## Run it

```bash
npm install
npm run dev          # http://localhost:5173  (demo mode, zero config)
npm run test:unit    # vitest
npm run check        # svelte-check / typecheck
npm run build        # production build (Vercel adapter, Node 24)
```

### Demo mode vs live mode

With no env vars the app runs in **demo mode**: seeded Lagos events, simulated
OTP auth (any 6 digits), a sandbox payment harness (Approve / 3-D Secure /
Decline) and a chat peer that replies server-side. Copy `.env.example` →
`.env`, paste your Supabase keys (and optionally Paystack keys) and the same
code paths switch to the live backend — no component changes.

## Going live on Supabase

1. Create a Supabase project.
2. Open **SQL Editor** and paste the files from `supabase/sql/` **in order**:
   - `001_schema.sql` — tables (profiles, events, tickets, orders, conversations, messages, notifications)
   - `002_rls.sql` — row-level security policies
   - `003_functions.sql` — signup trigger, conversation preview trigger, atomic `create_order` RPC
   - `004_realtime.sql` — realtime publication for chat + notifications
   - `005_seed.sql` — starter profiles/events
   - `006_organizer.sql` — gate config, check-ins and organizer policies
   - `007_profile_editing.sql` — banner, interests and 30-day username cooldown fields
   - `008_message_requests.sql` — organizer first-contact requests, RLS, and the accept-to-chat RPC
   - `009_speaker_invite_notifications.sql` — delivers role-specific notifications to invited profiles
   - `010_speaker_invite_responses.sql` — lets invitees accept or decline event roles for their public profiles
   - `011_profile_follows.sql` — persistent relationships, RLS, and atomic follower/following counts
   - `012_event_posters.sql` — requires uploaded poster artwork for all new events
   - `013_ticket_transfer.sql` — ticket transfers and ownership history
   - `014_gate_staff_tokens.sql` — hash-only, expiring PINs for organizer-configured scanner gates
   - `015_conversation_events.sql` — links chats to the event they started from
   - `016_event_broadcast_notifications.sql` — broadcast RPC that delivers organizer
     announcements to every ticket owner
   - `017_profile_operating_identity.sql` — public operating identity on profiles,
     shown under a chat peer's name in conversation lists
   - `018_organizer_scanner_tokens.sql` — organizer-scoped terminal PIN so the
     ticket scanner arms (PIN → camera → scan) even before any event exists
   - `019_shared_staff_scanner.sql` — lets door staff use an organizer's shared
     PIN from their own account (token resolution + staff check-in RPCs)
   - `020_event_promos.sql` — private event promo codes, buyer validation,
     discounted order totals, and atomic max-purchase redemption
   - `021_participant_read_state.sql` — per-participant chat read state, so
     opening a thread only clears the reader's own unread count
   - `022_event_moderation.sql` — event review workflow: `events.status`
     (`draft | pending | published | rejected | suspended`), a public-read RLS
     policy for approved listings only, an owner guard that blocks
     self-publishing, and a ticket-sales guard for unpublished events
   - `023_approval_requests.sql` — `public.approval_requests`: refunds, payouts
     and identity/payout-account verification are filed as `pending`, only the
     admin console (service role) may decide them, an approved refund flips the
     pass to `refunded`, and the requester gets a notification with the note
   - `024_delete_account.sql` — `delete_own_account()` (SECURITY DEFINER) so a
     signed-in user can delete their profile and auth user without the service
     role key ever reaching the browser
   - `025_content_reports.sql` — `public.content_reports`: reports about event
     listings and public profiles land as `open`, insert-only RLS (guests may
     report, clients can never read the queue or resolve a report), a duplicate
     guard and a "report received" notification
   - `031_platform_announcements.sql` — service-role-only, atomic admin
     announcements: one durable send record plus an unread notification for
     every public profile
   - `032_profile_admin_roles.sql` — adds `public.profiles.role`
     (`'user' | 'admin' | 'superadmin'`) with normalization and privilege-escalation
     guards so the Admin console shares the same Supabase login as the main app
   - `033_payment_integrity.sql` — server-authoritative order reservation and settlement
   - `034_tiered_fee_engine.sql`, `035_fee_checkout_integration.sql` and
     `037_fee_quote_config.sql` — [ticket fee setup and troubleshooting](docs/tiered-fees.md)
3. Set env vars in the **public web app** (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
   `PAYSTACK_SECRET_KEY`, `QR_SIGNING_SECRET`) and redeploy.

Auth is email OTP (`signInWithOtp` + `verifyOtp`) via `@supabase/ssr` cookies. Google sign-in uses Supabase OAuth; enable the Google provider and add `/auth/callback` to the allowed redirect URLs.
Chat uses **Supabase Realtime channels** on `messages` inserts (no separate
socket server); demo mode falls back to `useQuery(refetchInterval)` polling.

## Biometric sign-in (temporarily disabled)

Face ID, Touch ID, fingerprint and passkey prompts, enrollment, splash/resume
locks, and biometric preferences are removed. Sign-in continues through email
codes or configured OAuth providers; existing authenticated sessions still work.
The old biometric challenge/register/verify endpoints (including registration
DELETE) return **410 `BIOMETRIC_DISABLED`**, with private, no-store responses,
so older clients cannot issue challenges, register credentials, or unlock.

On their next visit, the app removes legacy biometric browser-storage entries
and cookies without clearing normal authentication or unrelated preferences.
Stored database credentials and migration 026 are intentionally retained for a
possible future re-enable; that migration also supports push/admin features.
No biometric secret is required while the feature is disabled. This does not
remove passkeys saved in a device's password manager, or control biometric
prompts from an external OAuth provider or the operating system.

## Approvals (actions an admin must decide)

Anything the app cannot approve by itself is *submitted*, never self-approved:

| Request | Where it starts | Pending state in the app |
| --- | --- | --- |
| Ticket refund | Refund sheet on `/tickets/[id]` | "Refund pending" chip on the pass + sheet notice; the pass stays valid and scan-able until approved |
| Instant payout | Organizer console (`/organizer`) | "Payout pending approval" on the payout card + settlement section |
| Identity / payout-account verification | Settings → Verification | "Pending review" badge (never "Verified") until an admin approves |
| Anything else | `POST /api/approvals` | Renders through `ApprovalNotice.svelte` |

`GET /api/approvals` returns the viewer's own requests (their decision and note
included), so rejected requests explain themselves on the same screen. The
decisions are made in the admin console's **Approvals** queue — see
`admin/README.md` and `supabase/sql/023_approval_requests.sql`.

## Reporting a listing or a profile

Every event page and public profile carries a flag button that opens a report
modal (`ReportSheet.svelte`):

1. **Violation category** — a dropdown of the relevant violations. Listings and
   profiles get different lists (misleading listing, scam/fake tickets, safety
   concern… versus impersonation, harassment, spam, underage…). The list lives in
   `src/lib/constants/report-categories.ts`, shared by the form and the API.
2. **Additional details** — a textarea (10–1000 characters) that is required, so
   a report never reaches the queue without context.

`POST /api/reports` stores it with `status = 'open'` and returns the report id;
the reporter gets a "Report received" notification and the item shows up in the
admin console's **Reports** queue. Reports are private (the target is never told
who filed one), the organizer of a listing cannot report their own event, and a
profile cannot report itself. Nothing is actioned until a reviewer decides it.

## Appearance (dark / light)

The header (and the auth screens) carry a one-tap moon/sun toggle. It writes
`accessibility.appearance` — the same preference the Settings screen edits — so
both surfaces stay in sync, and `src/app.html` replays the stored value before
first paint so reloads never flash the wrong theme.

## Event review workflow (moderation)

Organizer submissions are never public on creation:

1. **Organizer submits** — the wizard (`/organizer/create`) writes the event with
   `status = 'pending'` and a `submitted_at` timestamp. The event shows up
   immediately on `/organizer` and `/organizer/events/[id]` with a
   **“Pending Approval”** badge, but it is filtered out of `/home`, `/explore`,
   search, public profiles and checkout (the API and DB agree on this).
2. **Admin reviews** — the admin console (`admin/`, `/events`) lists pending
   submissions with title, organizer, date, venue, description and ticket
   tiers, plus **Approve & Publish** and **Reject** (reason required) actions.
3. **Approve & Publish** — the admin app writes `status = 'published'`
   server-side with the Supabase service-role key. The event is on the home and
   explore feeds on the next request, and the organizer badge flips to
   **“Published”**. Rejections store the reason in `moderation_note`; editing a
   rejected event resubmits it as `pending`.

Admin connectivity (server-side only, `admin/.env`):

```bash
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

Without those values both apps run in demo mode: the public app seeds one
“Pending Approval” event for the demo organizer, and the admin console moderates
its seeded pending queue. See `admin/README.md` for details.

## Payments

- **Paystack**: server-side `transaction/initialize` + `transaction/verify`
  (the verify call is the only source of truth for paid status).
- Demo sandbox harness simulates `approve (200)`, `require 3DS`, `decline (402)`.

## Ticket security model

QR payloads are `owltside://t/<code>?s=<hmac>` where the HMAC signs
`code + floor(now/30s)` — the signature rotates every 30 s so screenshots
expire. In live mode the signature is computed/verified server-side
(`QR_SIGNING_SECRET`); the gate scanner recomputes the same window.

## Caching

`src/lib/state/query.svelte.ts` is a tiny TanStack-Query-style cache:
stale-while-revalidate (`staleTime`), polling (`refetchInterval`),
`invalidate(prefix)` with automatic refetch of active queries, deduped
in-flight requests, and optional `localStorage` mirroring (`persist`). Polling is
egress-aware: it pauses while the tab is hidden, skips fresh entries, and backs
off exponentially after a failure. Effects are guarded so they always converge
(no infinite `$effect` loops). SSR loaders render first paint; the cache
refreshes on the client. API routes add HTTP `cache-control: max-age …
stale-while-revalidate` (plus ETags on the public feeds).

**Data-transfer budget:** the public feeds return card-sized rows (no agendas,
FAQs or inline images), every collection is paged, and inline profile/event
images are served from cacheable `/api/media/*` routes. See
[`EGRESS_AUDIT.md`](./EGRESS_AUDIT.md) for the original incident, the fixes and
the verification checklist.

## Structure

```
src/
├─ routes/
│  ├─ +page.svelte                 splash / launch gate
│  ├─ auth/{login,signup,verify}   email OTP flow
│  ├─ api/…                        JSON endpoints for client refresh + PWA caching
│  └─ (app)/
│     ├─ home                      feed: spotlight, Embla rails, trending
│     ├─ explore                   list / map / calendar + filter sheet
│     ├─ events/[slug]             detail, agenda, tiers, sticky checkout dock
│     ├─ checkout                  Paystack + sandbox harness + promo codes
│     ├─ tickets, tickets/[id]     wallet, rotating HMAC QR, transfer/refund
│     ├─ inbox, inbox/[id]         realtime chat
│     ├─ notifications             activity hub
│     ├─ profile                   stats, calendar popover, edit sheet
│     ├─ users/[handle]            community profiles + follow
│     ├─ settings                  identity, prefs, sign-out
│     └─ organizer/…               console, create wizard, scan, events/[id]
├─ lib/
│  ├─ components/                  reusable: Carousel (Embla), Sheet, EventCard,
│  │                                QrPass, TopBar, BottomNav, Chips, Toasts…
│  ├─ state/                       query cache, persisted prefs, toasts
│  ├─ server/                      datasource (demo ⇄ supabase), paystack, seed
│  └─ utils/                       money, dates, HMAC QR, .ics
supabase/sql/                      paste-in-order schema for Supabase
static/                            manifest, service worker, icons, logo
tests/                             vitest unit + component tests
```

## PWA

`static/manifest.webmanifest` + `static/sw.js` (cache-first hashed assets,
network-first navigation with offline shell fallback), install prompt on the
home banner, safe-area insets and a standalone dark theme.

## Testing

`npm run test:unit` — money/fee maths, date + HMAC-window maths,
QR signing/rotation, query cache semantics (staleness, invalidation, dedupe),
demo datasource behaviours (filters, capacity, orders), organizer logic
(event creation, gate check-in verified/duplicate/invalid, console stats, CSV
export), gate-scanner readiness, phone-camera plumbing (availability,
constraint fallbacks, software QR decoding), broadcast announcements and
component renders (EventCard, Chip, Avatar, useQuery probe).

## Organizer side

`/organizer` console (live stats, check-in stream), `/organizer/create` 5-step
wizard (basics → tickets → agenda → gate ops → review & publish),
`/organizer/scan` gate scanner (staff-PIN activation, camera + manual code
entry, offline queue) and `/organizer/events/[id]` management (roster, CSV
export, orders, check-in log). Paste `supabase/sql/006_organizer.sql` for the
check-ins table, gate config and organizer RLS.

### Gate scanner readiness

The dashboard's **Open Ticket Scanner** opens the selected event if it has a
gate, otherwise the first active event with a gate. If no gates are configured,
staff can still use a standalone terminal PIN, even before an event exists.

In **Hardware & Gates**, **Copy scanner link** copies just the URL when no PIN is
shown. After you generate or rotate a PIN, **Copy link & PIN** puts the displayed
six digits on a separate line below the URL. Share the message only with gate
staff. They can paste the whole message or just the PIN into the scanner.

### Broadcast announcements

**Broadcast Announcement** in the console and on `/organizer/events/[id]` posts
a real announcement. The message is written to the notification hub of every
ticket owner of that event (valid and already checked-in passes), and the
organizer sees how many holders were reached. In live mode this uses
`broadcast_to_event_holders` — apply `supabase/sql/016_event_broadcast_notifications.sql`
so the RPC exists; without it the server falls back to inserting the
notifications directly.

Administrators can also open **Notifications → Send announcement** in the
separate admin app to deliver a platform-wide update to every public profile.
Apply `supabase/sql/031_platform_announcements.sql`; its service-role-only RPC
stores the send history and fans out unread notifications atomically. Every
platform and organizer announcement in the public Activity Hub ends with
**Follow for updates** and the shared Instagram, X, and TikTok links.

### Phone camera scanning

Arming the gate scanner and tapping **Start camera** opens the phone's rear
camera and reads the ticket QR (`owltside://t/<code>?s=<signature>`). The
plumbing lives in `src/lib/utils/qr-scanner.ts`:

- `cameraAvailability()` reports whether the browser can open a camera at all
  (secure context, camera API, preview frame) before the organizer taps.
- `openCameraStream(video)` asks for the rear camera (`facingMode:
  environment`) and falls back to looser constraints when a device rejects
  them, so an `OverconstrainedError` no longer kills the camera. Failures are
  mapped to a readable reason: blocked permission, no camera, insecure
  connection, preview frame.
- `createQrDetector()` uses the browser's native `BarcodeDetector` when it
  exists and otherwise falls back to a software decoder (`jsqr`) that reads a
  downscaled frame from an offscreen canvas — iOS Safari and Firefox have no
  native detector and would otherwise open the camera without ever reading a
  code.
- A preview that refuses to autoplay (iOS asks for a tap) shows **Tap to start
  the camera preview** instead of a black box, and a dropped frame never stops
  the camera. Manual ticket-code entry stays available as the fallback.

`getUserMedia` only exists in a secure context: over plain `http://<lan-ip>`
the scanner says so and points at `https` or `localhost`.


## Profile, discovery, and publishing updates

- The home-feed navigation is shared by every authenticated-app route through `AppHeader`.
  It uses the current saved profile and updates immediately after a photo crop, including
  on Notifications. Local photo/name drafts are scoped to the signed-in account.
- Follow/unfollow uses `profile_follows`, not localStorage. Counts are maintained by database
  triggers; a unique relationship key prevents duplicate follows. Apply migration **011**
  before deploying the frontend. It reconciles old display-only counts to actual relationships.
  Browser-only follows from earlier versions cannot be reliably attributed to an account and
  are deliberately not silently imported. Connection drawers load real users with pending,
  empty, error, and retry states. In zero-config demo mode these relationships are held in
  server memory (survive browser refresh, **not a server restart**); use Supabase for durability.
- Explore searches real event/venue records and profile names, handles, and cities. Venue
  results are grouped from actual events, not a separate invented venue directory.
- Event drafts start empty. Publishing requires an authenticated organizer, real event details,
  valid dates/ticket tiers, and a JPEG/PNG/WebP flyer. Uploads open the resize/crop sheet before
  use. The server decodes the bytes, rejects corrupt/oversized/tiny images, strips metadata,
  and normalizes the poster to a JPEG up to 1600 × 900. The validated image is persisted in
  `events.cover.src` and displayed consistently by `Cover`. Apply migration **012** for the
  database insert guard. Existing seed/legacy artwork is readable, but new events cannot use it.
  Unpublished drafts remain only on the current page; no fake autosave success is reported.
- Enhanced form buttons share pending feedback and double-submit prevention, including
  submit buttons rendered outside forms (sheet footers). Network-driven follow/request,
  scanner, and cache actions also expose pending states.

Regression checks: `npm run check`, `npm test`, `npm run build`, and
`npm run test:e2e -- tests/e2e/app-regressions.spec.ts` (requires Playwright Chromium).
For an existing Chromium binary, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its path.

### Switching your own role

Use **Profile → Switch role**, or **Settings → Operating Identity**, to choose
Attendee, Organizer, or Guest. The active role updates shared navigation and
organizer-route access. Your account, tickets, and profile are retained in Guest
mode, so you can switch back without signing in again. Role switching shows a
pending state, prevents concurrent submissions, and reports save failures without
changing the selected mode.

In live mode this preference is saved in Supabase Auth user metadata as
`operating_identity` and restored from the authenticated user on each request
(including another device). No new SQL migration is needed for role switching.
Demo mode uses the existing HTTP-only identity cookie. This is a view preference,
not an admin role: database ownership and RLS still control access to event data.

### Live Google sign-in configuration

Google uses a server-side PKCE exchange and an exact, same-origin callback at
`https://<your-app-host>/auth/callback` (no query string). In Supabase Authentication:

- Enable the Google provider and configure its client ID/secret there, not in browser code.
- Set **Site URL** to your canonical production URL and add the exact app callback
  to **Redirect URLs**; for `https://owltside.vercel.app`, that is
  `https://owltside.vercel.app/auth/callback`.
- Add callbacks for any preview/custom hosts you actually sign in from as well.
  Start and finish on the same host/browser; the PKCE verifier is a host-scoped cookie.
- In Google Cloud, the authorized redirect URI is the **Supabase provider callback**
  shown in the Google provider settings (`https://<project-ref>.supabase.co/auth/v1/callback`),
  not the Owltside `/auth/callback` URL. Make sure Google test users/publishing status
  permit the account attempting login.
- Ensure the deployed app has `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY`
  for that same project, and deploy the branch containing these changes.

The callback reports exchange failures instead of silently opening a guest session.
Same-host returns to `/` are recovered if Supabase falls back to Site URL, but that
cannot repair a callback sent to a different host (where the verifier cookie is absent).
Never share callback codes, access/refresh tokens, provider secrets, or cookie values
when reporting a login error; share only the host, failing step, and visible error text.

## Admin control plane

The internal admin workspace lives in its own app at [`admin/`](admin/README.md)
(port 5174, separate deployment). It covers event moderation, KYB/Paystack
subaccounts, the user directory, HMAC pass inspection, the order/refund ledger,
gate check-in operations, settlements, moderation, the immutable audit trail,
staff access control and platform settings.

```bash
cd admin
npm install
npm run dev      # http://localhost:5174
```

The public app does not link to the admin app — it is reached directly at its
deployment URL, and the admin sidebar links back via `PUBLIC_APP_URL`.

### Verification and admin-requested updates

Apply `supabase/sql/030_admin_verification_lifecycle.sql` **after migration 029**
when upgrading an existing project (also included in `000_full_schema.sql` for
fresh setups), then deploy both apps against that same database.

- Phone numbers are submitted directly for admin approval; there is no phone OTP.
- Phone, identity and payout checks use the latest server review record, never
  device-local verification flags. Approved checks have no self-service re-verify button.
- In Admin → Users, the profile verification panel shows email confirmation from
  Supabase Auth's `email_confirmed_at`, separately from identity/KYC status.
- An admin with mutation privileges can use **Re-verify** on an approved identity
  or payout-account check and provide a reason. The user is notified and can submit
  new details in Settings → Verification. Old approvals remain in the history;
  the selected check and profile tick are reset until fresh details are approved.
- The new service-role-only RPC and database guard enforce this workflow even for
  direct API calls. An outstanding admin request is shown as **Awaiting user**, not
  as a pending submission that could be approved before the user responds.

### Unified Admin authentication & role management

The Admin console uses the **same Owltside account login** as the main app
(Email 6-digit OTP verification code + Google OAuth via Supabase Auth) — there
are no dummy or fixed admin credentials.

1. Apply `supabase/sql/032_profile_admin_roles.sql` (included in
   `000_full_schema.sql` for fresh installs).
2. In Supabase **Table Editor → `public.profiles`**, set your account's `role`
   column to `superadmin` (typing `super admin` is normalized automatically).
3. Sign in at `/login` on the Admin app using your main-app email code or Google
   account. Any account whose `role` is not `admin` or `superadmin` is denied
   access with an error.
4. Open **Roles & Admins** (`/staff`) as a Super Admin to assign `Admin` (or
   `Super Admin`) access to existing or new users. See
   [admin setup](admin/README.md#unified-admin-authentication--roles).
