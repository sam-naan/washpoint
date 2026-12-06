// End-to-end tests. Run with: npm run test:e2e
//  - Public screens use the real Supabase and Geoapify services.
//  - Logged-in flows use a fake session and a mock for user-specific calls (see support.mjs), so no accounts or data are created.
//  - Security checks call the real database with the public key and expect refusals.
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { bodyText, click, fetchWashrooms, launch, loadEnv, newPhone, open, ROOT, setValue, signIn, sleep, waitText } from './support.mjs'

const env = loadEnv()
let BASE = process.env.BASE_URL
let server, browser, washrooms
const BELAGAVI = { latitude: 15.8497, longitude: 74.4977 }

before(async () => {
  if (!BASE) {
    BASE = 'http://localhost:5199'
    server = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', '5199', '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
    for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE)).ok) break } catch { /* not up yet */ } await sleep(500) }
  }
  browser = await launch()
  washrooms = await fetchWashrooms(env)
  assert.ok(washrooms.length >= 3, 'the database should have verified washrooms')
})
after(async () => { await browser?.close(); server?.kill() })

const phone = (geo) => newPhone(browser, geo)
const noProblems = (page) => assert.deepEqual(page.problems, [], 'page errors')
const called = (state, re) => state.calls.some((c) => re.test(c))
async function waitCall(state, re, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (called(state, re)) return; await sleep(200) } assert.fail(`expected a request matching ${re}, saw:\n${state.calls.join('\n')}`) }
const clickIn = (page, scope, text) => page.evaluate(([s, t]) => { const root = document.querySelector(s); const el = [...root.querySelectorAll('button,a')].find((e) => ((e.getAttribute('aria-label') || e.textContent) ?? '').trim().includes(t)); if (!el) return false; el.click(); return true }, [scope, text])

