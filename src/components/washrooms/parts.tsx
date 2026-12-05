import { BadgeCheck, Clock, ShieldAlert, FlaskConical } from 'lucide-react'
import { Badge, Stars } from '@/components/ui'
import { cleanlinessBand, effectiveCleanliness, isOpenNow } from '@/lib/utils'
import { AVAILABILITY_LABEL, ENTRY_LABEL, FACILITY_LABEL, type Facility, type FacilityAvailability, type Washroom } from '@/types'
import { cn } from '@/lib/utils'

export function VerificationBadge({ w }: { w: Pick<Washroom, 'verification_status' | 'is_demo'> }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {w.verification_status === 'VERIFIED' ? <Badge tone="green"><BadgeCheck className="h-3 w-3" />Verified listing</Badge>
        : w.verification_status === 'PENDING' ? <Badge tone="amber"><Clock className="h-3 w-3" />Pending review</Badge>
        : <Badge tone="red"><ShieldAlert className="h-3 w-3" />{w.verification_status === 'REJECTED' ? 'Rejected' : 'Suspended'}</Badge>}
      {w.is_demo && <Badge tone="outline"><FlaskConical className="h-3 w-3" />DEMO DATA</Badge>}
    </span>
  )
}
export function OpenBadge({ w }: { w: Washroom }) {
  const open = isOpenNow(w)
  if (w.availability_status !== 'AVAILABLE') return <Badge tone={w.availability_status === 'CLOSED' ? 'red' : 'amber'}>{AVAILABILITY_LABEL[w.availability_status]}</Badge>
  return open === true ? <Badge tone="green">Open now</Badge> : open === false ? <Badge tone="red">Closed now</Badge> : <Badge>Hours unknown</Badge>
}
export function EntryBadge({ w }: { w: Washroom }) {
  return <Badge tone="outline">{w.entry_type === 'PAID' ? `Paid · ₹${Number(w.entry_fee)}` : ENTRY_LABEL[w.entry_type]}</Badge>
}
export function CleanlinessInline({ w }: { w: Washroom }) {
  const r = effectiveCleanliness(w)
  const user = w.cleanliness_rating != null
  if (r == null) return <span className="text-xs text-muted">Not yet rated</span>
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <Stars value={r} /> <span className="font-semibold">{Number(r).toFixed(1)}</span>
      <span className="text-muted">{cleanlinessBand(r)} · {user ? `${w.review_count} review${w.review_count === 1 ? '' : 's'}` : 'inspection'}</span>
    </span>
  )
}
const dot: Record<FacilityAvailability, string> = { AVAILABLE: 'bg-success', UNAVAILABLE: 'bg-danger', NOT_VERIFIED: 'bg-muted/50' }
const txt: Record<FacilityAvailability, string> = { AVAILABLE: 'Available', UNAVAILABLE: 'Unavailable', NOT_VERIFIED: 'Not verified' }
export function FacilityRow({ f }: { f: Facility }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2 text-sm">
      <span>{FACILITY_LABEL[f.facility_type]}</span>
      <span className={cn('inline-flex items-center gap-1.5 text-xs', f.availability_status === 'AVAILABLE' ? 'text-success' : 'text-muted')}>
        <span className={cn('h-2 w-2 rounded-full', dot[f.availability_status])} aria-hidden />{txt[f.availability_status]}
      </span>
    </li>
  )
}
export const availableFacilities = (w: Washroom) => (w.washroom_facilities ?? []).filter((f) => f.availability_status === 'AVAILABLE')
