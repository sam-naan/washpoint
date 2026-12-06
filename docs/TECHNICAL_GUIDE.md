# WASHPOINT: Technical Guide

*Find. Reach. Travel Comfortably.*

One file that explains what WASHPOINT is, how it is built, what works, what does not, and how to answer technical questions about it.

| | |
|---|---|
| Live app | https://washpoint-six.vercel.app/ |
| Source code | https://github.com/sam-naan/washpoint |
| Android app | Debug APK built from the same code (see section 12) |
| Demo area | Belagavi to Bengaluru, Karnataka, India |

---

## 1. At a glance

**What it is.** A phone-first app for road travellers. A traveller can find a washroom nearby or along a route and see whether it is open, free or paid, clean, and what facilities it has. A hotel, dhaba or fuel station can list its own washroom. An administrator checks every new listing before the public sees it.

**Three kinds of user**

| User | What they do |
|---|---|
| Traveller | Search, map, filters, route planner, listing details, save, review, report, emergency finder |
| Provider (hotel, dhaba, fuel station) | Four-step registration with photos, dashboard, open or closed status, reply to reviews |
| Admin | Approve or reject listings and businesses, remove photos, handle reports, hide reviews, suspend users, view analytics |

**Size of the project**

| Item | Count |
|---|---|
| Application code (`src/`) | about 3,750 lines in 54 files, TypeScript and React |
| Screens (routes) | 28 |
| Database | 12 tables, 11 enumerated types, 36 security policies, 18 custom functions |
| Automated tests | 33 browser tests plus an audit of all 33 screens (section 11) |
| Third-party services | Supabase, Geoapify, Vercel (and Google Maps for a directions link only) |

**Honest status.** Everything a traveller does works with live data. Provider registration with photo upload has been run for real against the live database. The admin screens and the review and report flows are built and covered by the automated tests (with a simulated sign-in), but they have not yet been used by several real accounts. See section 13.

---

## 2. The problem and the idea

On a long road trip it is hard to know where a usable washroom is. Maps list places but say nothing about whether the washroom is open, clean, accessible or free. Business owners have no simple way to say "our washroom is available to travellers".

WASHPOINT puts both sides in one app:

1. **Travellers** get a trustworthy picture before they stop: photos, facilities, hours, entry fee, ratings, and how recently the information changed.
2. **Providers** get a simple way to be found, with a verified badge once an admin has checked them.
3. **Trust comes from two separate signals**: ratings computed from traveller reviews, and an inspection score that only an admin can set. They are never mixed.

---

## 3. Three-minute demo script

1. **Open the app.** The logo animation plays (pin drops, toilet assembles, name opens out). Tap to skip.
2. **Hero page.** Swipe the cards (route, photos, features, how it works, for providers). Two big buttons: *Find Washroom* and *Provide Washroom*. A red link offers the emergency finder with no sign-in.
3. **Emergency.** Tap *Urgent*, allow location. It lists the nearest open washroom first, with distance and a navigate button.
4. **Sign up as a traveller.** *Find Washroom*, then *Sign up*. (Supabase email confirmation is on, so confirm the email first.)
5. **Home.** Search bar, *Find Washroom*, *Emergency*, route planning, and top-rated places with photos.
6. **Explore.** Map with clustered pins, a bottom sheet list, filters (open now, free, facilities, cleanliness).
7. **Open a listing.** Photos, entry and hours, facilities, source and last update, directions, save, share, review, report.
8. **Route planner.** Belagavi to Hubballi. Washrooms within a chosen distance of the road, in travel order, with an optional detour estimate.
9. **Provider.** Sign out, *Provide Washroom*, sign up, four-step setup (business, location with address search, facilities and hours, photos), then the dashboard.
10. **Admin.** Log in with an admin account: needs-attention list, approve the new listing, and it appears for travellers.

*Demo data note.* The 13 listings are fictional, labelled **DEMO DATA**, and use representative photos from Wikimedia Commons (credited on the About page).

---

## 4. Features and their status

**Working** means it runs against the live backend and is covered by the automated tests. **Built** means the code is complete and tested with a simulated sign-in, but has not been exercised by many real accounts yet.

