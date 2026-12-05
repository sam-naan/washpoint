import { useCallback, useState } from 'react'
import type { LatLng } from '@/types'

export type GeoState = { status: 'idle' | 'loading' | 'ready' | 'denied' | 'unavailable'; position: LatLng | null; accuracy?: number }
export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: 'idle', position: null })
  const locate = useCallback((): Promise<LatLng | null> => new Promise((resolve) => {
    if (!('geolocation' in navigator)) { setState({ status: 'unavailable', position: null }); return resolve(null) }
    setState((s) => ({ ...s, status: 'loading' }))
    navigator.geolocation.getCurrentPosition(
      (p) => { const pos = { lat: p.coords.latitude, lng: p.coords.longitude }; setState({ status: 'ready', position: pos, accuracy: p.coords.accuracy }); resolve(pos) },
      (e) => { setState({ status: e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable', position: null }); resolve(null) },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    )
  }), [])
  return { ...state, locate, setPosition: (position: LatLng) => setState({ status: 'ready', position }) }
}
