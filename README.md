# WASHPOINT — Find. Reach. Travel Comfortably.

Smart washroom discovery and travel assistance. React 19 + TypeScript + Vite + Tailwind, Supabase (Postgres + PostGIS, Auth, Storage, RLS), Geoapify maps (Leaflet).

Three experiences in one app: **Traveller** (`/`, `/discover`, `/route-planner`, `/washroom/:id`, `/emergency`, `/saved`, `/reviews`, `/profile`, `/suggest`), **Business portal** (`/business/*`) and **Admin portal** (`/admin/*`).

## Setup

```bash
npm install
cp .env.example .env     # fill in the three values
npm run dev
```

| Variable | Where from | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase > Project Settings > API | |
| `VITE_SUPABASE_ANON_KEY` | same (anon / publishable key) | Safe in the browser. **Never** use the service-role key here. |
| `VITE_GEOAPIFY_API_KEY` | Geoapify dashboard (myprojects.geoapify.com) | Map tiles, place search and routing. Restrict the key to your domains. |

Without the Maps key the app still runs: lists work, the map shows an "unavailable" state, and route planning is disabled. Without Supabase keys a setup notice is shown.

## Database

1. Create a **new** Supabase project (PostGIS is available by default).
2. Apply `supabase/migrations/*.sql` in order (SQL editor, or `supabase db push`).
3. Optionally run `supabase/seed.sql` — 13 **fictional** washrooms along Belagavi–Bengaluru, all flagged `is_demo` and shown as **DEMO DATA**. No users, reviews or businesses are fabricated.

Key design points
- **RLS everywhere.** Public sees only `VERIFIED` listings. Owners manage only their business's washrooms. Admin is determined by `profiles.role` read in the database (`is_admin()`), never from client data.
- **Trigger guards** stop non-admins from setting `verification_status`, `official_cleanliness`, `role`, `suspended`, moderation status, etc. New listings are always `PENDING`.
- **Ratings are computed** from `APPROVED` reviews by trigger; official inspection score is a separate admin-only field and shown separately in the UI.
- One review per user per washroom (unique constraint). Image uploads: JPG/PNG/WebP ≤ 5 MB, enforced client-side and by the storage bucket; users can only write into their own `<uid>/` folder.
- Admin actions on key tables are written to `admin_audit_log`.
- Route search: `washrooms_along_route(path, corridor_m)` (PostGIS `ST_DWithin` on the route polyline returned by Geoapify Routing) returns distance-from-route and position along the route. Road detour for a stop is computed on demand with a Directions waypoint request.

## Demo accounts (create securely — nothing is hard-coded)

1. In Supabase > Authentication, create three users with passwords of your choosing (traveller, business owner, admin). Or register through the app (choose *Business owner* for the owner).
2. Promote the admin **in SQL only** (the app cannot grant roles):
   ```sql
   update public.profiles set role = 'ADMIN' where email = 'admin@your-domain.example';
   ```
3. Business owners: sign in, open `/business/register`, then add a washroom. Sign in as admin → `/admin/approvals` → Approve. It now appears to travellers.

## Deployment

Vercel: framework preset *Vite*, add the three env vars, and a SPA rewrite of all paths to `/index.html`. Supabase: set Auth > URL Configuration > Site URL and redirect URLs to your deployed domain (needed for email confirmation and password reset).

## Scripts

`npm run dev` · `npm run build` · `npm run typecheck`

## Known limitations
- No licensed photography is bundled; the landing hero is a vector map composition. Add real images under `src/assets`.
- OpenStreetMap import (Source 1) is not implemented; the schema supports `source = 'OSM'` for an import script/Edge Function.
- Map, place search and routing flows need a Geoapify key and a live Supabase project; they were not exercised end-to-end in the build environment.
- UI primitives follow shadcn/ui conventions on Radix but were hand-written, not generated with the shadcn CLI.

## Android APK

```
npm run android:sync
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/`. The website can also be installed from Chrome (Add to Home screen).
