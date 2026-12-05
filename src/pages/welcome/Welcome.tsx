import { Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, MapPin, Navigation, PlusCircle, Search, Star } from 'lucide-react'
import { LogoLockup, LogoMark } from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'

const EASE = [0.16, 1, 0.3, 1] as const
const rise = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, ease: EASE, delay } })
const ROAD = 'M18 164 C 90 164, 70 118, 150 118 S 232 70, 318 66'

const STEPS = [
  { icon: Search, title: 'Find', text: 'Nearby or on route' },
  { icon: Navigation, title: 'Reach', text: 'Get directions' },
  { icon: Star, title: 'Rate', text: 'Help the next one' },
]

/** What the app is, in one picture: a road with washroom stops along it. */
function RouteScene() {
  const stops = [{ x: '19%', y: '84%', label: 'Open now', d: 0.9 }, { x: '50%', y: '63%', label: 'Running water', d: 1.15 }, { x: '81%', y: '38%', label: 'Clean 4.8', d: 1.4 }]
  return (
    <div className="overflow-hidden rounded-[26px] border border-brand/15 bg-white shadow-card">
      <div className="relative h-[184px] bg-[radial-gradient(circle_at_80%_10%,#DCF1E6,#F4FAF7_70%)]" role="img" aria-label="A road with washroom stops that are open, have water and are rated clean">
        <svg viewBox="0 0 340 184" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d={ROAD} fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round" />
          <motion.path d={ROAD} fill="none" stroke="#087F5B" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.35 }} />
        </svg>
        {stops.map((s) => (
          <div key={s.label} aria-hidden className="absolute -translate-x-1/2 -translate-y-full" style={{ left: s.x, top: s.y }}>
            <motion.div className="flex flex-col items-center" initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: s.d }}>
              <span className="mb-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink shadow-card">{s.label}</span>
              <LogoMark size={34} />
            </motion.div>
          </div>
        ))}
      </div>
      <ul className="grid grid-cols-3 divide-x divide-line border-t border-line">
        {STEPS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col items-center px-1 py-3 text-center">
            <Icon className="h-5 w-5 text-brand" aria-hidden />
            <span className="mt-1 font-display text-sm font-bold">{title}</span>
            <span className="text-[11px] leading-tight text-muted">{text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function BigButton({ to, title, hint, primary, icon }: { to: string; title: string; hint: string; primary?: boolean; icon: React.ReactNode }) {
  return (
    <motion.div whileTap={{ scale: 0.975 }}>
      <Link to={to} className={`flex h-[78px] items-center gap-3.5 rounded-[22px] px-4 ${primary
        ? 'bg-[linear-gradient(135deg,#14A06F_0%,#087F5B_55%,#066847_100%)] text-white shadow-[0_16px_28px_-14px_rgba(8,127,91,0.7)]'
        : 'border border-brand/30 bg-white text-ink shadow-card'}`}>
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${primary ? 'bg-white/20' : 'bg-brand-50 text-brand-700'}`}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[19px] font-extrabold leading-tight">{title}</span>
          <span className={`block text-[13px] ${primary ? 'text-white/90' : 'text-muted'}`}>{hint}</span>
        </span>
        <ArrowRight className={`h-5 w-5 shrink-0 ${primary ? 'text-white' : 'text-brand'}`} strokeWidth={2.4} aria-hidden />
      </Link>
    </motion.div>
  )
}

export default function Welcome() {
  const { session, role, loading } = useAuth()
  // signed-in people skip the hero and land in the app
  if (!loading && session && role) return <Navigate to={role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/home'} replace />
  return (
    <main className="flex min-h-full flex-col bg-canvas bg-[radial-gradient(90%_45%_at_80%_0%,#D6EEE2_0%,rgba(245,248,246,0)_70%)] px-5 pb-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <motion.header {...rise(0)}><LogoLockup height={36} /></motion.header>

      <motion.div {...rise(0.08)} className="mt-5">
        <h1 className="font-display text-[29px] font-extrabold leading-[1.12] tracking-tight">No journey should wait for a <span className="text-brand">clean washroom.</span></h1>
        <p className="mt-2 font-display text-[15px] font-bold text-brand-700">Find. Reach. Travel Comfortably.</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">WASHPOINT shows travellers where to stop, and lets places share their washroom.</p>
      </motion.div>

      <motion.div {...rise(0.16)} className="mt-4"><RouteScene /></motion.div>

      <motion.div {...rise(0.26)} className="mt-auto space-y-3 pt-4">
        <BigButton primary to="/login/traveller" title="Find Washroom" hint="For travellers" icon={<MapPin className="h-6 w-6" aria-hidden />} />
        <BigButton to="/login/provider" title="Provide Washroom" hint="Hotels, dhabas, fuel stations" icon={<PlusCircle className="h-6 w-6" aria-hidden />} />
        <Link to="/emergency" className="flex h-10 items-center justify-center gap-2 text-sm font-semibold text-[#B03A36]">
          <AlertTriangle className="h-4 w-4" aria-hidden />Urgent? Find one without signing in
        </Link>
      </motion.div>
    </main>
  )
}
