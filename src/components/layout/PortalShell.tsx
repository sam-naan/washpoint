import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

/** Header for the provider and admin areas. `tabs={false}` leaves navigation to the bottom bar. */
export function PortalShell({ title, items, tabs = true }: { title: string; items: { to: string; label: string; icon: React.ReactNode }[]; tabs?: boolean }) {
  const { signOut } = useAuth()
  const nav = useNavigate()
  const cls = ({ isActive }: { isActive: boolean }) => cn('flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors', isActive ? 'bg-brand text-white' : 'border border-line bg-white text-ink/80')
  return (
    <div className="min-h-full bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Logo to={items[0].to} height={30} />
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{title}</span>
            <button type="button" aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white" onClick={async () => { await signOut(); nav('/') }}><LogOut className="h-[18px] w-[18px]" aria-hidden /></button>
          </div>
        </div>
        {tabs && <nav className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3" aria-label={title}>
          {items.map((i) => <NavLink key={i.to} to={i.to} className={cls}>{i.icon}{i.label}</NavLink>)}
        </nav>}
      </header>
      <main className="p-4 pb-8"><Outlet /></main>
    </div>
  )
}
