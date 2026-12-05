import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

export function PortalShell({ title, items }: { title: string; items: { to: string; label: string; icon: React.ReactNode }[] }) {
  const { signOut, profile } = useAuth()
  const nav = useNavigate()
  const cls = ({ isActive }: { isActive: boolean }) => cn('flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-700' : 'text-ink/80 hover:bg-black/5')
  return (
    <div className="min-h-full bg-canvas lg:flex">
      <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-3 lg:block lg:py-5">
          <Logo to="/business/dashboard" />
          <p className="eyebrow">{title}</p>
          <button type="button" aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white" onClick={async () => { await signOut(); nav('/') }}><LogOut className="h-[18px] w-[18px]" aria-hidden /></button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0" aria-label={title}>
          {items.map((i) => <NavLink key={i.to} to={i.to} className={cls}>{i.icon}{i.label}</NavLink>)}
        </nav>
        <div className="hidden border-t border-line p-3 lg:absolute lg:bottom-0 lg:block lg:w-60">
          <p className="truncate px-3 text-xs text-muted">{profile?.email}</p>
          <button className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-black/5" onClick={async () => { await signOut(); nav('/') }}><LogOut className="h-4 w-4" />Log out</button>
          <Link to="/discover" className="block px-3 py-1 text-xs text-brand">View traveller app</Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  )
}
