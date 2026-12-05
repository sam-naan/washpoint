import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { tileUrl } from '@/integrations/maps/geoapify'
import { mapsConfigured } from '@/lib/env'
import type { LatLng, Washroom, Category } from '@/types'
import { Locate, MapPinOff, Minus, Plus } from 'lucide-react'

const COLORS: Record<Category, string> = {
  PUBLIC_TOILET: '#18221D', HOTEL: '#2563A8', RESTAURANT: '#B4540A', DHABA: '#8A5A00', PETROL_PUMP: '#C23B38',
  HIGHWAY_RESTAURANT: '#087F5B', OTHER: '#727C75',
}
const pinIcon = (color: string, selected: boolean) => {
  const s = selected ? 38 : 30
  return L.divIcon({
    className: '', iconSize: [s, s], iconAnchor: [s / 2, s - 1],
    html: `<svg viewBox="0 0 32 32" width="${s}" height="${s}" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M16 2c-5.5 0-10 4.100-10 9.500C6 19 16 30 16 30s10-11 10-18.500C26 6.100 21.500 2 16 2Z" fill="${color}" stroke="#fff" stroke-width="${selected ? 3 : 2}"/><circle cx="16" cy="11.500" r="${selected ? 4.500 : 3.500}" fill="#fff"/></svg>`,
  })
}
const clusterIcon = (n: number) => L.divIcon({
  className: '', iconSize: [38, 38], iconAnchor: [19, 19],
  html: `<div style="width:38px;height:38px;border-radius:50%;background:#087F5B;color:#fff;display:grid;place-items:center;font:700 13px/1 system-ui;border:3px solid #fff;box-shadow:0 0 0 5px rgba(8,127,91,.22)">${n}</div>`,
})
const userIcon = L.divIcon({
  className: '', iconSize: [16, 16], iconAnchor: [8, 8],
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#2563EB;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.2)"></div>',
})
const ll = (p: LatLng): L.LatLngTuple => [p.lat, p.lng]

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
  const map = useRef<L.Map | null>(null)
  const pins = useRef<L.LayerGroup | null>(null)
  const lines = useRef<L.LayerGroup | null>(null)
  const userMarker = useRef<L.Marker | null>(null)
  const [ready, setReady] = useState(false)
  const [zoom, setZoom] = useState(7)
  const selectRef = useRef(onSelect); selectRef.current = onSelect

  useEffect(() => {
    if (!mapsConfigured || !ref.current) return
    const m = L.map(ref.current, { center: ll(center ?? { lat: 14.6, lng: 75.6 }), zoom: 7, zoomControl: false })
    L.tileLayer(tileUrl(), { maxZoom: 20, attribution: 'Powered by <a href="https://www.geoapify.com/">Geoapify</a> | &copy; OpenStreetMap contributors' }).addTo(m)
    lines.current = L.layerGroup().addTo(m)
    pins.current = L.layerGroup().addTo(m)
    m.on('zoomend', () => setZoom(m.getZoom()))
    const watch = new ResizeObserver(() => m.invalidateSize())
    watch.observe(ref.current)
    map.current = m
    setReady(true)
    return () => { watch.disconnect(); m.remove(); map.current = null; userMarker.current = null; setReady(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // fit to the listings
  useEffect(() => {
    if (!ready || !map.current || selectedId || routePaths?.length || !washrooms.length) return
    const b = L.latLngBounds(washrooms.map((w) => [w.latitude, w.longitude] as L.LatLngTuple))
    if (userPosition) b.extend(ll(userPosition))
    map.current.fitBounds(b, { padding: [50, 50], maxZoom: 14 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, washrooms])

  // markers, grouped into clusters when they would overlap at the current zoom
  useEffect(() => {
    if (!ready || !map.current || !pins.current) return
    const m = map.current
    pins.current.clearLayers()
    const cells = new Map<string, Washroom[]>()
    washrooms.forEach((w) => {
      const p = m.project([w.latitude, w.longitude], m.getZoom())
      const key = w.id === selectedId || m.getZoom() >= 12 ? w.id : `${Math.floor(p.x / 56)}:${Math.floor(p.y / 56)}`
      cells.set(key, [...(cells.get(key) ?? []), w])
    })
    cells.forEach((group) => {
      if (group.length === 1) {
        const w = group[0]
        L.marker([w.latitude, w.longitude], { icon: pinIcon(COLORS[w.category], w.id === selectedId), title: w.name, zIndexOffset: w.id === selectedId ? 1000 : 0 })
          .on('click', () => selectRef.current?.(w.id)).addTo(pins.current!)
        return
      }
      const bounds = L.latLngBounds(group.map((w) => [w.latitude, w.longitude] as L.LatLngTuple))
      L.marker(bounds.getCenter(), { icon: clusterIcon(group.length), title: `${group.length} washrooms` })
        .on('click', () => m.setView(bounds.getCenter(), Math.min(m.getZoom() + 2, 12))).addTo(pins.current!)
    })
  }, [ready, washrooms, selectedId, zoom])

  // selected pan
  useEffect(() => {
    if (!ready || !selectedId) return
    const w = washrooms.find((x) => x.id === selectedId)
    if (w) map.current?.setView([w.latitude, w.longitude], Math.max(map.current.getZoom(), 12))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready])

  useEffect(() => {
    if (!ready || !map.current) return
    userMarker.current?.remove(); userMarker.current = null
    if (userPosition) userMarker.current = L.marker(ll(userPosition), { icon: userIcon, title: 'Your location', zIndexOffset: 2000 }).addTo(map.current)
  }, [ready, userPosition])

  useEffect(() => {
    if (!ready || !map.current || !lines.current) return
    lines.current.clearLayers()
    ;[...(routePaths ?? [])].sort((a, b) => Number(a.active) - Number(b.active)).forEach((r) => {
      L.polyline(r.path.map(ll), { color: r.active ? '#087F5B' : '#9AA6A0', weight: r.active ? 6 : 4, opacity: r.active ? 0.95 : 0.7 }).addTo(lines.current!)
    })
    const active = routePaths?.find((r) => r.active)
    if (active?.path.length) map.current.fitBounds(L.latLngBounds(active.path.map(ll)), { padding: [40, 40] })
  }, [ready, routePaths])

  if (!mapsConfigured) {
    return (
      <div className={`flex items-center justify-center bg-brand-50/60 p-6 text-center ${className}`} role="status">
        <div className="max-w-xs">
          <MapPinOff className="mx-auto h-8 w-8 text-muted" aria-hidden />
          <p className="mt-2 font-display text-sm font-semibold">Map unavailable</p>
          <p className="mt-1 text-xs text-muted">Geoapify API key missing. Listings remain usable in the list view.</p>
        </div>
      </div>
    )
  }
  return (
    // isolate keeps Leaflet's high z-indexes from covering headers and sheets
    <div className={`relative isolate z-0 ${className}`}>
      <div ref={ref} className="absolute inset-0" role="application" aria-label="Interactive map of washrooms" />
      <div className="absolute right-3 top-[4.75rem] z-[1000] flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card">
          <button type="button" aria-label="Zoom in" className="p-2 hover:bg-canvas" onClick={() => map.current?.zoomIn()}><Plus className="h-4 w-4" /></button>
          <button type="button" aria-label="Zoom out" className="border-t border-line p-2 hover:bg-canvas" onClick={() => map.current?.zoomOut()}><Minus className="h-4 w-4" /></button>
        </div>
        {onLocate && <button type="button" aria-label="Use my current location" onClick={onLocate} className="rounded-lg border border-line bg-white p-2 shadow-card hover:bg-canvas"><Locate className="h-4 w-4" /></button>}
      </div>
    </div>
  )
}
