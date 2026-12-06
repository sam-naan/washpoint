import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, SlidersHorizontal, X, Locate } from 'lucide-react'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { BackendNotice } from '@/components/common/BackendNotice'
import MapView from '@/components/maps/MapView'
import { PlaceInput } from '@/components/maps/PlaceInput'
import { FilterPanel } from '@/components/washrooms/FilterPanel'
import { WashroomCard, CardSkeletons } from '@/components/washrooms/WashroomCard'
import { DetailBody } from '@/components/washrooms/DetailBody'
import { Button, EmptyState, ErrorState } from '@/components/ui'
import { useGeolocation } from '@/hooks/useGeolocation'
import { listWashrooms, withDistance } from '@/services/washrooms'
import { activeFilterCount, applyFilters, emptyFilters, type Filters } from '@/lib/filters'
import { mapsConfigured } from '@/lib/env'
import { toast } from 'sonner'
import type { LatLng } from '@/types'

export default function Discover() {
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [selected, setSelected] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [sheet, setSheet] = useState<'peek' | 'open'>('peek')
  const [origin, setOrigin] = useState<LatLng | null>(null)
  const [placeText, setPlaceText] = useState('')
  const geo = useGeolocation()
  const q = useQuery({ queryKey: ['washrooms'], queryFn: () => listWashrooms() })

  const locate = async () => { const p = await geo.locate(); if (p) { setOrigin(p); setPlaceText('Current location') } else toast.error('Could not get your location. Search for a place instead.') }
  useEffect(() => { document.title = 'Discover washrooms · WASHPOINT' }, [])

  const results = useMemo(() => applyFilters(withDistance(q.data ?? [], origin), filters), [q.data, filters, origin])
  const sel = results.find((w) => w.id === selected) ?? q.data?.find((w) => w.id === selected) ?? null
  const select = (id: string) => setSelected(id)

  const list = (
    <div className="space-y-3">
      {q.isLoading ? <CardSkeletons /> : q.isError ? <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
        : results.length === 0 ? <EmptyState icon={<Search className="h-6 w-6" />} title="No washrooms match" body={activeFilterCount(filters) ? 'Try removing some filters.' : 'No verified listings are available yet.'} action={activeFilterCount(filters) ? <Button variant="outline" onClick={() => setFilters(emptyFilters)}>Clear filters</Button> : undefined} />
        : results.map((w) => <WashroomCard key={w.id} w={w} selected={w.id === selected} onSelect={() => select(w.id)} />)}
    </div>
  )

  return (
    <div className="flex h-app flex-col bg-canvas">
      <h1 className="sr-only">Find washrooms</h1>
      <BackendNotice /><SiteHeader compact />
      <div className="flex min-h-0 flex-1">
        {/* Desktop left panel */}
        <aside className="hidden w-[360px] shrink-0 flex-col border-r border-line bg-white lg:flex" aria-label="Washroom results">
          <div className="space-y-3 border-b border-line p-4">
            <div className="flex gap-2">
              <PlaceInput id="search-place" label="Search a place" placeholder="City, landmark or business" value={placeText} onChange={(v) => { setPlaceText(v); setFilters({ ...filters, q: v }) }} onPlace={(p) => { setOrigin(p.location); setFilters({ ...filters, q: '' }) }} />
              <Button variant="outline" size="icon" aria-label="Use my location" onClick={locate} loading={geo.status === 'loading'}><Locate className="h-4 w-4" /></Button>
            </div>
            <FilterPanel value={filters} onChange={setFilters} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <p className="mb-3 text-xs text-muted" aria-live="polite">{q.isSuccess ? `${results.length} washroom${results.length === 1 ? '' : 's'}` : ''}{origin ? ' · sorted by distance from you' : ''}</p>
            {list}
          </div>
        </aside>

        {/* Map */}
        <section className="relative min-w-0 flex-1" aria-label="Map">
          <MapView className="h-full w-full" washrooms={results} selectedId={selected} onSelect={select} userPosition={origin ?? geo.position} onLocate={locate} />

          {/* Mobile controls */}
          <div className="absolute inset-x-3 top-3 flex gap-2 lg:hidden">
            <div className="flex-1"><PlaceInput id="search-place-m" label="Search a place" placeholder="Search city, landmark, business" value={placeText} onChange={(v) => { setPlaceText(v); setFilters({ ...filters, q: v }) }} onPlace={(p) => setOrigin(p.location)} /></div>
            <Button variant="outline" size="icon" className="bg-white" aria-label="Filters" onClick={() => setShowFilters(true)}><SlidersHorizontal className="h-4 w-4" />{activeFilterCount(filters) > 0 && <span className="sr-only">{activeFilterCount(filters)} active</span>}</Button>
          </div>
          {!mapsConfigured && <div className="absolute inset-x-3 bottom-24 hidden rounded-lg bg-white p-3 text-xs shadow-pop lg:block">Add a Geoapify key to enable the interactive map.</div>}

          {/* Detail drawer */}
          {sel && (
            <div className="absolute inset-x-0 bottom-0 z-30 max-h-[78%] overflow-y-auto rounded-t-2xl border border-line bg-white p-4 shadow-pop lg:inset-y-3 lg:bottom-auto lg:left-auto lg:right-3 lg:max-h-none lg:w-[400px] lg:rounded-xl" role="dialog" aria-label={`${sel.name} details`}>
              <div className="mb-2 flex items-start justify-between gap-2"><h2 className="font-display text-lg font-bold">{sel.name}</h2>
                <button aria-label="Close details" className="rounded-md p-1 hover:bg-black/5" onClick={() => setSelected(null)}><X className="h-5 w-5" /></button></div>
              <DetailBody w={sel} compact />
            </div>
          )}

          {/* Mobile bottom sheet */}
          {!sel && (
            <div className={`absolute inset-x-0 bottom-0 z-20 rounded-t-[28px] border border-line bg-white shadow-pop transition-[height] lg:hidden ${sheet === 'open' ? 'h-[70%]' : 'h-[208px]'}`}>
              <button className="flex w-full flex-col items-center py-2" aria-expanded={sheet === 'open'} aria-label={sheet === 'open' ? 'Collapse list' : 'Expand list'} onClick={() => setSheet(sheet === 'open' ? 'peek' : 'open')}>
                <span className="h-1 w-10 rounded-full bg-black/15" />
                <span className="mt-1 text-xs font-medium text-muted">{q.isSuccess ? `${results.length} washrooms` : 'Loading…'}</span>
              </button>
              <div className="h-[calc(100%-44px)] overflow-y-auto px-3 pb-4">{sheet === 'open' ? list : results.slice(0, 1).map((w) => <WashroomCard key={w.id} w={w} onSelect={() => select(w.id)} />)}</div>
            </div>
          )}
        </section>
      </div>

      {/* mobile filter modal */}
      {showFilters && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink/40 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-white p-4">
            <div className="mb-3 flex justify-between"><span className="font-display font-semibold">Filters</span><button aria-label="Close" onClick={() => setShowFilters(false)}><X className="h-5 w-5" /></button></div>
            <FilterPanel value={filters} onChange={setFilters} />
            <Button className="mt-4 w-full" onClick={() => setShowFilters(false)}>Show {results.length} results</Button>
          </div>
        </div>
      )}
    </div>
  )
}
