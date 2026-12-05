import { RotateCcw } from 'lucide-react'
import { CATEGORY_LABEL, FACILITY_LABEL, type Category, type FacilityType } from '@/types'
import { activeFilterCount, emptyFilters, type Filters } from '@/lib/filters'
import { cn } from '@/lib/utils'

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-full border px-3 py-1 text-xs font-medium transition-colors', on ? 'border-brand bg-brand-50 text-brand-700' : 'border-line bg-white hover:bg-canvas')}>{children}</button>
)
const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
const FAC: FacilityType[] = ['WHEELCHAIR_ACCESSIBLE', 'WOMEN_FRIENDLY', 'BABY_CHANGING', 'DRINKING_WATER', 'HANDWASHING', 'SEPARATE_GENDER']

export function FilterPanel({ value, onChange, hideCategory }: { value: Filters; onChange: (f: Filters) => void; hideCategory?: boolean }) {
  const n = activeFilterCount(value)
  const group = (t: string, c: React.ReactNode) => <fieldset className="space-y-2"><legend className="text-xs font-semibold uppercase tracking-wide text-muted">{t}</legend><div className="flex flex-wrap gap-1.5">{c}</div></fieldset>
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="font-display text-sm font-semibold">Filters{n > 0 && <span className="ml-1.5 rounded-full bg-brand px-1.5 text-[11px] text-white">{n}</span>}</h2>
        {n > 0 && <button className="inline-flex items-center gap-1 text-xs text-brand" onClick={() => onChange({ ...emptyFilters, q: value.q })}><RotateCcw className="h-3 w-3" />Reset</button>}</div>
      {!hideCategory && group('Category', <>
        <Chip on={value.category === 'ALL'} onClick={() => onChange({ ...value, category: 'ALL' })}>All</Chip>
        {(Object.keys(CATEGORY_LABEL) as Category[]).filter((c) => c !== 'OTHER').map((c) => <Chip key={c} on={value.category === c} onClick={() => onChange({ ...value, category: c })}>{CATEGORY_LABEL[c]}</Chip>)}
      </>)}
      {group('Facilities', FAC.map((f) => <Chip key={f} on={value.facilities.includes(f)} onClick={() => onChange({ ...value, facilities: toggle(value.facilities, f) })}>{FACILITY_LABEL[f]}</Chip>))}
      {group('Availability', <>
        <Chip on={value.openNow} onClick={() => onChange({ ...value, openNow: !value.openNow })}>Open now</Chip>
        <Chip on={value.free} onClick={() => onChange({ ...value, free: !value.free, paid: false })}>Free entry</Chip>
        <Chip on={value.paid} onClick={() => onChange({ ...value, paid: !value.paid, free: false })}>Paid entry</Chip>
        <Chip on={value.recent} onClick={() => onChange({ ...value, recent: !value.recent })}>Recently updated</Chip>
      </>)}
      {group('Cleanliness', (['Excellent', 'Good', 'Average', 'Poor'] as const).map((c) => <Chip key={c} on={value.cleanliness.includes(c)} onClick={() => onChange({ ...value, cleanliness: toggle(value.cleanliness, c) })}>{c}</Chip>))}
    </div>
  )
}
