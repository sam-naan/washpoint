# WASHPOINT

**Find. Reach. Travel Comfortably.**

A phone-first app that helps road travellers find clean, accessible washrooms nearby and along their route, and lets hotels, dhabas and fuel stations list theirs. Every new listing is checked by an administrator before the public sees it.

- Live app: https://washpoint-six.vercel.app/
- Full technical explanation for judges: [docs/TECHNICAL_GUIDE.md](docs/TECHNICAL_GUIDE.md)

## What is in it

| Role | Screens |
|---|---|
| Everyone | Hero page, emergency finder (no sign-in), about, privacy, terms |
| Traveller | Home, discover (map and list), listing details, route planner, saved, reviews, profile, suggest a washroom |
| Provider | Four-step registration, dashboard, washrooms, availability, reviews, profile |
| Admin | Dashboard, approvals, washrooms, businesses, reports, users, reviews, analytics, activity log |

Stack: React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, TanStack Query, Supabase (Postgres with PostGIS, Auth, Storage, Row Level Security), Geoapify maps with Leaflet, Vercel, Capacitor (Android).

## Run it

```bash
npm install
cp .env.example .env     # fill in the three values
npm run dev
```

| Variable | Where from |
|---|---|
| `VITE_SUPABASE_URL` | Supabase, Project Settings, API |
| `VITE_SUPABASE_ANON_KEY` | Same page. Use the publishable (anon) key. Never use the service-role key. |
| `VITE_GEOAPIFY_API_KEY` | Geoapify dashboard. Restrict the key to your domains. |

Without the Geoapify key the app runs, but maps and routing are disabled. Without the Supabase values a setup notice is shown.

## Database

1. Create a Supabase project (PostGIS is available by default).
2. Run `supabase/migrations/*.sql` in order.
3. Optionally run `supabase/seed.sql`: 13 fictional washrooms along Belagavi to Bengaluru, all marked `is_demo` and shown as **DEMO DATA**. No users, reviews or businesses are invented.

Key rules
- Row Level Security on every table. The public sees only `VERIFIED` listings.
- Trigger functions reset fields people must not set (status, ratings, role, moderation). New listings are always `PENDING`.
- Ratings are computed from approved reviews. The admin inspection score is a separate field.
- One review per person per washroom. Photos: JPG, PNG or WebP up to 5 MB, in the person's own folder.
- Admin changes are written to `admin_audit_log`.
- Nearby search and along-route search are PostGIS functions: `washrooms_nearby` and `washrooms_along_route`.

## Accounts

Nothing is hard-coded. Register through the app: *Find Washroom* for a traveller, *Provide Washroom* for a provider. Supabase email confirmation is on by default, so confirm the email first (or turn "Confirm email" off for testing).

The admin role can only be granted in SQL:

```sql
update public.profiles set role = 'ADMIN' where email = 'admin@your-domain.example';
```

Then log in through either sign-in. It opens the admin area. Approve new listings under Approvals.

## Tests

```bash
npm run test:e2e     # browser tests (starts its own dev server)
npm run audit:ui     # visits every screen as traveller, provider and admin and reports layout and accessibility problems
```

Public screens use the real services. Logged-in flows use a simulated session and a mock for user-specific database calls, so tests never create accounts or change data. Needs Chrome or Edge (set `CHROME_PATH` if it is not found). Details are in the technical guide.

## Deploy

**Vercel:** framework preset Vite. Add the three environment variables in the Vercel dashboard (Settings, Environment Variables). `vercel.json` rewrites every path to `index.html`.

**Supabase:** under Authentication, URL configuration, set the Site URL and redirect URLs to your deployed address.

**Android APK**

```bash
npm run android:sync
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/`. Rebuild it after changing the app. The website can also be installed from Chrome with *Install app*.

## Known limitations

- Listings are fictional demo data. Photos on demo listings are representative stock photos (credits on the About page).
- The interface is English only. The language and accessibility preferences are saved to the profile but not yet applied.
- OpenStreetMap import and push notifications are not built.
- An owner is not blocked from reviewing their own listing, and view counts can be inflated.
- The Android build is a debug build and has not been tested on a physical phone.

Scripts: `npm run dev` · `build` · `typecheck` · `preview` · `test:e2e` · `audit:ui` · `android:sync`
