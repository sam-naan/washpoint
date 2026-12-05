import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Navigation, Siren, MapPin, Search } from 'lucide-react'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { BackendNotice } from '@/components/common/BackendNotice'
import { PlaceInput } from '@/components/maps/PlaceInput'
import { Button, EmptyState, ErrorState, Badge } from '@/components/ui'
import { OpenBadge, EntryBadge, CleanlinessInline, VerificationBadge } from '@/components/washrooms/parts'
import { useGeolocation } from '@/hooks/useGeolocation'
import { nearbyWashrooms } from '@/services/washrooms'
import { fmtDistance, isOpenNow, navUrl } from '@/lib/utils'
import { geocode } from '@/integrations/maps/google'
import { mapsConfigured } from '@/lib/env'
import type { LatLng, Washroom } from '@/types'
import { CATEGORY_LABEL } from '@/types'

export default function Emergency() {
  const geo = useGeolocation()
  const [res, setRes] = useState<Washroom[] | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const [manual, setManual] = useState(''); const [showManual, setShowManual] = useState(false)

  const run = async (p: LatLng) => {
    setBusy(true); setErr('')
    try {
      let list = await nearbyWashrooms(p, 15000, 20)
      if (!list.length) list = await nearbyWashrooms(p, 60000, 20)
      // open first, then nearest
      list.sort((a, b) => Number(isOpenNow(b) === true) - Number(isOpenNow(a) === true) || (a.distance_m ?? 0) - (b.distance_m ?? 0))
      setRes(list)
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const find = async () => { setBusy(true); const p = await geo.locate(); if (p) await run(p); else { setBusy(false); setShowManual(true) } }
  const byText = async (loc?: LatLng) => {
    try { const p = loc ?? (await geocode(manual))?.location; if (p) await run(p); else setErr('Could not find that place.') } catch (e) { setErr((e as Error).message) }
  }
  const [first, ...rest] = res ?? []
  return (
    <div className="min-h-screen bg-canvas"><BackendNotice /><SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="text-center">
          <Siren className="mx-auto h-8 w-8 text-brand" aria-hidden />
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Need a Washroom Nearby?</h1>
          <p className="mt-2 text-muted">No account needed. We use your location only to find the closest open options.</p>
          <Button size="lg" onClick={find} loading={busy} className="mt-6 h-16 w-full text-lg sm:w-auto sm:px-12"><MapPin className="h-5 w-5" />FIND NEAREST WASHROOM</Button>
          {(geo.status === 'denied' || geo.status === 'unavailable' || showManual) && (
            <div className="mt-6 rounded-xl border border-line bg-white p-4 text-left" role="status">
              <p className="text-sm font-medium">{geo.status === 'denied' ? 'Location permission was denied.' : 'Location is not available.'} Enter where you are:</p>
              <div className="mt-2 flex gap-2"><div className="flex-1"><PlaceInput id="manual" label="Your location" placeholder="Town, landmark or highway stop" value={manual} onChange={setManual} onPlace={(p) => byText(p.location)} /></div>
                <Button onClick={() => byText()} aria-label="Search"><Search className="h-4 w-4" /></Button></div>
              {!mapsConfigured && <p className="mt-2 text-xs text-muted">Place search needs a Google Maps key.</p>}
            </div>
          )}
        </div>

        <div className="mt-8 space-y-4" aria-live="polite">
          {err && <ErrorState message={err} onRetry={find} />}
          {res && res.length === 0 && <EmptyState icon={<MapPin className="h-6 w-6" />} title="No washrooms found within 60 km" body="We do not have listings here yet. Highway petrol pumps and restaurants are usually your best bet — and you can help by suggesting one." />}
          {first && (
            <article className="rounded-2xl border-2 border-brand bg-white p-5">
              <p className="eyebrow">Nearest {isOpenNow(first) === true ? 'open ' : ''}option</p>
              <h2 className="mt-1 text-2xl font-bold">{first.name}</h2>
              <p className="text-sm text-muted">{CATEGORY_LABEL[first.category]} · {first.address}</p>
              <p className="mt-3 font-display text-4xl font-extrabold text-brand">{fmtDistance(first.distance_m)}</p>
              <div className="mt-3 flex flex-wrap gap-2"><OpenBadge w={first} /><EntryBadge w={first} /><VerificationBadge w={first} /></div>
              {first.access_notes && <p className="mt-2 text-sm"><strong>Access:</strong> {first.access_notes}</p>}
              <div className="mt-2"><CleanlinessInline w={first} /></div>
              <Button asChild size="lg" className="mt-4 h-14 w-full text-base"><a href={navUrl(first)} target="_blank" rel="noreferrer"><Navigation className="h-5 w-5" />Navigate now</a></Button>
              <Link to={`/washroom/${first.id}`} className="mt-3 block text-center text-sm text-brand">Full details</Link>
            </article>
          )}
          {rest.length > 0 && <h2 className="font-display text-sm font-semibold text-muted">Alternatives</h2>}
          {rest.slice(0, 6).map((w) => (
            <article key={w.id} className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
              <div className="min-w-0 flex-1"><h3 className="truncate font-display font-semibold">{w.name}</h3><div className="mt-1 flex flex-wrap items-center gap-1.5"><Badge tone="neutral">{fmtDistance(w.distance_m)}</Badge><OpenBadge w={w} /><EntryBadge w={w} /></div></div>
              <Button asChild variant="outline"><a href={navUrl(w)} target="_blank" rel="noreferrer" aria-label={`Navigate to ${w.name}`}><Navigation className="h-4 w-4" />Go</a></Button>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}
