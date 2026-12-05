import { importLibrary, setOptions } from '@googlemaps/js-api-loader'
import { env } from '@/lib/env'
import type { LatLng } from '@/types'

let loader: Promise<typeof google> | undefined
/** Loads the Google Maps JS API once (maps, places, geometry, marker, routes). */
export function loadGoogle(): Promise<typeof google> {
  if (!env.mapsKey) return Promise.reject(new Error('Google Maps API key is not configured (VITE_GOOGLE_MAPS_API_KEY).'))
  if (!loader) {
    setOptions({ key: env.mapsKey, v: 'weekly', region: 'IN' })
    loader = Promise.all([importLibrary('maps'), importLibrary('places'), importLibrary('geometry'), importLibrary('marker'), importLibrary('routes'), importLibrary('geocoding')])
      .then(() => google)
      .catch((e) => { loader = undefined; throw e })
  }
  return loader
}

export type TravelMode = 'DRIVING' | 'TWO_WHEELER' | 'WALKING'
export interface RouteResult {
  path: LatLng[]
  distanceM: number
  durationS: number
  summary: string
  /** raw directions result for rendering */
  raw: google.maps.DirectionsResult
  routeIndex: number
}

export async function computeRoutes(origin: LatLng | string, destination: LatLng | string, mode: TravelMode): Promise<RouteResult[]> {
  const g = await loadGoogle()
  const svc = new g.maps.DirectionsService()
  const res = await svc.route({
    origin, destination, provideRouteAlternatives: true,
    travelMode: mode === 'WALKING' ? g.maps.TravelMode.WALKING : mode === 'TWO_WHEELER' ? g.maps.TravelMode.TWO_WHEELER : g.maps.TravelMode.DRIVING,
  })
  return res.routes.map((r, i) => {
    const legs = r.legs
    return {
      path: r.overview_path.map((p) => ({ lat: p.lat(), lng: p.lng() })),
      distanceM: legs.reduce((s, l) => s + (l.distance?.value ?? 0), 0),
      durationS: legs.reduce((s, l) => s + (l.duration?.value ?? 0), 0),
      summary: r.summary, raw: res, routeIndex: i,
    }
  })
}

/** Real detour: extra road distance/time of visiting `stop` vs the direct route. */
export async function computeDetour(origin: LatLng, destination: LatLng, stop: LatLng, mode: TravelMode, baseline: { distanceM: number; durationS: number }) {
  const g = await loadGoogle()
  const res = await new g.maps.DirectionsService().route({
    origin, destination, waypoints: [{ location: stop, stopover: true }],
    travelMode: mode === 'WALKING' ? g.maps.TravelMode.WALKING : mode === 'TWO_WHEELER' ? g.maps.TravelMode.TWO_WHEELER : g.maps.TravelMode.DRIVING,
  })
  const legs = res.routes[0].legs
  const d = legs.reduce((s, l) => s + (l.distance?.value ?? 0), 0)
  const t = legs.reduce((s, l) => s + (l.duration?.value ?? 0), 0)
  return { extraM: Math.max(0, d - baseline.distanceM), extraS: Math.max(0, t - baseline.durationS) }
}

export async function geocode(address: string): Promise<{ location: LatLng; label: string } | null> {
  const g = await loadGoogle()
  const { results } = await new g.maps.Geocoder().geocode({ address, region: 'IN' })
  const r = results[0]
  return r ? { location: { lat: r.geometry.location.lat(), lng: r.geometry.location.lng() }, label: r.formatted_address } : null
}
export async function reverseGeocode(p: LatLng): Promise<string | null> {
  const g = await loadGoogle()
  const { results } = await new g.maps.Geocoder().geocode({ location: p })
  return results[0]?.formatted_address ?? null
}
/** Distance along road from a point on the route: fraction * total route length (route geometry based). */
export const alongRouteM = (fraction: number, totalM: number) => fraction * totalM
