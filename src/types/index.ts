export type Role = 'USER' | 'BUSINESS_OWNER' | 'ADMIN'
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED'
export type Category = 'PUBLIC_TOILET' | 'HOTEL' | 'RESTAURANT' | 'DHABA' | 'PETROL_PUMP' | 'HIGHWAY_RESTAURANT' | 'OTHER'
export type EntryType = 'FREE' | 'PAID' | 'CUSTOMER_ONLY' | 'PUBLIC'
export type Availability = 'AVAILABLE' | 'TEMPORARILY_UNAVAILABLE' | 'CLOSED' | 'MAINTENANCE'
export type FacilityAvailability = 'AVAILABLE' | 'UNAVAILABLE' | 'NOT_VERIFIED'
export type FacilityType = 'SEPARATE_GENDER' | 'RUNNING_WATER' | 'HANDWASHING' | 'WHEELCHAIR_ACCESSIBLE' | 'BABY_CHANGING' | 'SANITARY_PRODUCTS' | 'DRINKING_WATER' | 'PARKING' | 'WOMEN_FRIENDLY'
export type ReportType = 'INCORRECT_LOCATION' | 'DIRTY_FACILITY' | 'CLOSED_WASHROOM' | 'FAKE_REVIEW' | 'MISLEADING_INFORMATION' | 'INAPPROPRIATE_PHOTO' | 'OUTDATED_INFORMATION'
export type ReportStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED'

export interface Profile {
  id: string; full_name: string | null; email: string | null; phone: string | null; avatar_url: string | null
  role: Role; preferred_language: string; accessibility_preferences: Record<string, boolean>; suspended: boolean
  created_at: string
}
export interface Business {
  id: string; owner_id: string; business_name: string; owner_name: string | null; category: Category; description: string | null
  phone: string | null; email: string | null; address: string; latitude: number; longitude: number
  verification_status: VerificationStatus; admin_notes: string | null; created_at: string
}
export interface DayHours { open: string; close: string }
export interface OpeningHours { always_open: boolean; days: Record<string, DayHours> }
export interface Facility { id?: string; washroom_id?: string; facility_type: FacilityType; availability_status: FacilityAvailability; notes?: string | null }
export interface WashroomImage { id: string; image_url: string; storage_path: string | null; washroom_id: string }
export interface Washroom {
  id: string; business_id: string | null; submitted_by: string | null; name: string; category: Category; description: string | null
  address: string; latitude: number; longitude: number; phone: string | null; entry_type: EntryType; entry_fee: number
  access_notes: string | null; opening_hours: OpeningHours; availability_status: Availability; availability_updated_at: string
  cleanliness_rating: number | null; maintenance_rating: number | null; water_rating: number | null; review_count: number
  official_cleanliness: number | null; verification_status: VerificationStatus; source: 'OSM' | 'BUSINESS' | 'COMMUNITY' | 'ADMIN' | 'DEMO'
  is_demo: boolean; view_count: number; last_verified_at: string | null; last_updated_at: string; created_at: string
  washroom_facilities?: Facility[]; washroom_images?: WashroomImage[]
  // client-side computed
  distance_m?: number; route_distance_m?: number; route_fraction?: number
}
export interface Review {
  id: string; washroom_id: string; user_id: string; cleanliness_rating: number; maintenance_rating: number; water_rating: number
  comment: string | null; moderation_status: 'PENDING' | 'APPROVED' | 'REJECTED'; created_at: string
  review_images?: { id: string; image_url: string }[]; business_responses?: { id: string; response: string; created_at: string; business_id: string }[] | null
  author?: { full_name: string | null; avatar_url: string | null } | null
  washrooms?: { name: string } | null
}
export interface Report {
  id: string; user_id: string; washroom_id: string | null; review_id: string | null; report_type: ReportType; description: string | null
  status: ReportStatus; admin_notes: string | null; created_at: string; resolved_at: string | null
  washrooms?: { name: string } | null
}
export interface LatLng { lat: number; lng: number }

export const CATEGORY_LABEL: Record<Category, string> = {
  PUBLIC_TOILET: 'Public Toilet', HOTEL: 'Hotel', RESTAURANT: 'Restaurant', DHABA: 'Dhaba', PETROL_PUMP: 'Petrol Pump',
  HIGHWAY_RESTAURANT: 'Highway Restaurant', OTHER: 'Other',
}
export const FACILITY_LABEL: Record<FacilityType, string> = {
  SEPARATE_GENDER: 'Separate male & female', RUNNING_WATER: 'Running water', HANDWASHING: 'Handwashing',
  WHEELCHAIR_ACCESSIBLE: 'Wheelchair accessible', BABY_CHANGING: 'Baby changing', SANITARY_PRODUCTS: 'Sanitary products',
  DRINKING_WATER: 'Drinking water', PARKING: 'Parking', WOMEN_FRIENDLY: 'Women-friendly',
}
export const ENTRY_LABEL: Record<EntryType, string> = { FREE: 'Free', PAID: 'Paid', CUSTOMER_ONLY: 'Customers only', PUBLIC: 'Public access' }
export const AVAILABILITY_LABEL: Record<Availability, string> = {
  AVAILABLE: 'Available', TEMPORARILY_UNAVAILABLE: 'Temporarily unavailable', CLOSED: 'Closed', MAINTENANCE: 'Under maintenance',
}
export const REPORT_LABEL: Record<ReportType, string> = {
  INCORRECT_LOCATION: 'Incorrect location', DIRTY_FACILITY: 'Dirty facility', CLOSED_WASHROOM: 'Washroom is closed',
  FAKE_REVIEW: 'Fake review', MISLEADING_INFORMATION: 'Misleading information', INAPPROPRIATE_PHOTO: 'Inappropriate photo',
  OUTDATED_INFORMATION: 'Outdated information',
}
export const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[]
export const FACILITY_TYPES = Object.keys(FACILITY_LABEL) as FacilityType[]