| Area | Feature | Status |
|---|---|---|
| First visit | Hero page, animated deck, logo animation on every open | Working |
| Accounts | Sign up and log in for travellers and providers, role chosen at sign-up | Working |
| Accounts | Password reset by email | Built |
| Discover | Map, clustering, list, text search, filters | Working |
| Listing | Photos, facilities, hours, entry fee, source, directions, save, share | Working |
| Route planner | Route by car, two-wheeler or walking, washrooms along the road, detour estimate | Working (detour estimate built) |
| Emergency | Nearest open washroom without an account | Working |
| Reviews | Three ratings, comment, photos, one review per person per washroom | Built |
| Reports | Report wrong or abusive information | Built |
| Saved places | Saved list with remove | Working |
| Profile | Name, phone, photo, language and accessibility preferences, activity, log out | Working |
| Suggest a washroom | Community suggestion that waits for approval | Built |
| Provider | Four-step registration with photos and address search | Working (run against the live database) |
| Provider | Dashboard, setup checklist, open or closed status, edit, reviews, replies | Built |
| Admin | Approvals, listings, businesses, reports, users, reviews, analytics, activity log | Built |
| Install | Installable web app, Android APK | Working (APK not yet tested on a phone) |

**Partial or not done**

| Item | State |
|---|---|
| Language setting | Saved in the profile, but the app is shown in English only |
| Accessibility preferences | Saved in the profile, not yet used to filter results |
| Offline use | Only the app shell is cached, not washroom data |
| OpenStreetMap import | Not built (the data model supports it) |
| Push notifications | Not built |

---

## 5. Architecture

There is **no custom server**. The React app talks directly to Supabase (database, login, file storage) and to Geoapify (maps, search, routes). Security is enforced inside the database, so a browser cannot do more than its role allows.

```
  Phone or browser                                   Hosted services
 +--------------------------+                      +---------------------------+
 |  React app (TypeScript)  |  HTTPS, public key   |  Supabase                 |
 |                          | -------------------> |   Auth (email, password)  |
 |  Web / PWA  (Vercel)     |                      |   Postgres + PostGIS      |
 |  Android APK (Capacitor) |                      |   Row Level Security      |
 |                          |                      |   Storage (photos)        |
 |  Role-based screens:     |                      +---------------------------+
 |   traveller, provider,   |
 |   admin                  |  HTTPS, public key   +---------------------------+
 |                          | -------------------> |  Geoapify                 |
 +--------------------------+                      |   map tiles, place search |
            |                                      |   geocoding, routing      |
            | link only (no key)                   +---------------------------+
            v
      Google Maps app (turn-by-turn directions)
```

**Why this shape.** A hackathon team can ship a secure, real product without writing and hosting a server. Postgres rules do the access control, and PostGIS does the geographic search.

**Request flows**

| Flow | What happens |
|---|---|
| Sign up | The app calls Supabase Auth. A database trigger creates a profile row. The role is `USER`, or `BUSINESS_OWNER` if the person chose provider. `ADMIN` can never be chosen from the app. |
| Nearby search | The app calls the `washrooms_nearby` database function with a point and radius. PostGIS returns ids and distances. The app then loads the full records. |
| Along a route | The app asks Geoapify for the route line. It sends that line to `washrooms_along_route`. PostGIS returns listings within the corridor, with the position along the line, so results are in travel order. |
| Provider registration | The app inserts a business, then a washroom, its facilities and photo records, and uploads photos to storage under the person's own folder. Triggers force the new rows to `PENDING`. |
| Approval | An admin changes the status to `VERIFIED`. Only then do public queries return the listing. |

---

## 6. Technology and why it was chosen

| Layer | Choice | Why |
|---|---|---|
| UI | React 19, TypeScript, Vite | Fast to build, typed, quick reloads |
| Styling | Tailwind CSS 3, Radix UI (dialogs, switches), Lucide icons | Consistent design tokens, accessible building blocks |
| Motion | Framer Motion | Logo animation, hero deck, page transitions, reduced-motion support |
| Data fetching | TanStack Query | Caching, loading and error states |
| Forms | React Hook Form with Zod | Typed validation shared between screens |
| Routing | React Router 7 | Role-based guards |
| Maps | Leaflet with Geoapify tiles | Free to start, light, works inside a mobile web view |
| Backend | Supabase (Postgres, Auth, Storage) | Real database and login without running a server |
| Geo search | PostGIS | Correct distance on the earth's surface and distance to a route line |
| Hosting | Vercel (auto-deploys from GitHub) | Zero-config static hosting with a single-page-app rewrite |
| Android | Capacitor 9 | Wraps the same web app as a native app |
| Charts | Recharts | Admin analytics |
| Tests | Node test runner and Puppeteer | Real browser tests with no extra test framework |

---

## 7. Database design

12 application tables in PostgreSQL with PostGIS.

