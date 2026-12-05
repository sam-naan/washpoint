import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Bookmark, Compass, House, Route as RouteIcon, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const tabs = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/discover', label: 'Explore', icon: Compass },
  { to: '/route-planner', label: 'Route', icon: RouteIcon },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/profile', label: 'Profile', icon: User },
]
const HIDE = ['/', '/login', '/register', '/forgot-password', '/reset-password', '/admin', '/business']
const FULL_BLEED = ['/discover', '/route-planner']

/** Phone tab bar. Hidden on the home screen, auth and portals, and on desktop (the header carries navigation there). */
export function BottomNav() {
  const { pathname } = useLocation()
  if (HIDE.some((p) => pathname === p || (p !== '/' && pathname.startsWith(p + '/')))) return null
  const spacer = !FULL_BLEED.includes(pathname)
  return (
    <>
      {spacer && <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] lg:hidden" />}
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid h-16 max-w-[480px] grid-cols-5">
          {tabs.map(({ to, label, icon: Icon, end }) => (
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
