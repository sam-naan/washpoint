import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Car, Bike, Footprints, Route as RouteIcon, Navigation, Locate, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { BackendNotice } from '@/components/common/BackendNotice'
import MapView from '@/components/maps/MapView'
import { PlaceInput } from '@/components/maps/PlaceInput'
import { FilterPanel } from '@/components/washrooms/FilterPanel'
import { WashroomCard } from '@/components/washrooms/WashroomCard'
import { DetailBody } from '@/components/washrooms/DetailBody'
import { Button, EmptyState, ErrorState, Badge } from '@/components/ui'
import { computeDetour, computeRoutes, geocode, type RouteResult, type TravelMode } from '@/integrations/maps/google'
import { washroomsAlongRoute } from '@/services/washrooms'
import { applyFilters, emptyFilters, type Filters } from '@/lib/filters'
import { fmtDistance, navUrl, haversineM } from '@/lib/utils'
import { mapsConfigured } from '@/lib/env'
import { useGeolocation } from '@/hooks/useGeolocation'
import type { LatLng, Washroom } from '@/types'

const MODES: { id: TravelMode; label: string; icon: typeof Car }[] = [{ id: 'DRIVING', label: 'Driving', icon: Car }, { id: 'TWO_WHEELER', label: 'Two-wheeler', icon: Bike }, { id: 'WALKING', label: 'Walking', icon: Footprints }]
const fmtDur = (s: number) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min` }

export default function RoutePlanner() {
  const [sp] = useSearchParams()
  const [from, setFrom] = useState(sp.get('from') ?? ''); const [to, setTo] = useState(sp.get('to') ?? '')
  const [fromLoc, setFromLoc] = useState<LatLng | null>(null); const [toLoc, setToLoc] = useState<LatLng | null>(null)
  const [mode, setMode] = useState<TravelMode>('DRIVING')
  const [routes, setRoutes] = useState<RouteResult[]>([]); const [ri, setRi] = useState(0)
  const [stops, setStops] = useState<Washroom[]>([]); const [corridor, setCorridor] = useState(3000)
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle'); const [err, setErr] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [detours, setDetours] = useState<Record<string, string>>({})
  const geo = useGeolocation()
  const route = routes[ri]

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!from.trim() || !to.trim()) return toast.error('Enter a starting point and a destination')
    setState('loading'); setErr(''); setSelected(null); setDetours({})
    try {
      const a = fromLoc ?? (await geocode(from))?.location, b = toLoc ?? (await geocode(to))?.location
      if (!a || !b) throw new Error('Could not find one of the locations.')
      setFromLoc(a); setToLoc(b)
      const rs = await computeRoutes(a, b, mode)
      if (!rs.length) throw new Error('No route found for this travel mode.')
      setRoutes(rs); setRi(0)
      setStops(await washroomsAlongRoute(rs[0].path, corridor))
      setState('done')
    } catch (e) { setErr((e as Error).message); setState('error') }
  }
  // auto-run when arriving from landing page with params
  useEffect(() => { if (mapsConfigured && sp.get('from') && sp.get('to')) void search() /* eslint-disable-next-line */ }, [])

  const pickRoute = async (i: number) => {
    setRi(i); setState('loading')
    try { setStops(await washroomsAlongRoute(routes[i].path, corridor)); setState('done') } catch (e) { setErr((e as Error).message); setState('error') }
  }
  const applyCorridor = async (m: number) => { setCorridor(m); if (route) { try { setStops(await washroomsAlongRoute(route.path, m)) } catch (e) { toast.error((e as Error).message) } } }
  const useMyLocation = async () => { const p = await geo.locate(); if (p) { setFromLoc(p); setFrom('Current location') } else toast.error('Location unavailable') }

  const results = useMemo(() => applyFilters(stops, filters).map((w) => ({ ...w, distance_m: fromLoc ? haversineM(fromLoc, { lat: w.latitude, lng: w.longitude }) : undefined })), [stops, filters, fromLoc])
  const sel = results.find((w) => w.id === selected) ?? null

  const estimate = async (w: Washroom) => {
    if (!fromLoc || !toLoc || !route) return
    setDetours((d) => ({ ...d, [w.id]: '…' }))
    try {
      const r = await computeDetour(fromLoc, toLoc, { lat: w.latitude, lng: w.longitude }, mode, route)
      setDetours((d) => ({ ...d, [w.id]: `+${fmtDistance(r.extraM)} · +${Math.max(1, Math.round(r.extraS / 60))} min` }))
    } catch { setDetours((d) => ({ ...d, [w.id]: 'Unavailable' })) }
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-canvas"><BackendNotice /><SiteHeader compact />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="flex max-h-[60dvh] w-full shrink-0 flex-col overflow-y-auto border-b border-line bg-white lg:max-h-none lg:w-[400px] lg:border-b-0 lg:border-r order-2 lg:order-1">
          <div className="space-y-4 p-4">
            <div><p className="eyebrow">Route planner</p><h1 className="mt-1 text-xl font-bold">Plan Your Journey. Find Better Stops.</h1></div>
            <form onSubmit={search} className="space-y-2" aria-label="Route form">
              <div className="flex gap-2"><div className="flex-1"><PlaceInput id="from" label="Starting point" placeholder="Starting point (e.g. Belagavi)" value={from} onChange={(v) => { setFrom(v); setFromLoc(null) }} onPlace={(p) => setFromLoc(p.location)} /></div>
                <Button type="button" variant="outline" size="icon" aria-label="Use my location as start" onClick={useMyLocation}><Locate className="h-4 w-4" /></Button></div>
              <PlaceInput id="to" label="Destination" placeholder="Destination (e.g. Bengaluru)" value={to} onChange={(v) => { setTo(v); setToLoc(null) }} onPlace={(p) => setToLoc(p.location)} />
              <div role="radiogroup" aria-label="Travel mode" className="grid grid-cols-3 gap-1.5">
                {MODES.map((m) => <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)} className={`flex items-center justify-center gap-1.5 rounded-md border py-2 text-xs font-medium ${mode === m.id ? 'border-brand bg-brand-50 text-brand-700' : 'border-line'}`}><m.icon className="h-4 w-4" />{m.label}</button>)}
              </div>
              <Button type="submit" className="w-full" loading={state === 'loading'} disabled={!mapsConfigured}><RouteIcon className="h-4 w-4" />Find washrooms on route</Button>
              {!mapsConfigured && <p className="text-xs text-muted">Route planning needs a Google Maps API key (see README).</p>}
            </form>

            {route && (
              <div className="rounded-lg bg-brand-50 p-3 text-sm">
                <p className="font-display font-semibold">{fmtDistance(route.distanceM)} · {fmtDur(route.durationS)}</p>
                <p className="text-xs text-muted">via {route.summary || 'selected route'} · travel time from Google Maps, without live traffic guarantees</p>
                {routes.length > 1 && <div className="mt-2 flex flex-wrap gap-1.5">{routes.map((r, i) => <button key={i} onClick={() => pickRoute(i)} aria-pressed={i === ri} className={`rounded-md border px-2 py-1 text-xs ${i === ri ? 'border-brand bg-white font-semibold' : 'border-line bg-white/60'}`}>Route {i + 1} · {fmtDistance(r.distanceM)}</button>)}</div>}
                <label className="mt-3 block text-xs font-medium">Search corridor: {fmtDistance(corridor)} either side of the road
                  <input type="range" min={1000} max={10000} step={500} value={corridor} onChange={(e) => applyCorridor(Number(e.target.value))} className="mt-1 w-full accent-[#087F5B]" /></label>
              </div>
            )}
            {state === 'done' && <FilterPanel value={filters} onChange={setFilters} />}
          </div>

          <div className="space-y-3 px-4 pb-6" aria-live="polite">
            {state === 'loading' && <p className="flex items-center gap-2 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin" />Calculating route and searching the corridor…</p>}
            {state === 'error' && <ErrorState message={err} onRetry={() => search()} />}
            {state === 'done' && (results.length === 0
              ? <EmptyState icon={<RouteIcon className="h-6 w-6" />} title="No washrooms found on this route" body="Try widening the search corridor or clearing filters. Listings are added as businesses and travellers contribute." />
              : <>
                <p className="text-xs text-muted">{results.length} stop{results.length === 1 ? '' : 's'} along the route, in travel order</p>
                {results.map((w) => (
                  <WashroomCard key={w.id} w={w} selected={w.id === selected} onSelect={() => setSelected(w.id)}
                    extra={<div className="mt-2 space-y-1 text-xs text-muted">
                      <p><strong className="text-ink">{fmtDistance(w.route_distance_m)}</strong> from route{w.distance_m != null && <> · {fmtDistance(w.distance_m)} straight-line from start</>}</p>
                      {route && <p>≈ {fmtDistance((w.route_fraction ?? 0) * route.distanceM)} along the route (by route geometry)</p>}
                      <p>Detour: {detours[w.id] ?? <span role="button" tabIndex={0} className="cursor-pointer text-brand underline" onClick={(e) => { e.stopPropagation(); void estimate(w) }} onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); void estimate(w) } }}>estimate road detour</span>}</p>
                    </div>} />
                ))}
              </>)}
            {state === 'idle' && <p className="text-sm text-muted">Enter a start and destination to see washrooms along the road.</p>}
          </div>
        </aside>

        <section className="relative min-h-[40dvh] min-w-0 flex-1 order-1 lg:order-2" aria-label="Route map">
          <MapView className="h-full w-full" washrooms={results} selectedId={selected} onSelect={setSelected} userPosition={fromLoc ?? undefined}
            routePaths={routes.map((r, i) => ({ path: r.path, active: i === ri }))} />
          {sel && (
            <div className="absolute inset-x-0 bottom-0 z-30 max-h-[70%] overflow-y-auto rounded-t-2xl border border-line bg-white p-4 shadow-pop lg:inset-y-3 lg:bottom-auto lg:left-auto lg:right-3 lg:max-h-none lg:w-[380px] lg:rounded-xl">
              <div className="mb-2 flex items-center justify-between"><h2 className="font-display font-bold">{sel.name}</h2><button className="text-sm text-muted" onClick={() => setSelected(null)}>Close</button></div>
              <div className="mb-3 flex gap-2"><Badge tone="green">{fmtDistance(sel.route_distance_m)} from route</Badge></div>
              <Button asChild className="mb-3 w-full"><a href={navUrl(sel)} target="_blank" rel="noreferrer"><Navigation className="h-4 w-4" />Navigate to this stop</a></Button>
              <DetailBody w={sel} compact />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
