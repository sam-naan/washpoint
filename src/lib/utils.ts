import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { formatDistanceToNowStrict } from 'date-fns'
import type { LatLng, OpeningHours, Washroom } from '@/types'

export const cn = (...i: ClassValue[]) => twMerge(clsx(i))

export function haversineM(a: LatLng, b: LatLng): number {
  const R = 6371000, rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
export const fmtDistance = (m?: number) => (m == null ? '—' : m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`)
export const timeAgo = (iso?: string | null) => (iso ? `${formatDistanceToNowStrict(new Date(iso))} ago` : 'Never')

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0) }
/** true | false | null (unknown). Owner-declared hours: never presented as verified. */
export function isOpenNow(w: Pick<Washroom, 'opening_hours' | 'availability_status'>, now = new Date()): boolean | null {
  if (w.availability_status !== 'AVAILABLE') return false
  const h: OpeningHours | undefined = w.opening_hours
  if (!h) return null
  if (h.always_open) return true
  const d = h.days?.[DAYS[now.getDay()]] ?? h.days?.all
  if (!d) return null
  const cur = now.getHours() * 60 + now.getMinutes()
  const o = toMin(d.open), c = toMin(d.close)
  return c > o ? cur >= o && cur < c : cur >= o || cur < c
}
export function hoursLabel(h?: OpeningHours): string {
  if (!h) return 'Hours not provided'
  if (h.always_open) return 'Open 24 hours'
  const d = h.days?.all ?? Object.values(h.days ?? {})[0]
  return d ? `${d.open} – ${d.close}` : 'Hours not provided'
}
export const cleanlinessBand = (r: number | null | undefined): 'Excellent' | 'Good' | 'Average' | 'Poor' | null =>
  r == null ? null : r >= 4.5 ? 'Excellent' : r >= 3.5 ? 'Good' : r >= 2.5 ? 'Average' : 'Poor'
/** Display score: community average if reviews exist, otherwise official inspection score. */
export const effectiveCleanliness = (w: Pick<Washroom, 'cleanliness_rating' | 'official_cleanliness'>) =>
  w.cleanliness_rating != null ? Number(w.cleanliness_rating) : w.official_cleanliness
export const navUrl = (w: Pick<Washroom, 'latitude' | 'longitude'>) =>
  `https://www.google.com/maps/dir/?api=1&destination=${w.latitude},${w.longitude}&travelmode=driving`
export const initials = (n?: string | null) => (n ?? '?').split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('')