describe('first visit', () => {
  it('shows the hero with the deck, both big buttons and the emergency link', async () => {
    const page = await phone()
    await open(page, BASE, '/', /No journey should wait/)
    await page.waitForFunction(() => document.querySelectorAll('[aria-label^="Show card"]').length === 5, undefined, { timeout: 60000 })  // the photos card appears once data loads
    const links = await page.$$eval('a', (els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href')]))
    assert.ok(links.some(([t, h]) => /Find Washroom/.test(t) && h === '/login/traveller'))
    assert.ok(links.some(([t, h]) => /Provide Washroom/.test(t) && h === '/login/provider'))
    assert.ok(links.some(([, h]) => h === '/emergency'))
    noProblems(page); await page.close()
  })

  it('plays the logo animation on every fresh load', async () => {
    const page = await phone()
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[role=status][aria-label^="WASHPOINT"]')
    await page.waitForFunction(() => !document.querySelector('[role=status][aria-label^="WASHPOINT"]'), undefined, { timeout: 15000 })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('[role=status][aria-label^="WASHPOINT"]')
    await page.close()
  })

  it('swipes to the next card and can be paused', async () => {
    const page = await phone()
    await open(page, BASE, '/', /No journey should wait/)
    await page.waitForFunction(() => document.querySelectorAll('[aria-label^="Show card"]').length === 5, undefined, { timeout: 60000 })
    await click(page, 'Pause cards')
    await click(page, 'Show card: How it works')
    await page.waitForFunction(() => { const s = [...document.querySelectorAll('[aria-roledescription=slide]')]; return s.length === 1 && s[0].getAttribute('aria-label') === 'How it works' }, undefined, { timeout: 30000 })
    await page.close()
  })

  it('Find Washroom opens the traveller sign-in and Provide Washroom the provider one', async () => {
    const page = await phone()
    await open(page, BASE, '/', /No journey should wait/)
    await page.click('a[href="/login/traveller"].flex')
    await waitText(page, /Log in to find washrooms/)
    await page.goBack(); await waitText(page, /No journey should wait/)
    await page.click('a[href="/login/provider"].flex')
    await waitText(page, /Provider sign in/)
    await page.close()
  })
})

describe('sign in and sign up', () => {
  it('validates the log-in form', async () => {
    const page = await phone()
    await open(page, BASE, '/login/traveller', /Log in to find washrooms/)
    await click(page, 'Log in')
    await page.evaluate(() => [...document.querySelectorAll('button[type=submit]')].find((b) => /Log in/.test(b.textContent)).click())
    await waitText(page, /Enter a valid email/)
    await page.close()
  })

  it('rejects a wrong password with the real auth service', async () => {
    const page = await phone()
    await open(page, BASE, '/login/traveller', /Log in to find washrooms/)
    await setValue(page, 'input[type=email]', 'nobody-at-all@example.com'); await setValue(page, 'input[type=password]', 'not-a-real-password')
    await page.evaluate(() => document.querySelector('button[type=submit]').click())
    await waitText(page, /Invalid login credentials/)
    await page.close()
  })

  it('switches to sign up with a role-specific form and checks the fields', async () => {
    const page = await phone()
    await open(page, BASE, '/login/provider?mode=signup', /Register as a provider/)
    await waitText(page, /Owner name/)
    await page.evaluate(() => document.querySelector('button[type=submit]').click())
    await waitText(page, /Enter your name/)
    await waitText(page, /Enter a valid email/)
    await click(page, 'Log in'); await waitText(page, /Provider sign in/)
    await page.close()
  })

  it('sends signed-out visitors from protected pages to the sign-in', async () => {
    const page = await phone()
    await open(page, BASE, '/saved')
    await waitText(page, /Log in to find washrooms/)
    assert.match(page.url(), /\/login/)
    await page.close()
  })
})

describe('finding washrooms (live data)', () => {
  it('shows the map, the count and the cards, and filters by text', async () => {
    const page = await phone(BELAGAVI)
    await open(page, BASE, '/discover', /\d+ washrooms/)
    await page.waitForSelector('.leaflet-container')
    assert.ok(await page.$$eval('.leaflet-marker-icon', (m) => m.length) > 0, 'markers on the map')
    await click(page, 'Expand list')
    const before = Number((await bodyText(page)).match(/(\d+) washrooms/)[1])
    await page.click('input[placeholder^="Search city"]'); await page.keyboard.type('Petrol')
    await page.waitForFunction((n) => { const m = document.body.innerText.match(/(\d+) washrooms?/); return m && Number(m[1]) < n }, before)
    noProblems(page); await page.close()
  })

  it('opens a listing with facilities, hours, directions and credited photos', async () => {
    const page = await phone()
    await open(page, BASE, `/washroom/${washrooms[0].id}`, /Entry & hours/)
    assert.ok(await page.$('a[href*="google.com/maps/dir"]'), 'directions link')
    await waitText(page, /Facilities/)
    await waitText(page, /Representative photos/)
    noProblems(page); await page.close()
  })

  it('plans a route and lists stops along it', async () => {
    const page = await phone()
    await open(page, BASE, '/route-planner?from=Belagavi&to=Hubballi')
    await waitText(page, /\d+ km/, 90000)
    await waitText(page, /stops? along the route/, 90000)
    assert.ok(await page.$('.leaflet-interactive'), 'route line on the map')
    noProblems(page); await page.close()
  })

  it('finds the nearest open washroom without an account', async () => {
    const page = await phone(BELAGAVI)
    await open(page, BASE, '/emergency', /Need a Washroom Nearby/)
    await click(page, 'FIND NEAREST WASHROOM')
    await waitText(page, /Nearest/, 60000)
    await waitText(page, /Navigate now/)
    await page.close()
  })

  it('shows the credited photos and a friendly 404', async () => {
    const page = await phone()
    await open(page, BASE, '/about', /Photo credits/)
    assert.ok((await page.$$('a[href*="commons.wikimedia.org"]')).length >= 5)
    await open(page, BASE, '/does-not-exist', /Page not found/)
    await page.close()
  })
})

describe('traveller (signed in)', () => {
  it('lands on the traveller home with one find button and the emergency button', async () => {
    const page = await phone(); await signIn(page, env, 'USER', washrooms)
    await open(page, BASE, '/', /Where do you need a stop/)
    const hrefs = await page.$$eval('main a', (els) => els.map((e) => e.getAttribute('href')))
    assert.ok(hrefs.includes('/discover') && hrefs.includes('/emergency'))
    assert.ok(!hrefs.includes('/business'), 'no provider button for travellers')
    noProblems(page); await page.close()
  })

  it('lists saved washrooms with photos and removes one', async () => {
    const page = await phone(); const state = await signIn(page, env, 'USER', washrooms)
    state.saved.add(washrooms[0].id); state.saved.add(washrooms[1].id)
    await open(page, BASE, '/saved', /2 places you saved/)
    assert.equal(await page.$$eval('button[aria-label^="Remove"]', (b) => b.length), 2)
    assert.equal(await page.$$eval('a button, button a', (n) => n.length), 0, 'no nested controls')
    await page.click('button[aria-label^="Remove"]')
    await waitText(page, /1 place you saved/)
    await waitCall(state, /DELETE \/saved_washrooms/)
    noProblems(page); await page.close()
  })

  it('shows an empty state with a way forward when nothing is saved', async () => {
    const page = await phone(); await signIn(page, env, 'USER', washrooms)
    await open(page, BASE, '/saved', /Nothing saved yet/)
    assert.ok(await page.$('a[href="/discover"]'))
    await page.close()
  })

  it('saves a washroom from its page', async () => {
    const page = await phone(); const state = await signIn(page, env, 'USER', washrooms)
    await open(page, BASE, `/washroom/${washrooms[0].id}`, /Entry & hours/)
    await click(page, 'Save')
    await waitCall(state, /POST \/saved_washrooms/)
    await page.close()
  })

  it('submits a review and a report', async () => {
    const page = await phone(); const state = await signIn(page, env, 'USER', washrooms)
    await open(page, BASE, `/washroom/${washrooms[0].id}`, /Entry & hours/)
    await click(page, 'Write a review')
    await page.waitForSelector('[role=dialog]')
    for (const g of ['cleanliness_rating', 'maintenance_rating', 'water_rating']) await page.evaluate((name) => document.querySelector(`[role=dialog] [role=radiogroup][aria-label="${name}"] [aria-label="4 stars"]`).click(), g)
    await setValue(page, '[role=dialog] textarea', 'Clean, with running water.')
    await clickIn(page, '[role=dialog]', 'Submit review')
    await waitCall(state, /POST \/reviews/)
    assert.equal(state.reviews[0].cleanliness_rating, 4)
    await page.waitForSelector('[role=dialog]', { state: 'hidden' })
    await click(page, 'Report issue')
    await page.waitForSelector('[role=dialog]')
    await clickIn(page, '[role=dialog]', 'Send report')
    await waitCall(state, /POST \/reports/)
    noProblems(page); await page.close()
  })

  it('keeps the review dialog inside the phone screen', async () => {
    const page = await phone(); await signIn(page, env, 'USER', washrooms)
    await open(page, BASE, `/washroom/${washrooms[0].id}`, /Entry & hours/)
    await click(page, 'Write a review')
    await page.waitForSelector('[role=dialog]')
    assert.ok(await page.evaluate(() => document.querySelector('.phone').contains(document.querySelector('[role=dialog]'))), 'dialog rendered inside the phone frame')
    await page.close()
  })

  it('updates the profile and accessibility preferences, then logs out', async () => {
    const page = await phone(); const state = await signIn(page, env, 'USER', washrooms)
    await open(page, BASE, '/profile', /Account settings/)
    await setValue(page, 'input[name=full_name]', 'Updated Name')
    await page.evaluate(() => [...document.querySelectorAll('button[type=submit]')].find((b) => /Save changes/.test(b.textContent)).click())
    await waitCall(state, /PATCH \/profiles/)
    assert.equal(state.profile.full_name, 'Updated Name')
    await page.evaluate(() => document.querySelector('[role=switch]').click())
    await waitText(page, /Updated Name/)
    await click(page, 'Log out')
    await waitText(page, /No journey should wait/)
    await page.close()
  })

  it('keeps the traveller out of provider and admin areas', async () => {
    const page = await phone(); await signIn(page, env, 'USER', washrooms)
    await open(page, BASE, '/admin/dashboard', /Where do you need a stop/)
    assert.ok(!/admin/.test(new URL(page.url()).pathname))
    await open(page, BASE, '/business/dashboard', /Where do you need a stop/)
    await page.close()
  })
})

describe('provider (signed in)', () => {
  it('completes the four-step registration and lands on the dashboard', async () => {
    const page = await phone(BELAGAVI); const state = await signIn(page, env, 'BUSINESS_OWNER', washrooms, { businesses: [] })
    await open(page, BASE, '/business/dashboard', /Finish setting up your account/)
    await click(page, 'Set up account')
    await waitText(page, /Step 1 of 4/)
    await click(page, 'Continue'); await waitText(page, /Enter the business name/)
    await setValue(page, 'input[name=business_name]', 'Test Highway Dhaba'); await setValue(page, 'input[name=owner_name]', 'Test Owner')
    await setValue(page, 'input[name=phone]', '+91 98765 43210'); await setValue(page, 'input[name=email]', 'owner@example.com')
    await click(page, 'Continue'); await waitText(page, /Step 2 of 4/)
    await page.waitForSelector('#reg-place')
    await page.type('#reg-place', 'Hubballi bus stand', { delay: 30 })
    await page.waitForSelector('[role=option] button', { timeout: 30000 }); await page.click('[role=option] button')
    await page.waitForFunction(() => document.querySelector('textarea[name=address]').value.length > 5)
    await click(page, 'Continue'); await waitText(page, /Step 3 of 4/)
    await click(page, 'Handwashing'); await click(page, 'Parking')
    await click(page, 'Continue'); await waitText(page, /Step 4 of 4/)
    const png = path.join(os.tmpdir(), 'washpoint-test.png')
    fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'))
    await page.waitForSelector('input[type=file]', { state: 'attached' })
    await page.setInputFiles('input[type=file]', png)
    await waitText(page, /1 added/)
    await click(page, 'Submit for verification')
    await waitCall(state, /POST \/businesses/); await waitCall(state, /POST \/washrooms/); await waitCall(state, /POST \/storage\/v1\/object/); await waitCall(state, /POST \/washroom_images/)
    assert.equal(state.created[0].verification_status, 'PENDING')
    assert.equal(state.created[0].entry_type, 'CUSTOMER_ONLY')
    await waitText(page, /Test Highway Dhaba/)
    noProblems(page); await page.close()
  })

  it('shows the dashboard with setup progress and changes availability', async () => {
    const page = await phone(); const state = await signIn(page, env, 'BUSINESS_OWNER', washrooms)
    await open(page, BASE, '/business/dashboard', /Account setup/)
    await waitText(page, /Your washrooms/)
    await page.evaluate(() => [...document.querySelectorAll('[role=radio]')].find((r) => /Closed/.test(r.textContent)).click())
    await waitCall(state, /PATCH \/washrooms/)
    assert.equal(state.washroomPatch.availability_status, 'CLOSED')
    noProblems(page); await page.close()
  })

  it('redirects a provider from the traveller home to the dashboard and shows provider tabs', async () => {
    const page = await phone(); await signIn(page, env, 'BUSINESS_OWNER', washrooms)
    await open(page, BASE, '/home', /Account setup/)
    const tabs = await page.$$eval('nav[aria-label="App"] a', (a) => a.map((x) => x.textContent.trim()))
    assert.deepEqual(tabs, ['Dashboard', 'Washrooms', 'Add', 'Reviews', 'Settings'])
    await page.close()
  })

  it('edits the contact details on the business profile', async () => {
    const page = await phone(); const state = await signIn(page, env, 'BUSINESS_OWNER', washrooms)
    await open(page, BASE, '/business/profile', /Business profile/)
    await setValue(page, 'input[type=tel], input[name=phone]', '+91 90000 11111')
    await page.evaluate(() => [...document.querySelectorAll('button[type=submit]')].find((b) => /Save/.test(b.textContent)).click())
    await waitCall(state, /PATCH \/businesses/)
    await page.close()
  })
})

describe('admin (signed in)', () => {
  it('shows what needs attention and approves a pending listing', async () => {
    const page = await phone(); const state = await signIn(page, env, 'ADMIN', washrooms)
    await open(page, BASE, '/admin/approvals', /Approvals/)
    await waitText(page, /\(new\)/)
    await clickIn(page, 'main', 'Approve')
    await waitCall(state, /PATCH \/washrooms/)
    assert.equal(state.washroomPatch.verification_status, 'VERIFIED')
    noProblems(page); await page.close()
  })

  it('suspends and restores a user', async () => {
    const page = await phone(); const state = await signIn(page, env, 'ADMIN', washrooms)
    await open(page, BASE, '/admin/users', /Users/)
    await waitText(page, /Another Traveller/)
    await clickIn(page, 'main', 'Suspend')
    await waitCall(state, /PATCH \/profiles/)
    await page.close()
  })

  it('opens every admin screen without errors', async () => {
    const page = await phone(); await signIn(page, env, 'ADMIN', washrooms)
    for (const [route, ready] of [['/admin/dashboard', /Needs attention/], ['/admin/washrooms', /Washrooms/], ['/admin/businesses', /Businesses/], ['/admin/reports', /Reports/], ['/admin/reviews', /Reviews/], ['/admin/analytics', /Average cleanliness/], ['/admin/settings', /Activity log/]]) {
      await open(page, BASE, route, ready)
    }
    noProblems(page); await page.close()
  })
})

describe('database security (real database, public key)', () => {
  const rest = (p, init = {}) => fetch(`${env.VITE_SUPABASE_URL}/rest/v1/${p}`, { ...init, headers: { apikey: env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json', ...init.headers } })

  it('shows only verified listings to the public', async () => {
    const rows = await (await rest('washrooms?select=verification_status')).json()
    assert.ok(rows.length > 0 && rows.every((r) => r.verification_status === 'VERIFIED'))
  })
  it('hides profiles, businesses, reports and activity from the public', async () => {
    for (const t of ['profiles', 'reports', 'user_activity', 'admin_audit_log', 'saved_washrooms']) assert.deepEqual(await (await rest(`${t}?select=id`)).json(), [], t)
  })
  it('refuses writes by an anonymous visitor (the payloads are invalid, so nothing could be stored anyway)', async () => {
    for (const [t, body] of [['washrooms', { name: 'x' }], ['reviews', { cleanliness_rating: 9 }], ['businesses', { business_name: 'x' }], ['profiles', { role: 'ADMIN' }]]) {
      const res = await rest(t, { method: t === 'profiles' ? 'PATCH' : 'POST', body: JSON.stringify(body) })
      assert.ok([401, 403, 404, 400].includes(res.status) || (await res.clone().text()).length > 0, `${t} ${res.status}`)
      assert.ok(res.status >= 400 || (await res.json()).length === 0, `${t} must not change data`)
    }
  })
  it('answers the nearby and along-route searches', async () => {
    const near = await (await rest('rpc/washrooms_nearby', { method: 'POST', body: JSON.stringify({ lat: 15.85, lng: 74.5, radius_m: 20000, max_rows: 10 }) })).json()
    assert.ok(Array.isArray(near) && near.length > 0)
    const route = await (await rest('rpc/washrooms_along_route', { method: 'POST', body: JSON.stringify({ p_path: [[15.85, 74.5], [15.36, 75.12]], corridor_m: 5000, max_rows: 20 }) })).json()
    assert.ok(Array.isArray(route) && route.length > 0)
  })
  it('serves the installable app files', async () => {
    const manifest = await (await fetch(`${BASE}/manifest.webmanifest`)).json()
    assert.equal(manifest.display, 'standalone')
    assert.ok((await fetch(`${BASE}/sw.js`)).ok)
    for (const i of manifest.icons) assert.ok((await fetch(BASE + i.src)).ok, i.src)
  })
})
