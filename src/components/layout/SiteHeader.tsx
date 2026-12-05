import { Link, useNavigate } from 'react-router-dom'
import { LogOut, User } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'

const round = 'grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink transition-transform duration-150 active:scale-95'

/** Slim app bar; the bottom tab bar handles navigation. */
export function SiteHeader({ compact = false }: { compact?: boolean }) {
  const { session, signOut, role } = useAuth()
  const nav = useNavigate()
  const portal = role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/profile'
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className={`flex h-14 items-center justify-between gap-4 ${compact ? 'px-4' : 'container-page'}`}>
        <Logo to="/home" />
        <div className="flex gap-2">
          <Link to={session ? portal : '/login'} aria-label={session ? 'My account' : 'Log in'} className={round}><User className="h-[18px] w-[18px]" aria-hidden /></Link>
          {session && <button type="button" aria-label="Log out" className={round} onClick={async () => { await signOut(); nav('/') }}><LogOut className="h-[18px] w-[18px]" aria-hidden /></button>}
        </div>
      </div>
    </header>
  )
}
