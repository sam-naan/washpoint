import { useSyncExternalStore } from 'react'
import { Capacitor } from '@capacitor/core'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> }

let pending: InstallEvent | null = null
const listeners = new Set<() => void>()
const set = (e: InstallEvent | null) => { pending = e; listeners.forEach((l) => l()) }

/** Call once at startup: the browser may offer installation before the home screen is on screen. */
export function initPwa() {
  if (Capacitor.isNativePlatform()) return // already installed as the Android app
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); set(e as InstallEvent) })
  window.addEventListener('appinstalled', () => set(null))
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
  }
}

/** Returns an install action while the browser allows installing, otherwise null. */
export function useInstall() {
  const e = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => pending)
  if (!e) return null
  return async () => { await e.prompt(); await e.userChoice; set(null) }
}
