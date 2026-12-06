import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/integrations/supabase/client'
import { backendConfigured } from '@/lib/env'
import type { Profile, Role } from '@/types'

interface AuthCtx {
  session: Session | null; profile: Profile | null; loading: boolean; role: Role | null
  refreshProfile: () => Promise<void>; signOut: () => Promise<void>
  /** true for a moment after the person logs out, so screens know to go to the start page instead of the sign-in */
  justSignedOut: boolean
}
const Ctx = createContext<AuthCtx>({ session: null, profile: null, loading: true, role: null, refreshProfile: async () => {}, signOut: async () => {}, justSignedOut: false })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(backendConfigured)
  const [justSignedOut, setJustSignedOut] = useState(false)

  const loadProfile = async (uid: string | undefined) => {
    if (!uid) { setProfile(null); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
    setProfile((data as Profile) ?? null)
  }

  useEffect(() => {
    if (!backendConfigured) return
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await loadProfile(data.session?.user.id); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      // defer to avoid deadlocks inside the auth callback
      setTimeout(() => { void loadProfile(s?.user.id) }, 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <Ctx.Provider value={{
      session, profile, loading, role: profile && !profile.suspended ? profile.role : null,
      refreshProfile: () => loadProfile(session?.user.id),
      justSignedOut,
      signOut: async () => { setJustSignedOut(true); await supabase.auth.signOut(); setSession(null); setProfile(null); setTimeout(() => setJustSignedOut(false), 2000) },
    }}>{children}</Ctx.Provider>
  )
}
export const useAuth = () => useContext(Ctx)
