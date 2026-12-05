import { supabase } from '@/integrations/supabase/client'
import type { Washroom, LatLng, Facility, WashroomImage } from '@/types'
import { haversineM } from '@/lib/utils'
import { backendConfigured } from '@/lib/env'

const needBackend = () => { if (!backendConfigured) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.') }

const SELECT = '*, washroom_facilities(*), washroom_images(*)'
const unwrap = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}

/** All publicly visible (VERIFIED) listings; RLS enforces visibility. */
export async function listWashrooms(origin?: LatLng | null): Promise<Washroom[]> {
  needBackend()
  const rows = unwrap(await supabase.from('washrooms').select(SELECT).eq('verification_status', 'VERIFIED').limit(1000)) as Washroom[]
  return withDistance(rows, origin)
}

export function withDistance(rows: Washroom[], origin?: LatLng | null): Washroom[] {
  if (!origin) return rows
  return rows.map((w) => ({ ...w, distance_m: haversineM(origin, { lat: w.latitude, lng: w.longitude }) })).sort((a, b) => a.distance_m! - b.distance_m!)
}

/** PostGIS radius search; returns listings with geodesic distance from the point. */
export async function nearbyWashrooms(p: LatLng, radiusM = 15000, limit = 25): Promise<Washroom[]> {
  needBackend()
  const hits = unwrap(await supabase.rpc('washrooms_nearby', { lat: p.lat, lng: p.lng, radius_m: radiusM, max_rows: limit })) as { id: string; distance_m: number }[]
  if (!hits.length) return []
  const rows = unwrap(await supabase.from('washrooms').select(SELECT).in('id', hits.map((h) => h.id)).eq('verification_status', 'VERIFIED')) as Washroom[]
  const d = new Map(hits.map((h) => [h.id, h.distance_m]))
  return rows.map((w) => ({ ...w, distance_m: d.get(w.id) })).sort((a, b) => a.distance_m! - b.distance_m!)
}

/** Corridor query using the route geometry returned by the map provider. */
export async function washroomsAlongRoute(path: LatLng[], corridorM: number): Promise<Washroom[]> {
  const step = Math.max(1, Math.ceil(path.length / 600)) // thin very long polylines
  const pts = path.filter((_, i) => i % step === 0 || i === path.length - 1).map((p) => [p.lat, p.lng])
  const hits = unwrap(await supabase.rpc('washrooms_along_route', { p_path: pts, corridor_m: corridorM, max_rows: 200 })) as { id: string; distance_from_route_m: number; route_fraction: number }[]
  if (!hits.length) return []
  const rows = unwrap(await supabase.from('washrooms').select(SELECT).in('id', hits.map((h) => h.id)).eq('verification_status', 'VERIFIED')) as Washroom[]
  const m = new Map(hits.map((h) => [h.id, h]))
  return rows
    .map((w) => ({ ...w, route_distance_m: m.get(w.id)!.distance_from_route_m, route_fraction: m.get(w.id)!.route_fraction }))
    .sort((a, b) => a.route_fraction! - b.route_fraction!)
}

export async function getWashroom(id: string): Promise<Washroom> {
  const w = unwrap(await supabase.from('washrooms').select(SELECT).eq('id', id).single()) as Washroom
  if (w.verification_status === 'VERIFIED') void supabase.rpc('increment_view', { w: id })
  return w
}

export interface WashroomInput {
  business_id?: string | null
  name: string; category: string; description?: string; address: string; latitude: number; longitude: number; phone?: string
  entry_type: string; entry_fee: number; access_notes?: string; opening_hours: unknown; availability_status?: string
}
export async function createWashroom(input: WashroomInput, facilities: Facility[]): Promise<Washroom> {
  const w = unwrap(await supabase.from('washrooms').insert(input).select().single()) as Washroom
  if (facilities.length) await saveFacilities(w.id, facilities)
  return w
}
export async function updateWashroom(id: string, patch: Partial<WashroomInput>, facilities?: Facility[]) {
  unwrap(await supabase.from('washrooms').update(patch).eq('id', id).select().single())
  if (facilities) await saveFacilities(id, facilities)
}
export async function saveFacilities(washroomId: string, facilities: Facility[]) {
  const rows = facilities.map((f) => ({ washroom_id: washroomId, facility_type: f.facility_type, availability_status: f.availability_status, notes: f.notes ?? null }))
  unwrap(await supabase.from('washroom_facilities').upsert(rows, { onConflict: 'washroom_id,facility_type' }))
}
export async function setAvailability(id: string, availability_status: string) {
  unwrap(await supabase.from('washrooms').update({ availability_status }).eq('id', id).select().single())
}

export async function listMyWashrooms(userId: string): Promise<Washroom[]> {
  return unwrap(await supabase.from('washrooms').select(SELECT).eq('submitted_by', userId).order('created_at', { ascending: false })) as Washroom[]
}

// ---- saved ----
export async function listSaved(userId: string): Promise<Washroom[]> {
  const rows = unwrap(await supabase.from('saved_washrooms').select('washrooms(*, washroom_facilities(*), washroom_images(*))').eq('user_id', userId).order('created_at', { ascending: false })) as unknown as { washrooms: Washroom | null }[]
  return rows.map((r) => r.washrooms).filter(Boolean) as Washroom[]
}
export async function savedIds(userId: string): Promise<string[]> {
  return (unwrap(await supabase.from('saved_washrooms').select('washroom_id').eq('user_id', userId)) as { washroom_id: string }[]).map((r) => r.washroom_id)
}
export async function toggleSaved(userId: string, washroomId: string, saved: boolean) {
  if (saved) unwrap(await supabase.from('saved_washrooms').delete().eq('user_id', userId).eq('washroom_id', washroomId))
  else unwrap(await supabase.from('saved_washrooms').insert({ user_id: userId, washroom_id: washroomId }))
}

// ---- images ----
export async function uploadImage(file: File, userId: string): Promise<{ url: string; path: string }> {
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${userId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('washroom-images').upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw new Error(error.message)
  return { url: supabase.storage.from('washroom-images').getPublicUrl(path).data.publicUrl, path }
}
export async function addWashroomImage(washroomId: string, userId: string, file: File): Promise<WashroomImage> {
  const { url, path } = await uploadImage(file, userId)
  return unwrap(await supabase.from('washroom_images').insert({ washroom_id: washroomId, image_url: url, storage_path: path, uploaded_by: userId }).select().single()) as WashroomImage
}
export async function deleteWashroomImage(id: string, path: string | null) {
  unwrap(await supabase.from('washroom_images').delete().eq('id', id))
  if (path) await supabase.storage.from('washroom-images').remove([path])
}
