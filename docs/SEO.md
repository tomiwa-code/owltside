# Owltside search visibility

Scope: the **public web app only**. App-private routes stay out of the index.

## What is crawlable

| Route | Indexed | Purpose |
| --- | --- | --- |
| `/` | yes | Landing page (server-rendered catalogue, FAQ, how it works) |
| `/home` | yes | Live event feed |
| `/explore` | yes | Discovery hub |
| `/explore?zone=<State>` | yes | Long-tail "events in Lagos/Abuja/…" page, self-canonical |
| `/explore?category=<id>` | yes | Long-tail "music events in Nigeria" page, self-canonical |
| `/explore?q=…` + price/gate/date filters | no | `noindex, follow`, canonical → `/explore` |
| `/events/<slug>` | yes | Event page with `schema.org/Event` (NGN offers) |
| `/users/<handle>` | yes | Profile with `ProfilePage` + `Person` |
| `/legal` | yes | Policies |
| `/tickets`, `/inbox`, `/checkout`, `/organizer`, `/settings`, `/profile`, `/notifications`, `/auth/*`, `/api/*` | no | `X-Robots-Tag: noindex, nofollow` |

`/sitemap.xml` and `/robots.txt` are generated, not static.

## Where the code lives

| File | Role |
| --- | --- |
| `src/lib/seo/site.ts` | Brand facts, titles/descriptions, canonical origin, JSON-LD builders (Organization, WebSite + SearchAction, Event, ProfilePage/Person, BreadcrumbList, ItemList, FAQPage) |
| `src/lib/seo/Seo.svelte` | One `<svelte:head>` per page: title, description, canonical, robots, Open Graph, Twitter card, JSON-LD |
| `src/lib/components/SiteFooter.svelte` | Descriptive internal links (cities, categories, policies) on `/`, `/home`, `/explore` |
| `src/lib/server/seo-data.ts` | Server-side catalogue reads for landing page + sitemap (no JS needed to see content) |
| `src/lib/utils/location-facets.ts` | Maps "Victoria Island, Lagos" → `Lagos` so city links never dead-end |
| `src/routes/sitemap.xml/+server.ts` | XML sitemap of public pages, events, profiles and live city/category facets |
| `src/routes/robots.txt/+server.ts` | robots.txt with a `Sitemap:` line derived from the live origin |
| `src/hooks.server.ts` | `x-robots-tag: noindex` on every non-public HTML route |
| `static/og-image.png` | 1200×630 social card used by OG/Twitter and as the Organization image |

Every title, description, canonical and JSON-LD block comes from the same
module, so they cannot drift.

## Deploy checklist

1. **Set `PUBLIC_APP_URL`** to the production origin (`https://owltside.com`).
   It is the base of every canonical, OG URL, `@id` and sitemap entry. Without
   it the request origin is used, which is correct locally but wrong behind a
   proxy that rewrites the host.
2. **Search Console**: add the domain property, submit
   `https://<origin>/sitemap.xml`, and request indexing for `/`, `/explore` and
   two or three event pages.
3. **Bing Webmaster Tools**: same sitemap submission.
4. **Rich Results Test** (`search.google.com/test/rich-results`) on one event
   URL — expect Event (with offers), FAQ and breadcrumbs to validate.
5. **Social previews**: paste an event URL into the X card validator and send it
   to yourself on WhatsApp. Both should show `og-image.png` (or the poster) and
   the event title.

## About sitelinks (the Sanity-style result)

Sitelinks under a brand result cannot be declared. Google derives them from:

- a strong `WebSite` + `SearchAction` block (present on `/`, `/home`, `/explore`),
- a crawlable internal link graph — the footer and the landing-page city /
  category hub exist for exactly this,
- short, distinct destinations with matching anchor text (`Explore events`,
  `Event feed`, `Legal & policies`).

The implementation gives Google those inputs; whether and when they appear is
Google's decision, so keep the footer links descriptive and stable rather than
renaming them to fit a visual mock.

## Verifying locally

```bash
npm run build && DEMO_MODE=true npm run preview   # production output, demo data
curl -s localhost:4173/ | grep -o '<title>[^<]*'
curl -s localhost:4173/explore | grep -o 'rel="canonical"[^>]*'
curl -s localhost:4173/events/pulse-ai-summit-lagos | grep -c 'application/ld+json'
curl -s localhost:4173/sitemap.xml | grep -c '<loc>'
curl -sI localhost:4173/tickets | grep -i x-robots
```

`tests/unit/seo.test.ts` locks the route policy, the sitemap/robots contract,
the JSON-LD shape and the OG image dimensions.
