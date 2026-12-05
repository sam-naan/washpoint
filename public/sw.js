// Minimal offline support: pages are network-first, hashed build assets are cache-first.
// Requests to other origins (Supabase, Google Maps) are never intercepted or cached.
const CACHE = 'washpoint-v1'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/')).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  const keep = (res, key) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)) }
    return res
  }
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((r) => keep(r, '/')).catch(() => caches.match('/')))
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((r) => keep(r, request))))
  }
})