```
 auth.users --1:1--> profiles (role: USER | BUSINESS_OWNER | ADMIN, suspended)
                        |
                        +--1:n--> businesses (owner, verification status, location)
                        |             |
                        |             +--1:n--> washrooms (status, entry, hours, ratings,
                        |                         geography point, source, is_demo)
                        |                           |
                        |                           +--n--> washroom_facilities (one row per facility type)
                        |                           +--n--> washroom_images (public URL, storage path)
                        |                           +--n--> reviews --n--> review_images
                        |                           |          +--1:1--> business_responses
                        |                           +--n--> reports
                        +--n--> saved_washrooms, user_activity
 admin_audit_log (every admin change on key tables)
```

**Design points**

- **Verification status** (`PENDING`, `VERIFIED`, `REJECTED`, `SUSPENDED`) controls what the public sees.
- **Location** is a `geography` point generated from latitude and longitude, with a spatial index.
- **Ratings** are never written by the app. Triggers recompute the three averages and the review count from approved reviews whenever a review changes.
- **Inspection score** (`official_cleanliness`) is a separate admin-only field, shown separately in the UI.
- **Source** records where a listing came from (`BUSINESS`, `COMMUNITY`, `ADMIN`, `OSM`, `DEMO`). Demo records carry `is_demo` and are labelled in the UI.
- **One review per person per washroom** is a database unique constraint.
- **Photos** are stored in the `washroom-images` bucket (public read, 5 MB limit). A person can only write into a folder named after their own id.
- **Audit log** triggers record admin changes to washrooms, businesses, reviews, reports and profiles.

**Geographic functions**

| Function | Method |
|---|---|
| `washrooms_nearby(lat, lng, radius_m, max_rows)` | `ST_DWithin` on the geography column, ordered by `ST_Distance` |
| `washrooms_along_route(path, corridor_m, max_rows)` | Builds a line from the route points, selects listings within the corridor, and orders them by `ST_LineLocatePoint` (position along the road) |

Both run with the caller's rights (`security invoker`), so the same row rules apply to them.

---

## 8. Security model

Because the browser talks to the database directly, protection lives in the database.

| Protection | How |
|---|---|
| Row Level Security on all 12 tables | 36 policies. The public reads only `VERIFIED` listings. Owners change only their own business's washrooms. Admins are identified by `profiles.role` read inside the database, never from client data. |
| Fields people must not set | Trigger functions reset them. A non-admin cannot set `verification_status`, `official_cleanliness`, `role`, `suspended`, review moderation status, rating columns, view counts or `is_demo`. New listings are always `PENDING`. |
| Material edits | Changing the name or location of a verified listing sends it back to `PENDING`. |
| Admin accounts | Created only by SQL: `update profiles set role = 'ADMIN' where email = '...'`. The app cannot grant roles. |
| Photo uploads | Type (JPG, PNG, WebP) and size (5 MB) limits, enforced in the app and the bucket. Folder per user. |
| Keys in the browser | Only the Supabase publishable key and the Geoapify key. Both are meant for browsers. No service-role key is used anywhere in the project. |
| Account suspension | A suspended user loses their role in every policy check. |

**Known gaps (be upfront about these)**

- An owner is not blocked from reviewing their own listing.
- View counts can be inflated, because the counting function is open to everyone.
- Supabase's own checker reports: row security off on the PostGIS system table, one view that runs with its owner's rights, and leaked-password protection off. These have not been changed because a careless change could break the existing policies.
- Email confirmation is on, so a real person must confirm their email before first login.
- The Geoapify key is visible in the website code (true of any browser-only app). It should be restricted to the site's domain in the Geoapify dashboard.

---

## 9. Frontend design

**Phone-first.** The product is a phone app, so there are no desktop layouts. The Tailwind configuration has no wider breakpoints, so every screen keeps its mobile layout, and on larger screens the app sits in a centred phone-width frame (`.phone`). Fixed bars and dialogs stay inside that frame.

**Structure**

| Folder | Contents |
|---|---|
| `src/pages/` | One folder per area: welcome, splash, home, discover, washroom, route-planner, emergency, profile, business, admin, auth |
| `src/components/` | Shared pieces: `ui` (buttons, inputs, cards, dialogs), `layout` (header, bottom tabs, guards), `maps`, `washrooms`, `reviews`, `common` |
| `src/services/` | All database calls, one file per area. Screens never call Supabase directly. |
| `src/integrations/` | The Supabase client and the Geoapify functions |
| `src/hooks/` | Sign-in state, geolocation, saved places |
| `src/lib/` | Filters, opening-hours logic, helpers, install prompt |
| `src/schemas/` | Zod validation rules |

