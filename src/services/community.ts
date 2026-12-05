import { supabase } from '@/integrations/supabase/client'
import type { Review, Report, Profile } from '@/types'
import { uploadImage } from './washrooms'

const unwrap = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}

async function attachAuthors(rows: Review[]): Promise<Review[]> {
  const ids = [...new Set(rows.map((r) => r.user_id))]
  if (!ids.length) return rows
  const people = unwrap(await supabase.from('public_profiles').select('id, full_name, avatar_url').in('id', ids)) as { id: string; full_name: string | null; avatar_url: string | null }[]
  const m = new Map(people.map((p) => [p.id, p]))
  return rows.map((r) => ({ ...r, author: m.get(r.user_id) ?? null }))
}

export async function listReviews(washroomId: string): Promise<Review[]> {
  const rows = unwrap(await supabase.from('reviews').select('*, review_images(*), business_responses(*)').eq('washroom_id', washroomId).eq('moderation_status', 'APPROVED').order('created_at', { ascending: false })) as Review[]
  return attachAuthors(rows)
}
export async function listMyReviews(userId: string): Promise<Review[]> {
  return unwrap(await supabase.from('reviews').select('*, washrooms(name), review_images(*)').eq('user_id', userId).order('created_at', { ascending: false })) as Review[]
}
export async function submitReview(input: { washroom_id: string; user_id: string; cleanliness_rating: number; maintenance_rating: number; water_rating: number; comment?: string }, photos: File[]) {
  const { data: exists } = await supabase.from('reviews').select('id').eq('washroom_id', input.washroom_id).eq('user_id', input.user_id).maybeSingle()
  if (exists) throw new Error('You have already reviewed this washroom.')
  const review = unwrap(await supabase.from('reviews').insert(input).select().single()) as Review
  for (const f of photos.slice(0, 4)) {
    const { url, path } = await uploadImage(f, input.user_id)
    await supabase.from('review_images').insert({ review_id: review.id, image_url: url, storage_path: path })
  }
  return review
}
export async function submitReport(input: { user_id: string; washroom_id?: string; review_id?: string; report_type: string; description?: string }) {
  unwrap(await supabase.from('reports').insert(input).select().single())
}
export async function listMyReports(userId: string): Promise<Report[]> {
  return unwrap(await supabase.from('reports').select('*, washrooms(name)').eq('user_id', userId).order('created_at', { ascending: false })) as Report[]
}
export async function listActivity(userId: string) {
  return unwrap(await supabase.from('user_activity').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(15)) as { id: string; activity_type: string; created_at: string }[]
}

// profile
export async function updateProfile(id: string, patch: Partial<Profile>) {
  unwrap(await supabase.from('profiles').update(patch).eq('id', id).select().single())
}
export async function uploadAvatar(file: File, userId: string) {
  const { url } = await uploadImage(file, userId)
  await updateProfile(userId, { avatar_url: url })
  return url
}
