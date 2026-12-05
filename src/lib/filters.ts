import type { Category, FacilityType, Washroom } from '@/types'
import { cleanlinessBand, effectiveCleanliness, isOpenNow } from './utils'

export interface Filters {
  q: string
  category: Category | 'ALL'
  facilities: FacilityType[]
  openNow: boolean; free: boolean; paid: boolean; recent: boolean
  cleanliness: ('Excellent' | 'Good' | 'Average' | 'Poor')[]
}
export const emptyFilters: Filters = { q: '', category: 'ALL', facilities: [], openNow: false, free: false, paid: false, recent: false, cleanliness: [] }
export const activeFilterCount = (f: Filters) => (f.category !== 'ALL' ? 1 : 0) + f.facilities.length + +f.openNow + +f.free + +f.paid + +f.recent + f.cleanliness.length

export function applyFilters(list: Washroom[], f: Filters): Washroom[] {
  const q = f.q.trim().toLowerCase()
  return list.filter((w) => {
    if (q && !`${w.name} ${w.address} ${w.category}`.toLowerCase().includes(q)) return false
    if (f.category !== 'ALL' && w.category !== f.category) return false
    for (const t of f.facilities) if (!w.washroom_facilities?.some((x) => x.facility_type === t && x.availability_status === 'AVAILABLE')) return false
    if (f.openNow && isOpenNow(w) !== true) return false
    if (f.free && !(w.entry_type === 'FREE' || w.entry_type === 'PUBLIC' || (w.entry_type === 'CUSTOMER_ONLY' && Number(w.entry_fee) === 0))) return false
    if (f.paid && w.entry_type !== 'PAID') return false
    if (f.recent && Date.now() - new Date(w.last_updated_at).getTime() > 30 * 86400000) return false
    if (f.cleanliness.length) { const b = cleanlinessBand(effectiveCleanliness(w)); if (!b || !f.cleanliness.includes(b)) return false }
    return true
  })
}
