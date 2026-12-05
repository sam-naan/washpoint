import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, User, LogOut } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

const links = [
  { to: '/', label: 'Home', end: true }, { to: '/discover', label: 'Discover' }, { to: '/route-planner', label: 'Route Planner' },
  { to: '/business', label: 'For Businesses' }, { to: '/about', label: 'About' },
]
export function SiteHeader({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false)
  const { session, profile, signOut, role } = useAuth()
  const nav = useNavigate()
  const portal = role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/profile'
  const cls = ({ isActive }: { isActive: boolean }) => cn('rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-black/5', isActive ? 'text-brand' : 'text-ink')
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className={cn('flex h-16 items-center justify-between gap-4', compact ? 'px-4' : 'container-page')}>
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
        <button className="rounded-md p-2 lg:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-line bg-white px-4 pb-4 lg:hidden">
          <nav className="flex flex-col py-2" aria-label="Mobile">
            {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={cls} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
            {session && <><NavLink to="/saved" className={cls} onClick={() => setOpen(false)}>Saved</NavLink><NavLink to={portal} className={cls} onClick={() => setOpen(false)}>My account</NavLink></>}
          </nav>
          <div className="flex gap-2">
            {session ? <Button variant="outline" className="flex-1" onClick={async () => { await signOut(); setOpen(false); nav('/') }}>Log out</Button>
              : <><Button asChild variant="outline" className="flex-1"><Link to="/login" onClick={() => setOpen(false)}>Login</Link></Button><Button asChild className="flex-1"><Link to="/register" onClick={() => setOpen(false)}>Get Started</Link></Button></>}
          </div>
        </div>
      )}
    </header>
  )
}
