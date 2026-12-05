import { env } from '@/lib/env'
import type { LatLng } from '@/types'

const API = 'https://api.geoapify.com/v1'

async function get<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  if (!env.mapsKey) throw new Error('Geoapify API key is not configured (VITE_GEOAPIFY_API_KEY).')
  const res = await fetch(`${API}${path}?${new URLSearchParams({ ...params, apiKey: env.mapsKey })}`, { signal })
  if (!res.ok) throw new Error(res.status === 401 ? 'Geoapify rejected the API key.' : `Map service error (${res.status}).`)
  return res.json() as Promise<T>
}

export const tileUrl = () => `https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}{r}.png?apiKey=${env.mapsKey}`

export interface Place { label: string; location: LatLng }
type GeoResults = { results?: { formatted: string; lat: number; lon: number }[] }
const toPlaces = (r: GeoResults): Place[] => (r.results ?? []).map((x) => ({ label: x.formatted, location: { lat: x.lat, lng: x.lon } }))

export const autocomplete = async (text: string, signal?: AbortSignal) =>
  toPlaces(await get<GeoResults>('/geocode/autocomplete', { text, filter: 'countrycode:in', format: 'json', limit: '5' }, signal))

export const geocode = async (address: string): Promise<Place | null> =>
  toPlaces(await get<GeoResults>('/geocode/search', { text: address, filter: 'countrycode:in', format: 'json', limit: '1' }))[0] ?? null

export const reverseGeocode = async (p: LatLng): Promise<string | null> =>
  toPlaces(await get<GeoResults>('/geocode/reverse', { lat: String(p.lat), lon: String(p.lng), format: 'json' }))[0]?.label ?? null

export type TravelMode = 'DRIVING' | 'TWO_WHEELER' | 'WALKING'
const MODE: Record<TravelMode, string> = { DRIVING: 'drive', TWO_WHEELER: 'motorcycle', WALKING: 'walk' }

export interface RouteResult {
  path: LatLng[]
  distanceM: number
  durationS: number
  summary: string
  routeIndex: number
}

type RoutingResponse = { features?: { properties: { distance: number; time: number }; geometry: { coordinates: [number, number][][] } }[] }

async function route(points: LatLng[], mode: TravelMode, type: 'balanced' | 'short') {
  const r = await get<RoutingResponse>('/routing', { waypoints: points.map((p) => `${p.lat},${p.lng}`).join('|'), mode: MODE[mode], type })
  const f = r.features?.[0]
  if (!f) return null
  return {
    path: f.geometry.coordinates.flat().map(([lng, lat]) => ({ lat, lng })),
    distanceM: f.properties.distance,
    durationS: f.properties.time,
  }
}

/** The recommended route, plus the shortest one when it is meaningfully different. */
export async function computeRoutes(origin: LatLng, destination: LatLng, mode: TravelMode): Promise<RouteResult[]> {
  const [best, short] = await Promise.all([
    route([origin, destination], mode, 'balanced'),
    route([origin, destination], mode, 'short').catch(() => null),
  ])
  if (!best) return []
  const routes = [{ ...best, summary: 'Recommended', routeIndex: 0 }]
  if (short && Math.abs(short.distanceM - best.distanceM) > best.distanceM * 0.02) routes.push({ ...short, summary: 'Shortest', routeIndex: 1 })
  return routes
}

/** Real detour: extra road distance/time of visiting `stop` vs the direct route. */
export async function computeDetour(origin: LatLng, destination: LatLng, stop: LatLng, mode: TravelMode, baseline: { distanceM: number; durationS: number }) {
  const via = await route([origin, stop, destination], mode, 'balanced')
  if (!via) throw new Error('No route via this stop.')
  return { extraM: Math.max(0, via.distanceM - baseline.distanceM), extraS: Math.max(0, via.durationS - baseline.durationS) }
}
