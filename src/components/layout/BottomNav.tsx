import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Bookmark, Compass, Droplets, House, LayoutDashboard, MessageSquare, PlusCircle, Route as RouteIcon, Settings, User } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

const tabs = [
  { to: '/home', label: 'Home', icon: House, end: true },
  { to: '/discover', label: 'Explore', icon: Compass },
  { to: '/route-planner', label: 'Route', icon: RouteIcon },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/profile', label: 'Profile', icon: User },
]
const providerTabs = [
  { to: '/business/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/business/washrooms', label: 'Washrooms', icon: Droplets },
  { to: '/business/add-washroom', label: 'Add', icon: PlusCircle },
  { to: '/business/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/business/settings', label: 'Settings', icon: Settings },
]
const HIDE = ['/login', '/register', '/forgot-password', '/reset-password', '/admin']
const FULL_BLEED = ['/discover', '/route-planner']

/** Bottom tab bar. Providers get their own tabs on business screens; hidden on the hero, sign-in and admin screens. */
export function BottomNav() {
  const { pathname } = useLocation()
  const { role } = useAuth()
  const business = pathname === '/business' || pathname.startsWith('/business/')
  if (pathname === '/' || (business && role !== 'BUSINESS_OWNER' && role !== 'ADMIN')) return null
  if (HIDE.some((p) => pathname === p || (p !== '/' && pathname.startsWith(p + '/')))) return null
  const spacer = !FULL_BLEED.includes(pathname)
  return (
    <>
      {spacer && <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] lg:hidden" />}
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <ul className="mx-auto grid h-16 max-w-[480px] grid-cols-5">
          {(business ? providerTabs : tabs).map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className="relative flex h-full flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform duration-150">
                {({ isActive }) => (
                  <>
                    <span className="relative grid h-8 w-14 place-items-center">
                      {isActive && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-brand-50" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                      <Icon className={cn('relative h-[22px] w-[22px]', isActive ? 'text-brand-700' : 'text-muted')} strokeWidth={isActive ? 2.4 : 2} aria-hidden />
                    </span>
                    <span className={cn('text-[11px] font-semibold', isActive ? 'text-brand-700' : 'text-muted')}>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
