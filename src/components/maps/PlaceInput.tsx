import { useEffect, useRef } from 'react'
import { loadGoogle } from '@/integrations/maps/google'
import { mapsConfigured } from '@/lib/env'
import { Input } from '@/components/ui'
import type { LatLng } from '@/types'

/** Text input with Google Places Autocomplete (restricted to India). Falls back to a plain input without a key. */
export function PlaceInput({ value, onChange, onPlace, placeholder, label, id }: {
  value: string; onChange: (v: string) => void; onPlace?: (p: { label: string; location: LatLng }) => void; placeholder?: string; label: string; id: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  const cb = useRef(onPlace); cb.current = onPlace
  const chg = useRef(onChange); chg.current = onChange
  useEffect(() => {
    if (!mapsConfigured || !ref.current) return
    let ac: google.maps.places.Autocomplete | undefined
    loadGoogle().then((g) => {
      if (!ref.current) return
      ac = new g.maps.places.Autocomplete(ref.current, { componentRestrictions: { country: 'in' }, fields: ['geometry', 'formatted_address', 'name'] })
      ac.addListener('place_changed', () => {
        const p = ac!.getPlace()
        if (p.geometry?.location) {
          const label = p.formatted_address ?? p.name ?? ''
          chg.current(label)
          cb.current?.({ label, location: { lat: p.geometry.location.lat(), lng: p.geometry.location.lng() } })
        }
      })
    }).catch(() => {})
    return () => { if (ac) google.maps.event.clearInstanceListeners(ac) }
  }, [])
  return <Input id={id} ref={ref} aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
}
