import { Link } from 'react-router-dom'
import { Stars } from '@/components/ui'
import { EntryBadge, OpenBadge } from '@/components/washrooms/parts'
import { isRepresentative } from '@/lib/photoCredits'
import { effectiveCleanliness } from '@/lib/utils'
import { CATEGORY_LABEL, FACILITY_LABEL, type FacilityType, type Washroom } from '@/types'

/**
 * Large photo card. `action` is a control shown over the photo (for example a remove button);
 * it sits beside the link, never inside it, so no interactive element is nested in another.
 */
export function PlaceCard({ w, action }: { w: Washroom; action?: React.ReactNode }) {
  const rating = effectiveCleanliness(w)
  const photos = w.washroom_images ?? []
  const facilities = (w.washroom_facilities ?? []).filter((f) => f.availability_status === 'AVAILABLE').slice(0, 3)
  return (
    <div className="relative">
      <Link to={`/washroom/${w.id}`} aria-label={`${w.name}, ${CATEGORY_LABEL[w.category]}`} className="block overflow-hidden rounded-[24px] border border-line bg-white shadow-card transition-transform duration-150 active:scale-[0.99]">
        <div className="relative h-[168px] bg-brand-50">
          {photos[0] && <img src={photos[0].image_url} alt={`Photo of ${w.name}`} loading="lazy" className="h-full w-full object-cover" />}
          <span className="absolute left-3 top-3"><OpenBadge w={w} /></span>
          {isRepresentative(photos[0]?.image_url) && <span className="absolute bottom-3 left-3 rounded-full bg-ink/65 px-2.5 py-1 text-[11px] font-semibold text-white">Representative photo</span>}
          {photos.length > 1 && <span className="absolute bottom-3 right-3 rounded-full bg-ink/60 px-2.5 py-1 text-[11px] font-semibold text-white">{photos.length} photos</span>}
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 truncate font-display text-base font-bold">{w.name}</h3>
            {rating != null && <span className="flex shrink-0 items-center gap-1 text-sm font-bold"><Stars value={rating} size={12} />{Number(rating).toFixed(1)}</span>}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted">{CATEGORY_LABEL[w.category]} · {w.address}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <EntryBadge w={w} />
            {facilities.map((f) => <span key={f.facility_type} className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink/80">{FACILITY_LABEL[f.facility_type as FacilityType]}</span>)}
          </div>
        </div>
      </Link>
      {action && <div className="absolute right-3 top-3">{action}</div>}
    </div>
  )
}
