import { Link, NavLink, useNavigate } from 'react-router-dom'
import { User, LogOut } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

const links = [
  { to: '/', label: 'Home', end: true }, { to: '/discover', label: 'Discover' }, { to: '/route-planner', label: 'Route Planner' },
  { to: '/business', label: 'For Businesses' }, { to: '/about', label: 'About' },
]
/** Phone: slim app bar (tab bar handles navigation). Desktop: full top navigation. */
export function SiteHeader({ compact = false }: { compact?: boolean }) {
  const { session, profile, signOut, role } = useAuth()
  const nav = useNavigate()
  const portal = role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/profile'
  const cls = ({ isActive }: { isActive: boolean }) => cn('rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-black/5', isActive ? 'text-brand' : 'text-ink')
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className={cn('flex h-14 items-center justify-between gap-4 lg:h-16', compact ? 'px-4' : 'container-page')}>
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={cls}>{l.label}</NavLink>)}
          {session && <NavLink to="/saved" className={cls}>Saved</NavLink>}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {session ? (
            <>
              <Button asChild variant="outline" size="sm"><Link to={portal}><User className="h-4 w-4" />{profile?.full_name?.split(' ')[0] ?? 'Account'}</Link></Button>
              <Button variant="ghost" size="icon" aria-label="Log out" onClick={async () => { await signOut(); nav('/') }}><LogOut className="h-4 w-4" /></Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/login">Login</Link></Button>
              <Button asChild size="sm"><Link to="/register">Get Started</Link></Button>
            </>
          )}
        </div>
        <Link
          to={session ? portal : '/login'}
          aria-label={session ? 'My account' : 'Log in'}
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-ink transition-transform duration-150 active:scale-95 lg:hidden"
        >
          <User className="h-[18px] w-[18px]" aria-hidden />
        </Link>
      </div>
    </header>
  )
}