**Navigation by role.** After sign-in the app sends each person to the right place: travellers to the home, providers to their dashboard, admins to the admin area. A bottom tab bar changes with the role. Guarded routes check the role in the app for a good experience, and the database enforces it for real.

**Logo and brand.** The pin-and-toilet logo is drawn in code (SVG paths), so it is sharp at any size. One green accent colour, one rounded shape language, Plus Jakarta Sans and Inter.

**Accessibility.** Labelled controls, visible focus, one main heading per screen, 44 px minimum tap targets for primary controls, reduced-motion support (animations shorten or stop), and honest labels for demo data and stock photos.

**Installable.** A web manifest and a small service worker make the site installable from Chrome. Capacitor wraps the same build as an Android app.

---

## 10. Integrations

| Service | Used for | Notes |
|---|---|---|
| Supabase | Login, database, photo storage | Publishable key in the browser |
| Geoapify | Map tiles, place autocomplete, geocoding and reverse geocoding, routing (recommended and shortest routes, detours) | Key in the browser. Restrict by domain. |
| Leaflet | Drawing the map, pins, route line, clustering | Open source |
| Google Maps | A *Get Directions* link that opens the user's maps app | No key or API |
| Wikimedia Commons | Five representative photos for the demo listings | Licences CC0, CC BY, CC BY-SA. Credited on the About page and marked "Representative photo" |
| Vercel | Hosting and automatic deploys from GitHub | Environment variables are set in the Vercel dashboard |

The project first used Google Maps and switched to Geoapify during development, because the Google key's project did not have billing and the newer APIs enabled.

---

## 11. Quality and testing

**Automated browser tests.** `npm run test:e2e` drives a real Chrome in a phone-sized window through 33 tests.

| Group | Tests | What is checked |
|---|---|---|
| First visit | 4 | Hero page, five deck cards, logo animation on every load, swipe and pause, both big buttons go to the right sign-in |
| Sign in and sign up | 4 | Form validation, a wrong password is refused by the real login service, role-specific sign-up form, signed-out visitors are sent to sign in |
| Finding washrooms (live data) | 5 | Map with pins, list and text filter, listing page with directions and credited photos, route with stops, emergency finder, About credits and the 404 page |
| Traveller (signed in) | 8 | Home has one find button and the emergency button, saved list with photos and remove, empty state, save from a listing, write a review, report an issue, dialogs stay inside the phone frame, profile edit and log out, traveller kept out of provider and admin areas |
| Provider (signed in) | 4 | Full four-step registration with address search and photo upload, dashboard with setup progress, open or closed status, provider tab bar, contact edit |
| Admin (signed in) | 3 | Approve a pending listing, suspend a user, every admin screen opens without errors |
| Database security (real database) | 5 | The public sees only verified listings, private tables return nothing, anonymous writes are refused, nearby and along-route searches work, installable app files are served |

**Screen audit.** `npm run audit:ui` opens all 33 screens as a traveller, a provider and an admin and checks each for sideways overflow, controls with no name, inputs with no label, images with no description, a control nested inside another control, duplicate ids, the wrong number of main headings, clipped text and tap targets under 28 px. All 33 screens pass, and it found and led to fixes for real problems (the Saved page overflowed the screen, route cards nested buttons, several tap targets were too small).

**How the logged-in tests work.** Account creation is slow and sends real emails, so the tests sign the browser in with a simulated session and answer only user-specific database calls from a small in-memory mock. Public data still comes from the real database. This means the tests never create accounts or change real data.

**What the tests do not prove**

- The review, report and admin flows have not been used by several real accounts. The tests check the screens and the requests the app sends, not the database's response to each.
- Provider registration with a photo upload has been run for real against the live database (a business, two pending listings and two stored photos exist), but not as a repeatable automated test.
- The Android app has not been run on a phone.
- There are no load or performance tests.

**Other checks:** the TypeScript compiler passes with no errors, the production build succeeds, and `npm audit` reports no known vulnerabilities.

**Size of the web app (production build, compressed):** main bundle about 161 kB, map code about 46 kB (loaded only on map screens), Supabase library about 57 kB, framework code about 79 kB, charts about 134 kB (loaded only for the admin analytics screen).

---

## 12. Deployment and operations

**Web (Vercel).** Every push to `main` deploys. `vercel.json` rewrites every path to `index.html` so deep links work. Build command `npm run build`. Environment variables (set in the Vercel dashboard, not committed):

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project address |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable key |
| `VITE_GEOAPIFY_API_KEY` | Maps, search and routing |

