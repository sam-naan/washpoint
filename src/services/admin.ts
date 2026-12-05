import { supabase } from '@/integrations/supabase/client'
import type { Business, Profile, Report, Review, Washroom } from '@/types'

const unwrap = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}
const count = async (table: string, f?: (q: any) => any) => {
  let q: any = supabase.from(table).select('*', { count: 'exact', head: true })
  if (f) q = f(q)
  const { count: c, error } = await q
  if (error) throw new Error(error.message)
  return (c as number) ?? 0
}

export async function adminStats() {
  const [users, washrooms, verified, pending, businesses, reports, reviews] = await Promise.all([
    count('profiles'), count('washrooms'), count('washrooms', (q) => q.eq('verification_status', 'VERIFIED')),
    count('washrooms', (q) => q.eq('verification_status', 'PENDING')), count('businesses'),
    count('reports', (q) => q.in('status', ['OPEN', 'IN_REVIEW'])), count('reviews'),
  ])
  return { users, washrooms, verified, pending, businesses, reports, reviews }
}
export async function allWashrooms(): Promise<Washroom[]> {
  return unwrap(await supabase.from('washrooms').select('*, washroom_facilities(*), washroom_images(*)').order('created_at', { ascending: false }).limit(1000)) as Washroom[]
}
export async function setWashroomStatus(id: string, verification_status: string, extra: Record<string, unknown> = {}) {
  const patch: Record<string, unknown> = { verification_status, ...extra }
  if (verification_status === 'VERIFIED') patch.last_verified_at = new Date().toISOString()
  unwrap(await supabase.from('washrooms').update(patch).eq('id', id).select().single())
}
export async function setOfficialCleanliness(id: string, v: number | null) {
  unwrap(await supabase.from('washrooms').update({ official_cleanliness: v }).eq('id', id).select().single())
}
export async function allBusinesses(): Promise<Business[]> {
  return unwrap(await supabase.from('businesses').select('*').order('created_at', { ascending: false })) as Business[]
}
export async function setBusinessStatus(id: string, verification_status: string, admin_notes?: string) {
  unwrap(await supabase.from('businesses').update({ verification_status, admin_notes: admin_notes ?? null }).eq('id', id).select().single())
}
export async function allReports(): Promise<Report[]> {
  return unwrap(await supabase.from('reports').select('*, washrooms(name)').order('created_at', { ascending: false })) as Report[]
}
export async function updateReport(id: string, status: string, admin_notes?: string) {
  unwrap(await supabase.from('reports').update({ status, admin_notes }).eq('id', id).select().single())
}
export async function allUsers(): Promise<Profile[]> {
  return unwrap(await supabase.from('profiles').select('*').order('created_at', { ascending: false })) as Profile[]
}
export async function setSuspended(id: string, suspended: boolean) {
  unwrap(await supabase.from('profiles').update({ suspended }).eq('id', id).select().single())
}
export async function allReviews(): Promise<Review[]> {
  return unwrap(await supabase.from('reviews').select('*, washrooms(name)').order('created_at', { ascending: false }).limit(500)) as Review[]
}
export async function setReviewStatus(id: string, moderation_status: string) {
  unwrap(await supabase.from('reviews').update({ moderation_status }).eq('id', id).select().single())
}
export async function auditLog() {
  return unwrap(await supabase.from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(50)) as { id: string; action: string; target_table: string; created_at: string }[]
}
export async function userActivityCounts() {
  return unwrap(await supabase.from('user_activity').select('activity_type, created_at').order('created_at', { ascending: false }).limit(2000)) as { activity_type: string; created_at: string }[]
}
export async function removeImage(id: string) {
  unwrap(await supabase.from('washroom_images').delete().eq('id', id).select().single())
}
