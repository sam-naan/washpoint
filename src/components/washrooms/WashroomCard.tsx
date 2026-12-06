import { Droplets, Accessibility, Baby, MapPin, Navigation } from 'lucide-react'
import { fmtDistance, timeAgo, cn } from '@/lib/utils'
import type { Washroom } from '@/types'
import { isRepresentative } from '@/lib/photoCredits'
import { CATEGORY_LABEL } from '@/types'
import { CleanlinessInline, EntryBadge, OpenBadge, VerificationBadge, availableFacilities } from './parts'

const icons = { RUNNING_WATER: Droplets, WHEELCHAIR_ACCESSIBLE: Accessibility, BABY_CHANGING: Baby } as const

export function WashroomCard({ w, selected, onSelect, extra }: { w: Washroom; selected?: boolean; onSelect?: () => void; extra?: React.ReactNode }) {
  const img = w.washroom_images?.[0]?.image_url
  const facs = availableFacilities(w).slice(0, 4)
  return (
    <div className={cn('rounded-2xl border bg-white shadow-card transition-[transform,border-color] duration-150 hover:border-brand/50', selected ? 'border-brand ring-2 ring-brand/15' : 'border-line')}>
    <button type="button" onClick={onSelect} aria-pressed={selected} aria-label={`${w.name}, ${CATEGORY_LABEL[w.category]}`} className="flex w-full gap-3 p-3.5 text-left active:scale-[0.99]">
      <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-brand-50">
        {isRepresentative(img) && <span className="absolute inset-x-0 bottom-0 z-10 bg-ink/65 py-0.5 text-center text-[9px] font-semibold text-white">Representative</span>}
        {img ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-brand/60"><MapPin className="h-6 w-6" aria-hidden /></div>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-display text-sm font-semibold">{w.name}</h3>
          <span className="shrink-0 text-xs font-medium text-muted">{w.distance_m != null ? fmtDistance(w.distance_m) : ''}</span>
        </div>
        <p className="text-xs text-muted">{CATEGORY_LABEL[w.category]}</p>
        <div className="mt-1"><CleanlinessInline w={w} /></div>
        <div className="mt-1.5 flex flex-wrap gap-1"><OpenBadge w={w} /><EntryBadge w={w} /></div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <ul className="flex flex-wrap gap-1.5 text-muted" aria-label="Main facilities">
            {facs.map((f) => { const I = icons[f.facility_type as keyof typeof icons] ?? Navigation; return <li key={f.facility_type} title={f.facility_type}><I className="h-3.5 w-3.5" aria-label={f.facility_type} /></li> })}
          </ul>
          <span className="text-[11px] text-muted">Updated {timeAgo(w.last_updated_at)}</span>
        </div>
        <div className="mt-1.5"><VerificationBadge w={w} /></div>
      </div>
    </button>
    {extra && <div className="px-3.5 pb-3.5">{extra}</div>}
    </div>
  )
}
export function CardSkeletons({ n = 4 }: { n?: number }) {
  return <>{Array.from({ length: n }).map((_, i) => <div key={i} className="h-[150px] animate-pulse rounded-2xl border border-line bg-white" aria-hidden />)}</>
}
