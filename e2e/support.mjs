// Shared helpers for the browser tests.
// Public screens run against the real Supabase and Geoapify backends.
// Logged-in screens use a fake session plus a mock that answers only user-specific database calls,
// so tests never create accounts or change real data.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function loadEnv() {
  const env = { ...process.env }
  for (const f of ['.env', '.env.production']) {
    const p = path.join(ROOT, f)
    if (!fs.existsSync(p)) continue
    for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim())
      if (m && !(m[1] in env)) env[m[1]] = m[2]
    }
  }
  return env
}

const CHROME_PATHS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean)

export async function launch() {
  const executablePath = CHROME_PATHS.find((p) => fs.existsSync(p))
  if (!executablePath) throw new Error('Chrome not found. Set CHROME_PATH to a Chrome or Edge executable.')
  return chromium.launch({ executablePath, headless: true })
}

export async function newPhone(browser, geolocation) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    ...(geolocation ? { geolocation: { latitude: geolocation.latitude, longitude: geolocation.longitude }, permissions: ['geolocation'] } : {}),
  })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  const problems = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text())) problems.push(`console: ${m.text()}`) })
  page.problems = problems
  return page
}

/** Real public washroom rows, used as fixtures for the mock. */
export async function fetchWashrooms(env) {
  const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/washrooms?select=*,washroom_facilities(*),washroom_images(*)&verification_status=eq.VERIFIED&order=name`, {
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY },
  })
  if (!res.ok) throw new Error(`Could not read washrooms: ${res.status}`)
  return res.json()
}

const iso = (daysAgo = 0) => new Date(Date.now() - daysAgo * 864e5).toISOString()
export const UID = '11111111-1111-4111-8111-111111111111'

/**
 * Sign the page in as `role` and answer user-specific Supabase calls from memory.
 * Returns the state so tests can assert on what the app wrote.
 */
export async function signIn(page, env, role, washrooms, overrides = {}) {
  const ref = new URL(env.VITE_SUPABASE_URL).hostname.split('.')[0]
  const profile = { id: UID, full_name: 'Test Person', email: 'test.person@example.com', phone: null, avatar_url: null, role, preferred_language: 'en', accessibility_preferences: {}, suspended: false, created_at: iso(30) }
  const business = { id: '22222222-2222-4222-8222-222222222222', owner_id: UID, business_name: 'Test Highway Dhaba', owner_name: 'Test Person', category: 'DHABA', description: 'Family dhaba on NH48', phone: '+91 98765 43210', email: 'test.person@example.com', address: 'NH48, Belagavi, Karnataka', latitude: 15.85, longitude: 74.5, verification_status: 'PENDING', admin_notes: null, created_at: iso(3) }
  const state = {
    profile, businesses: role === 'BUSINESS_OWNER' ? [business] : [], saved: new Set(), reviews: [], reports: [], mine: [], created: [], activity: [],
    adminUsers: [profile, { ...profile, id: '33333333-3333-4333-8333-333333333333', full_name: 'Another Traveller', email: 'another@example.com', role: 'USER' }],
    calls: [], ...overrides,
  }
  if (role === 'BUSINESS_OWNER') state.bizWashrooms = washrooms.slice(0, 2).map((w, i) => ({ ...w, business_id: business.id, verification_status: i ? 'PENDING' : 'VERIFIED', is_demo: false }))
  if (role === 'ADMIN') state.pendingWashrooms = washrooms.slice(0, 2).map((w) => ({ ...w, id: crypto.randomUUID(), business_id: business.id, verification_status: 'PENDING', is_demo: false, name: `${w.name} (new)` }))
  const byId = new Map(washrooms.map((w) => [w.id, w]))

  await page.addInitScript(([key, user]) => {
    localStorage.setItem(key, JSON.stringify({ access_token: 'a.b.c', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresh', user: { id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email, app_metadata: {}, user_metadata: {} } }))
  }, [`sb-${ref}-auth-token`, profile])

  await page.route(/\.supabase\.co\//, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const respond = (body, status = 200, extra = {}) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', ...extra }, body: body === undefined ? '' : JSON.stringify(body) })
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
    const p = url.pathname, q = url.searchParams, m = req.method()
    const eq = (k) => (q.get(k) ?? '').replace(/^eq\./, '')
    let body = {}; try { body = JSON.parse(req.postData() || '{}') } catch { /* not json */ }
    const passthrough = () => route.continue({ headers: { ...req.headers(), authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}` } })
    const one = req.headers().accept?.includes('vnd.pgrst.object')
    const rows = (list) => { const out = one ? (list[0] ?? null) : list; return one && !out ? respond({ message: 'no rows' }, 406) : respond(out, 200, { 'content-range': `0-${Math.max(0, list.length - 1)}/${list.length}` }) }
    state.calls.push(`${m} ${p.replace('/rest/v1', '')}${url.search ? '?' + q.get('select') : ''}`)

    if (p.startsWith('/storage/v1/')) return respond({ Key: 'washroom-images/test.jpg' })
    if (p.startsWith('/auth/v1/')) return respond({})
    if (p.includes('/rpc/')) return p.endsWith('increment_view') ? respond(null, 204) : passthrough()
    const table = p.replace('/rest/v1/', '')

    switch (table) {
      case 'profiles':
        if (m === 'PATCH') { Object.assign(state.profile, body); state.adminUsers[0] = state.profile; return respond([state.profile]) }
        return role === 'ADMIN' && !q.get('id') ? rows(state.adminUsers) : rows([state.profile])
      case 'public_profiles': return rows([{ id: UID, full_name: 'Test Person', avatar_url: null }])
      case 'saved_washrooms':
        if (m === 'POST') { state.saved.add(body.washroom_id); return respond([body], 201) }
        if (m === 'DELETE') { state.saved.delete(eq('washroom_id')); return respond(undefined, 204) }
        if ((q.get('select') ?? '').includes('washrooms(')) return rows([...state.saved].map((id) => ({ washrooms: byId.get(id) })))
        return rows([...state.saved].map((id) => ({ washroom_id: id })))
      case 'reviews':
        if (m === 'POST') { const r = { id: crypto.randomUUID(), moderation_status: 'APPROVED', created_at: iso(), ...body }; state.reviews.push(r); return respond([r], 201) }
        if (m === 'PATCH') return respond([{}])
        return rows(state.reviews.filter((r) => !q.get('washroom_id') || r.washroom_id === eq('washroom_id')).map((r) => ({ ...r, washrooms: { name: byId.get(r.washroom_id)?.name ?? 'Washroom' }, review_images: [], business_responses: null })))
      case 'review_images': return respond([{}], 201)
      case 'reports':
        if (m === 'POST') { const r = { id: crypto.randomUUID(), status: 'OPEN', created_at: iso(), ...body }; state.reports.push(r); return respond([r], 201) }
        if (m === 'PATCH') return respond([{}])
        return rows(state.reports.map((r) => ({ ...r, washrooms: { name: byId.get(r.washroom_id)?.name ?? 'Washroom' } })))
      case 'user_activity': return rows(state.activity)
      case 'admin_audit_log': return rows([])
      case 'business_responses': return respond([{}], 201)
      case 'businesses':
        if (m === 'POST') { const b = { ...business, ...body, id: business.id, verification_status: 'PENDING' }; state.businesses = [b]; state.registered = b; return respond([b], 201) }
        if (m === 'PATCH') return respond([state.businesses[0] ?? business])
        return rows(state.businesses)
      case 'washroom_facilities': return m === 'GET' ? rows([]) : respond([{}], 201)
      case 'washroom_images': return m === 'GET' ? rows([]) : m === 'DELETE' ? respond([{}]) : respond([{ id: crypto.randomUUID(), image_url: 'https://example.com/x.jpg', washroom_id: body.washroom_id }], 201)
      case 'washrooms': {
        if (m === 'POST') { const w = { ...washrooms[0], ...body, id: crypto.randomUUID(), verification_status: 'PENDING', is_demo: false, washroom_images: [], washroom_facilities: [] }; state.created.push(w); return respond([w], 201) }
        if (m === 'PATCH') { state.washroomPatch = body; return respond([{ ...washrooms[0], ...body }]) }
        if (q.get('submitted_by')) return rows(state.mine)
        if (role === 'BUSINESS_OWNER' && q.get('business_id')) return rows(state.bizWashrooms)
        if (role === 'ADMIN' && !q.get('id') && !q.get('verification_status') && !q.get('in')) return rows([...washrooms, ...state.pendingWashrooms])
        break // everything else is public data: ask the real backend
      }
      default: break
    }
    return passthrough()
  })
  return state
}

export const click = (page, text) => page.evaluate((t) => {
  const el = [...document.querySelectorAll('button,a,[role=tab],[role=radio]')].find((e) => ((e.getAttribute('aria-label') || e.textContent) ?? '').trim().includes(t))
  if (!el) return false
  el.click(); return true
}, text)

export async function bodyText(page) { return page.evaluate(() => document.body.innerText) }
export async function waitText(page, re, timeout = 60000) { await page.waitForFunction((s) => new RegExp(s, 'i').test(document.body.innerText), re.source, { timeout }) }
export async function waitImages(page) {
  await page.waitForFunction(() => [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }).every((i) => i.complete && i.naturalWidth > 0), undefined, { timeout: 60000 }).catch(() => {})
}
export async function open(page, base, route, ready) {
  await page.goto(base + route, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.phone')
  // the logo animation plays on every fresh load
  await page.waitForFunction(() => !document.querySelector('[role=status][aria-label^="WASHPOINT"]'), undefined, { timeout: 20000 })
  if (ready) await waitText(page, ready)
}
export const setValue = (page, sel, v) => page.evaluate(([s, val]) => {
  const el = document.querySelector(s)
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, val)
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }))
}, [sel, v])