**Supabase.** Apply `supabase/migrations/*.sql` in order, then optionally `supabase/seed.sql` for the 13 demo listings. Set Authentication, URL configuration to the live site address so confirmation and reset emails return to it.

**Android.**

```
npm run android:sync
cd android
./gradlew assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/`. It is a debug build, signed with the Android debug key. It carries its own copy of the screens, so rebuild it after changing the app.

**Run locally.** `npm install`, copy `.env.example` to `.env` and fill in the three values, then `npm run dev`.

---

## 13. Limitations and next steps

| Limitation | Plan |
|---|---|
| Few real accounts have used the review, report and admin flows | Run one full loop with real accounts before judging: register, approve, find, review, report, resolve |
| English only | Translate the interface using the saved language preference |
| Accessibility preferences are saved but not applied | Use them as default filters |
| No automated check for self-review or view-count abuse | Add database rules |
| Supabase advisor warnings | Review each with care, then fix |
| No release-signed APK, not tested on a phone | Test on devices, then sign |
| Listings are fictional | Import real data from OpenStreetMap, invite real providers |
| Offline use limited | Cache recent listings |

---

## 14. Questions judges may ask

**Is there a backend?** Yes, Supabase: Postgres with PostGIS, login, and storage. There is no custom server. All access rules are in the database.

**How do you stop someone verifying their own listing or making themselves admin?** Row Level Security plus trigger functions reset those fields for anyone who is not an admin. Admin accounts exist only by SQL.

**How does "washrooms along my route" work?** Geoapify returns the route as a line of points. We send it to a PostGIS function that finds listings within a chosen distance of the line and orders them by their position along it.

**How do you decide if a washroom is clean?** Two separate signals: traveller ratings averaged from approved reviews by a trigger, and an admin inspection score. Right now only demo inspection scores exist.

**Is the data real?** The 13 listings are fictional demo records, marked as such. The product is built to take real providers and community suggestions, all verified by an admin first.

**Why are the photos the same in several places?** They are five representative stock photos from Wikimedia Commons, credited and labelled "Representative photo". Providers upload their own real photos.

**Does it work offline?** Only the app shell loads from cache. Listings and maps need a connection.

**Is the Android app native?** It is the same web app inside a Capacitor shell, so it shares all the code.

**Why Geoapify instead of Google Maps?** The team started with Google Maps, then switched after the Google project reported that billing and newer APIs were not enabled. Geoapify gave tiles, search and routing from one key.

**Is it secure?** The database enforces who can read and write, and untrusted fields are reset by triggers. Known gaps are listed in section 8.

**How did you test it?** An automated browser test suite and a screen audit (section 11), plus manual testing. Logged-in flows are tested with a simulated sign-in, so they do not touch real accounts.

**Did you use AI?** Yes. The code was written with AI assistance (Claude Code) under the team's direction, and the team reviewed and tested the result. Say this plainly and be ready to explain any part of the code in your own words.

**What would you do next?** Run the full loop with real accounts, translate the interface, apply accessibility preferences, close the database warnings, and import real data.

---

## 15. Where to find things in the code

| To see | Open |
|---|---|
| Database tables | `supabase/migrations/20260101000001_schema.sql` |
| Security rules, triggers, geographic functions | `supabase/migrations/20260101000002_logic_rls.sql` |
| Demo data | `supabase/seed.sql` |
| Routes and role guards | `src/App.tsx`, `src/components/layout/ProtectedRoute.tsx` |
| Sign-in and sign-up | `src/pages/welcome/AccountAccess.tsx`, `src/hooks/useAuth.tsx` |
| Database calls | `src/services/` |
| Nearby and route search | `src/services/washrooms.ts` |
| Geoapify calls | `src/integrations/maps/geoapify.ts` |
| Map | `src/components/maps/MapView.tsx` |
| Provider registration | `src/pages/business/Register.tsx` |
| Admin screens | `src/pages/admin/Admin.tsx` |
| Opening-hours and rating logic | `src/lib/utils.ts`, `src/lib/filters.ts` |
| Logo and animation | `src/components/Logo.tsx`, `src/pages/splash/Splash.tsx` |
| Tests | `e2e/app.e2e.mjs`, `e2e/audit.mjs`, `e2e/support.mjs` |
| Installable app | `public/manifest.webmanifest`, `public/sw.js`, `capacitor.config.json`, `android/` |
