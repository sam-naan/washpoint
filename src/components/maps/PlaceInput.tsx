import { useEffect, useState } from 'react'
import { autocomplete, type Place } from '@/integrations/maps/geoapify'
import { mapsConfigured } from '@/lib/env'
import { Input } from '@/components/ui'
import type { LatLng } from '@/types'

/** Text input with Geoapify place suggestions (India). Falls back to a plain input without a key. */
export function PlaceInput({ value, onChange, onPlace, placeholder, label, id }: {
  value: string; onChange: (v: string) => void; onPlace?: (p: { label: string; location: LatLng }) => void; placeholder?: string; label: string; id: string
}) {
  const [options, setOptions] = useState<Place[]>([])
  const [typed, setTyped] = useState('')

  useEffect(() => {
    if (!mapsConfigured || typed.trim().length < 3) { setOptions([]); return }
    const ctl = new AbortController()
    const t = setTimeout(() => { autocomplete(typed.trim(), ctl.signal).then(setOptions).catch(() => {}) }, 300)
    return () => { clearTimeout(t); ctl.abort() }
  }, [typed])

  const close = () => { setOptions([]); setTyped('') }
  const pick = (p: Place) => { onChange(p.label); onPlace?.(p); close() }

  return (
    <div className="relative">
      <Input id={id} aria-label={label} placeholder={placeholder} value={value} autoComplete="off"
        onChange={(e) => { onChange(e.target.value); setTyped(e.target.value) }}
        onBlur={() => setTimeout(close, 150)} />
      {options.length > 0 && (
        <ul role="listbox" aria-label={`${label} suggestions`} className="absolute inset-x-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-line bg-white py-1 shadow-pop">
          {options.map((p) => (
            <li key={`${p.label}${p.location.lat}`} role="option" aria-selected="false">
              <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-brand-50" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)}>{p.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
