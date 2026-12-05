import { useEffect, useRef, useState } from 'react'
import { MarkerClusterer } from '@googlemaps/markerclusterer'
import { loadGoogle } from '@/integrations/maps/google'
import { mapsConfigured } from '@/lib/env'
import type { LatLng, Washroom, Category } from '@/types'
import { Locate, MapPinOff, Minus, Plus } from 'lucide-react'

const COLORS: Record<Category, string> = {
  PUBLIC_TOILET: '#18221D', HOTEL: '#2563A8', RESTAURANT: '#B4540A', DHABA: '#8A5A00', PETROL_PUMP: '#C23B38',
  HIGHWAY_RESTAURANT: '#087F5B', OTHER: '#727C75',
}
const pin = (color: string, selected: boolean) => {
  const s = selected ? 1.25 : 1
  const el = document.createElement('div')
  el.style.cssText = `transform:translateY(-50%);width:${28 * s}px;height:${28 * s}px;`
  el.innerHTML = `<svg viewBox="0 0 32 32" width="100%" height="100%" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M16 2c-5.5 0-10 4.1-10 9.5C6 19 16 30 16 30s10-11 10-18.5C26 6.1 21.500 2 16 2Z" fill="${color}" stroke="#fff" stroke-width="${selected ? 3 : 2}"/><circle cx="16" cy="11.500" r="${selected ? 4.5 : 3.500}" fill="#fff"/></svg>`
  return el
}

export interface MapViewProps {
  washrooms: Washroom[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  userPosition?: LatLng | null
  routePaths?: { path: LatLng[]; active: boolean }[]
  fitToRoute?: boolean
  onLocate?: () => void
  className?: string
  center?: LatLng
}

export default function MapView({ washrooms, selectedId, onSelect, userPosition, routePaths, onLocate, className = '', center }: MapViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  const map = useRef<google.maps.Map | null>(null)
  const markers = useRef<Map<string, google.maps.marker.AdvancedMarkerElement>>(new Map())
  const clusterer = useRef<MarkerClusterer | null>(null)
  const userMarker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null)
  const lines = useRef<google.maps.Polyline[]>([])
  const [error, setError] = useState<string | null>(mapsConfigured ? null : 'Google Maps API key missing.')
  const [ready, setReady] = useState(false)
  const selectRef = useRef(onSelect); selectRef.current = onSelect

  useEffect(() => {
    if (!mapsConfigured || !ref.current) return
    let dead = false
    loadGoogle().then((g) => {
      if (dead || !ref.current) return
      map.current = new g.maps.Map(ref.current, {
        center: center ?? { lat: 14.6, lng: 75.6 }, zoom: 7, mapId: 'DEMO_MAP_ID', disableDefaultUI: true, gestureHandling: 'greedy', clickableIcons: false,
      })
      clusterer.current = new MarkerClusterer({ map: map.current })
      setReady(true)
    }).catch((e) => setError(e.message))
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // markers
  useEffect(() => {
    if (!ready || !map.current) return
    const g = google.maps
    clusterer.current?.clearMarkers(); markers.current.clear()
    const list: google.maps.marker.AdvancedMarkerElement[] = []
    washrooms.forEach((w) => {
      const m = new g.marker.AdvancedMarkerElement({
        position: { lat: w.latitude, lng: w.longitude }, content: pin(COLORS[w.category], w.id === selectedId), title: w.name, zIndex: w.id === selectedId ? 10 : 1,
      })
      m.addListener('gmp-click', () => selectRef.current?.(w.id))
      markers.current.set(w.id, m); list.push(m)
    })
    clusterer.current?.addMarkers(list)
    if (!selectedId && list.length && !routePaths?.length) {
      const b = new g.LatLngBounds(); washrooms.forEach((w) => b.extend({ lat: w.latitude, lng: w.longitude }))
      if (userPosition) b.extend(userPosition)
      map.current.fitBounds(b, 60)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, washrooms, selectedId])

  // selected pan
  useEffect(() => {
    if (!ready || !selectedId) return
    const w = washrooms.find((x) => x.id === selectedId)
    if (w) { map.current?.panTo({ lat: w.latitude, lng: w.longitude }); if ((map.current?.getZoom() ?? 0) < 11) map.current?.setZoom(12) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready])

  // user marker
  useEffect(() => {
    if (!ready || !map.current) return
    userMarker.current && (userMarker.current.map = null)
    if (!userPosition) return
    const dotEl = document.createElement('div')
    dotEl.style.cssText = 'width:16px;height:16px;border-radius:50%;background:#2563EB;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.2)'
    userMarker.current = new google.maps.marker.AdvancedMarkerElement({ map: map.current, position: userPosition, content: dotEl, title: 'Your location', zIndex: 20 })
  }, [ready, userPosition])

  // route lines
  useEffect(() => {
    if (!ready || !map.current) return
    lines.current.forEach((l) => l.setMap(null)); lines.current = []
    routePaths?.forEach((r) => {
      lines.current.push(new google.maps.Polyline({
        map: map.current!, path: r.path, strokeColor: r.active ? '#087F5B' : '#9AA6A0', strokeWeight: r.active ? 6 : 4, strokeOpacity: r.active ? 0.95 : 0.7, zIndex: r.active ? 5 : 2,
      }))
    })
    const active = routePaths?.find((r) => r.active)
    if (active) { const b = new google.maps.LatLngBounds(); active.path.forEach((p) => b.extend(p)); map.current.fitBounds(b, 70) }
  }, [ready, routePaths])

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-brand-50/60 p-6 text-center ${className}`} role="status">
        <div className="max-w-xs">
          <MapPinOff className="mx-auto h-8 w-8 text-muted" aria-hidden />
          <p className="mt-2 font-display text-sm font-semibold">Map unavailable</p>
          <p className="mt-1 text-xs text-muted">{error} Listings remain usable in the list view. See the README to add a Google Maps key.</p>
        </div>
      </div>
    )
  }
  return (
    <div className={`relative ${className}`}>
      <div ref={ref} className="absolute inset-0" role="application" aria-label="Interactive map of washrooms" />
      <div className="absolute right-3 top-[4.75rem] flex flex-col gap-2 lg:top-3">
        <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card">
          <button type="button" aria-label="Zoom in" className="p-2 hover:bg-canvas" onClick={() => map.current?.setZoom((map.current.getZoom() ?? 7) + 1)}><Plus className="h-4 w-4" /></button>
          <button type="button" aria-label="Zoom out" className="border-t border-line p-2 hover:bg-canvas" onClick={() => map.current?.setZoom((map.current.getZoom() ?? 7) - 1)}><Minus className="h-4 w-4" /></button>
        </div>
        {onLocate && <button type="button" aria-label="Use my current location" onClick={onLocate} className="rounded-lg border border-line bg-white p-2 shadow-card hover:bg-canvas"><Locate className="h-4 w-4" /></button>}
      </div>
    </div>
  )
}
