import { z } from 'zod'
import { CATEGORIES, FACILITY_TYPES } from '@/types'

export const loginSchema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(6, 'At least 6 characters') })
export const registerSchema = loginSchema.extend({
  full_name: z.string().min(2, 'Enter your name').max(80),
  account_type: z.enum(['traveller', 'business']),
})
export const resetSchema = z.object({ email: z.string().email('Enter a valid email') })
export const profileSchema = z.object({
  full_name: z.string().min(2).max(80),
  phone: z.string().regex(/^[0-9+() -]{7,20}$/, 'Enter a valid phone number').optional().or(z.literal('')),
  preferred_language: z.string().min(2).max(10),
})
export const reviewSchema = z.object({
  cleanliness_rating: z.number().int().min(1, 'Rate cleanliness').max(5),
  maintenance_rating: z.number().int().min(1, 'Rate maintenance').max(5),
  water_rating: z.number().int().min(1, 'Rate water availability').max(5),
  comment: z.string().max(1500).optional(),
})
export const reportSchema = z.object({
  report_type: z.enum(['INCORRECT_LOCATION', 'DIRTY_FACILITY', 'CLOSED_WASHROOM', 'FAKE_REVIEW', 'MISLEADING_INFORMATION', 'INAPPROPRIATE_PHOTO', 'OUTDATED_INFORMATION']),
  description: z.string().max(1500).optional(),
})
export const businessSchema = z.object({
  business_name: z.string().min(2, 'Enter business name').max(120),
  owner_name: z.string().min(2, 'Enter owner name').max(80),
  category: z.enum(CATEGORIES as [string, ...string[]]),
  email: z.string().email(),
  phone: z.string().regex(/^[0-9+() -]{7,20}$/, 'Enter a valid phone'),
  address: z.string().min(5, 'Enter the full address'),
  latitude: z.number({ error: 'Enter a number' }).min(-90).max(90),
  longitude: z.number({ error: 'Enter a number' }).min(-180).max(180),
  description: z.string().max(600).optional(),
})
export const washroomSchema = z.object({
  name: z.string().min(2).max(140),
  category: z.enum(CATEGORIES as [string, ...string[]]),
  description: z.string().max(800).optional(),
  address: z.string().min(5),
  latitude: z.number({ error: 'Enter a number' }).min(-90).max(90),
  longitude: z.number({ error: 'Enter a number' }).min(-180).max(180),
  phone: z.string().optional(),
  entry_type: z.enum(['FREE', 'PAID', 'CUSTOMER_ONLY', 'PUBLIC']),
  entry_fee: z.number({ error: 'Enter an amount' }).min(0).max(1000),
  access_notes: z.string().max(400).optional(),
  always_open: z.boolean(),
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
}).refine((v) => v.entry_type !== 'PAID' || v.entry_fee > 0, { path: ['entry_fee'], message: 'Enter the fee for paid entry' })
export const facilityTypes = FACILITY_TYPES

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const IMAGE_TYPES = { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] }
export function validateImage(f: File): string | null {
  if (!Object.keys(IMAGE_TYPES).includes(f.type)) return 'Only JPG, PNG or WebP images are allowed'
  if (f.size > IMAGE_MAX_BYTES) return 'Image must be under 5 MB'
  return null
}
export type WashroomForm = z.infer<typeof washroomSchema>
export type BusinessForm = z.infer<typeof businessSchema>
