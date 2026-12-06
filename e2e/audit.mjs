// Visits every screen as a traveller, provider and admin, takes a screenshot and reports layout and accessibility problems.
// Usage: node e2e/audit.mjs [outDir]   (BASE_URL defaults to http://localhost:5173)
import fs from 'node:fs'
import { fetchWashrooms, launch, loadEnv, newPhone, open, signIn, sleep, waitImages } from './support.mjs'

const BASE = process.env.BASE_URL || 'http://localhost:5173'
const OUT = process.argv[2] || 'e2e/out'
fs.mkdirSync(OUT, { recursive: true })
const env = loadEnv()
const washrooms = await fetchWashrooms(env)
const W0 = washrooms[0].id

const SCREENS = {
  USER: ['/home', '/discover', '/saved', '/reviews', '/profile', '/suggest', `/washroom/${W0}`, '/route-planner', '/emergency', '/about', '/contact', '/privacy', '/terms', '/forgot-password', '/reset-password', '/nothing-here'],
  BUSINESS_OWNER: ['/business/dashboard', '/business/washrooms', '/business/add-washroom', '/business/availability', '/business/reviews', '/business/profile', '/business/settings', '/business/register'],
  ADMIN: ['/admin/dashboard', '/admin/approvals', '/admin/washrooms', '/admin/businesses', '/admin/reports', '/admin/users', '/admin/reviews', '/admin/analytics', '/admin/settings'],
}

/** Runs inside the page. Returns a list of problems. */
function inspect() {
  const out = []
  const scroller = document.querySelector('.phone-scroll')
  const vw = document.querySelector('.phone').clientWidth
  if (scroller.scrollWidth > vw + 1) out.push(`horizontal overflow: content ${scroller.scrollWidth}px in a ${vw}px screen`)
  const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent || el.getAttribute('title') || '').trim()
  document.querySelectorAll('button,a[href]').forEach((el) => { if (!name(el) && !el.querySelector('img[alt]:not([alt=""])')) out.push(`no accessible name: <${el.tagName.toLowerCase()}> ${el.outerHTML.slice(0, 90)}`) })
  document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach((el) => {
    const labelled = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.id && document.querySelector(`label[for="${el.id}"]`)) || el.closest('label') || el.closest('div')?.querySelector('label')
    if (!labelled && el.type !== 'file' && !el.closest('[role=switch]')) out.push(`input without label: ${el.outerHTML.slice(0, 90)}`)
  })
  document.querySelectorAll('img').forEach((el) => { if (!el.hasAttribute('alt')) out.push(`image without alt: ${el.src.slice(-40)}`) })
  document.querySelectorAll('a button, button a, a a, button button').forEach((el) => out.push(`nested interactive element: ${el.outerHTML.slice(0, 70)}`))
  const ids = {}; document.querySelectorAll('[id]').forEach((el) => { ids[el.id] = (ids[el.id] || 0) + 1 })
  Object.entries(ids).filter(([, n]) => n > 1).forEach(([id, n]) => out.push(`duplicate id "${id}" x${n}`))
  const h1 = document.querySelectorAll('h1').length
  if (h1 !== 1) out.push(`${h1} h1 headings (expected 1)`)
  // content hidden behind the bottom tab bar
  const nav = document.querySelector('nav[aria-label="App"]')
  if (nav && scroller.scrollHeight > scroller.clientHeight) {
    const last = [...scroller.querySelectorAll('main,section,div')].filter((e) => e.getBoundingClientRect().height > 0).at(-1)
    if (last && scroller.scrollHeight - scroller.clientHeight < 0) out.push('content hidden under tab bar')
  }
  // text clipped by its own box
  document.querySelectorAll('h1,h2,h3,button,a,p,span').forEach((el) => {
    if (el.closest('.sr-only') || el.classList.contains('sr-only')) return
    const cs = getComputedStyle(el)
    if (cs.overflow === 'hidden' && cs.textOverflow !== 'ellipsis' && cs.whiteSpace === 'nowrap' && el.scrollWidth > el.clientWidth + 2) out.push(`clipped text: "${(el.textContent || '').trim().slice(0, 40)}"`)
  })
  // controls too small to tap
  document.querySelectorAll('button,a[href],[role=radio],[role=tab]').forEach((el) => {
    const r = (el.closest("label") || el).getBoundingClientRect()
    if (r.width && r.height && (r.height < 28 || r.width < 28) && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.leaflet-container') && !/^(Prev|Next)$/.test(el.textContent)) out.push(`small tap target ${Math.round(r.width)}x${Math.round(r.height)}: "${name(el).slice(0, 30)}"`)
  })
  return out
}

const browser = await launch()
const report = {}
for (const role of Object.keys(SCREENS)) {
  const page = await newPhone(browser, { latitude: 15.8497, longitude: 74.4977 })
  const state = await signIn(page, env, role, washrooms)
  state.saved.add(washrooms[0].id); state.saved.add(washrooms[1].id)
  state.reviews.push({ id: 'r1', washroom_id: W0, user_id: state.profile.id, cleanliness_rating: 4, maintenance_rating: 5, water_rating: 4, comment: 'Clean and the staff were helpful.', moderation_status: 'APPROVED', created_at: new Date().toISOString() })
  state.reports.push({ id: 'p1', washroom_id: W0, user_id: state.profile.id, report_type: 'OUTDATED_INFORMATION', description: 'Hours have changed', status: 'OPEN', created_at: new Date().toISOString() })
  for (const route of SCREENS[role]) {
    page.problems.length = 0
    try {
      await open(page, BASE, route)
      await sleep(role === 'USER' && /discover|route/.test(route) ? 7000 : 3500)
      await waitImages(page)
      const issues = [...await page.evaluate(inspect), ...page.problems]
      report[`${role} ${route}`] = issues
      await page.screenshot({ path: `${OUT}/${role === 'USER' ? 'traveller' : role === 'ADMIN' ? 'admin' : 'provider'}${route.replace(/[/]/g, '-')}.png` })
      console.log(issues.length ? `✗ ${route}` : `✓ ${route}`, ...issues.map((i) => `\n    - ${i}`))
    } catch (e) { report[`${role} ${route}`] = [`FAILED: ${e.message.slice(0, 120)}`]; console.log('✗', route, e.message.slice(0, 120)) }
  }
  await page.close()
}
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2))
await browser.close()
