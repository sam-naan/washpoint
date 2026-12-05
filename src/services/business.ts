import { supabase } from '@/integrations/supabase/client'
import type { Business, Review, Washroom, Report } from '@/types'

const unwrap = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}
export async function myBusinesses(ownerId: string): Promise<Business[]> {
  return unwrap(await supabase.from('businesses').select('*').eq('owner_id', ownerId).order('created_at')) as Business[]
}
export async function registerBusiness(ownerId: string, v: Record<string, unknown>): Promise<Business> {
  return unwrap(await supabase.from('businesses').insert({ ...v, owner_id: ownerId }).select().single()) as Business
}
export async function updateBusiness(id: string, v: Record<string, unknown>) {
  unwrap(await supabase.from('businesses').update(v).eq('id', id).select().single())
}
export async function businessWashrooms(businessIds: string[]): Promise<Washroom[]> {
  if (!businessIds.length) return []
  return unwrap(await supabase.from('washrooms').select('*, washroom_facilities(*), washroom_images(*)').in('business_id', businessIds).order('created_at', { ascending: false })) as Washroom[]
}
export async function businessReviews(washroomIds: string[]): Promise<Review[]> {
  if (!washroomIds.length) return []
  const rows = unwrap(await supabase.from('reviews').select('*, washrooms(name), business_responses(*)').in('washroom_id', washroomIds).order('created_at', { ascending: false })) as Review[]
  return rows
}
export async function businessReports(washroomIds: string[]): Promise<Report[]> {
  if (!washroomIds.length) return []
  return unwrap(await supabase.from('reports').select('*, washrooms(name)').in('washroom_id', washroomIds).in('status', ['OPEN', 'IN_REVIEW'])) as Report[]
}
export async function respondToReview(reviewId: string, businessId: string, response: string) {
  unwrap(await supabase.from('business_responses').upsert({ review_id: reviewId, business_id: businessId, response }, { onConflict: 'review_id' }).select().single())
}
