# EventDrop

Micro-event discovery for Singapore. The small things mainstream platforms miss: free outdoor cinema nights, pop-up markets, community runs, library talks, heritage walks, HDB estate events and indie art shows.

Set a postcode and a few interests, get a clean weekly digest of what is happening near you. Organizers list events for free. No ads, no clutter.

## Stack

- Next.js 14 (App Router) + TypeScript strict
- Supabase (Postgres, Auth, Storage, RLS)
- Mapbox GL JS for the map view and geocoding
- Postgres full text search (`pg_trgm`) for titles, descriptions and venues
- Resend for the weekly digest email
- Web Push for day-before reminders
- Vercel Cron for the scheduled jobs
- Tailwind CSS

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (browser + server) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Cron jobs, view counter, reading auth emails |
| `RESEND_API_KEY` | Sending the weekly digest |
| `CRON_SECRET` | Bearer token that protects the cron routes |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Map view and address geocoding |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Web push reminders |
| `NEXT_PUBLIC_APP_URL` | Absolute links inside the digest email |

The app degrades gracefully when optional keys are missing: no Mapbox token shows a map placeholder, no VAPID keys disables push, no Resend key skips the digest send.

### Database

Run the migrations in `supabase/migrations` against your project, in order:

1. `001_initial_schema.sql` - tables, indexes, RLS, the saves-counter and view-counter functions, and the `event-images` storage bucket.
2. `002_seed_events.sql` - a dozen realistic public events around Singapore so the map and list have something to show on day one.

You can paste them straight into the Supabase SQL editor, or use the Supabase CLI.

## How it works

### Discovery

`lib/discovery/find-nearby-events.ts` narrows candidates with an index-friendly bounding box (PostgREST has no `ST_Distance` over the wire), then sorts the survivors by real haversine distance. Results are grouped by day in the list view and plotted as category-coloured pins on the map. Text search uses `websearch_to_tsquery` against the generated `search_vector` column.

### Weekly digest

`app/api/cron/weekly-digest/route.ts` runs daily and emails only the subscribers whose chosen `digest_day` is today, with the next seven days of nearby events. The email is inline-styled HTML built in `lib/email/digest.ts` so it survives Gmail and Outlook.

### Day-before reminders

`app/api/cron/day-before/route.ts` looks for saved events starting tomorrow and pushes a reminder to users who opted in. The service worker lives in `public/sw.js`.

### Organizer flow

`/organize` lists your events with view and save counts. `/organize/new` is the submission form: type an address, search it against Mapbox to pin the location and pull the postal code, upload a cover image to Supabase Storage, preview the card, then publish or save as a draft.

## Project layout

```
app/
  (auth)/        login, signup
  (app)/         discover, events/[id], saved, organize, settings
  api/           discover, events, preferences, geocode, cron
components/       events, discover, settings, Nav
lib/
  supabase/      browser, server, admin, middleware clients
  discovery/     bounding-box + haversine search
  email/         digest HTML builder
  categories, distance, districts, format, geocode, push, types
supabase/migrations/
```

## Monetization

Free listings are the growth model. Later: featured listings in the digest, and a single clearly-labelled weekly digest sponsor. No ticketing, no RSVP, no social graph - that is deliberately out of scope.

## Deploy

Push to Vercel, set the env vars, and the cron jobs in `vercel.json` register automatically. Point the `digest@eventdrop.sg` sender at a verified Resend domain before going live.
