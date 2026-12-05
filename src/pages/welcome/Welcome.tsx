import { Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Accessibility, AlertTriangle, ArrowRight, BadgeCheck, Clock, Droplets, MapPin, Navigation, PlusCircle, Route as RouteIcon, Search, Sparkles, Star } from 'lucide-react'
import { LogoLockup, LogoMark } from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'
import { listWashrooms } from '@/services/washrooms'
import { backendConfigured } from '@/lib/env'

const EASE = [0.16, 1, 0.3, 1] as const
const rise = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, ease: EASE, delay } })
const reveal = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.25 }, transition: { duration: 0.5, ease: EASE } }
const ROAD = 'M18 164 C 90 164, 70 118, 150 118 S 232 70, 318 66'

const CHECKS = [
  { icon: Sparkles, title: 'Cleanliness', text: 'Ratings from travellers and inspections' },
  { icon: Droplets, title: 'Water', text: 'Running water and handwashing' },
  { icon: Accessibility, title: 'Access', text: 'Wheelchair and women-friendly' },
  { icon: Clock, title: 'Open now', text: 'Hours and live availability' },
]
const STEPS = [
  { icon: Search, title: 'Find', text: 'Search near you or along the road you are driving.' },
  { icon: Navigation, title: 'Reach', text: 'See entry fee and hours, then get directions.' },
  { icon: Star, title: 'Rate', text: 'Leave a review so the next traveller knows.' },
]

/** What the app is, in one picture: a road with washroom stops along it. */
function RouteScene() {
  const stops = [{ x: '19%', y: '84%', label: 'Open now', d: 0.9 }, { x: '50%', y: '63%', label: 'Running water', d: 1.15 }, { x: '81%', y: '38%', label: 'Clean 4.8', d: 1.4 }]
  return (
    <div className="relative h-[184px] overflow-hidden rounded-[28px] border border-brand/15 bg-[radial-gradient(circle_at_80%_10%,#DCF1E6,#FFFFFF_72%)] shadow-card" role="img" aria-label="A road with washroom stops that are open, have water and are rated clean">
      <svg viewBox="0 0 340 184" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d={ROAD} fill="none" stroke="#E3EEE8" strokeWidth="18" strokeLinecap="round" />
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
  )
}

export default function Welcome() {
  const { session, role, loading } = useAuth()
  const stops = useQuery({ queryKey: ['welcome-stops'], enabled: backendConfigured, queryFn: () => listWashrooms() })
  // signed-in people skip the hero and land in the app
  if (!loading && session && role) return <Navigate to={role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/home'} replace />
  const photos = (stops.data ?? []).filter((w) => w.washroom_images?.length).slice(0, 6)

  return (
    <main className="flex min-h-full flex-col bg-canvas">
      <div className="flex-1 bg-[radial-gradient(90%_30%_at_80%_0%,#D6EEE2_0%,rgba(245,248,246,0)_70%)] pb-6">
        <motion.header {...rise(0)} className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
          <LogoLockup height={36} />
          <Link to="/login/traveller" className="rounded-full border border-brand/25 bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-card">Log in</Link>
        </motion.header>

        <motion.div {...rise(0.08)} className="px-5 pt-6">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"><RouteIcon className="h-3.5 w-3.5" aria-hidden />Made for road travellers</p>
          <h1 className="mt-3 font-display text-[32px] font-extrabold leading-[1.1] tracking-tight">No journey should wait for a <span className="text-brand">clean washroom.</span></h1>
          <p className="mt-2.5 font-display text-base font-bold text-brand-700">Find. Reach. Travel Comfortably.</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">WASHPOINT shows travellers where to stop, and lets places share their washroom.</p>
        </motion.div>

        <motion.div {...rise(0.16)} className="mt-5 px-5"><RouteScene /></motion.div>

        {photos.length > 0 && (
          <motion.section {...reveal} className="mt-8" aria-labelledby="peek">
            <div className="flex items-baseline justify-between px-5">
              <h2 id="peek" className="font-display text-lg font-extrabold">Look before you stop</h2>
              <span className="text-xs font-semibold text-muted">{stops.data!.length} verified listings</span>
            </div>
            <div className="no-scrollbar mt-3 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5">
              {photos.map((w) => (
                <figure key={w.id} className="w-[220px] shrink-0 snap-start overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                  <img src={w.washroom_images![0].image_url} alt={`Photo of ${w.name}`} loading="lazy" className="h-[140px] w-full object-cover" />
                  <figcaption className="truncate px-3 py-2 text-xs font-semibold">{w.name}</figcaption>
                </figure>
              ))}
            </div>
          </motion.section>
        )}

        <motion.section {...reveal} className="mt-8 px-5" aria-labelledby="checks">
          <h2 id="checks" className="font-display text-lg font-extrabold">Know what you will find</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {CHECKS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className={`rounded-2xl p-4 ${i === 0 || i === 3 ? 'bg-brand-50' : 'border border-line bg-white'}`}>
                <Icon className="h-6 w-6 text-brand" aria-hidden />
                <p className="mt-2 font-display text-sm font-bold">{title}</p>
                <p className="mt-0.5 text-xs leading-snug text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </motion.section>

        <motion.section {...reveal} className="mt-8 px-5" aria-labelledby="how">
          <h2 id="how" className="font-display text-lg font-extrabold">Three taps to relief</h2>
          <ol className="relative mt-4 space-y-4 before:absolute before:bottom-6 before:left-[21px] before:top-6 before:w-0.5 before:bg-brand/20">
            {STEPS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="relative flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white"><Icon className="h-5 w-5" aria-hidden /></span>
                <div><p className="font-display font-bold">{title}</p><p className="text-sm text-muted">{text}</p></div>
              </li>
            ))}
          </ol>
        </motion.section>

        <motion.section {...reveal} className="mx-5 mt-8 rounded-[28px] bg-[linear-gradient(135deg,#0C3B2D,#087F5B)] p-5 text-white">
          <BadgeCheck className="h-7 w-7" aria-hidden />
          <h2 className="mt-2 font-display text-xl font-extrabold text-white">Run a hotel, dhaba or fuel station?</h2>
          <p className="mt-1 text-sm text-white/90">List your washroom, show it with photos and get a verified badge that brings travellers to your door.</p>
          <Link to="/login/provider?mode=signup" className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-brand-700">Register your place<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </motion.section>
      </div>

      {/* the two choices stay within thumb reach while scrolling */}
      <motion.div {...rise(0.26)} className="sticky bottom-0 z-30 border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
        <div className="grid grid-cols-2 gap-2.5">
          <Link to="/login/traveller" className="flex h-[68px] flex-col items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#14A06F,#066847)] text-white shadow-[0_12px_22px_-12px_rgba(8,127,91,0.8)] transition-transform active:scale-[0.97]">
            <MapPin className="h-5 w-5" aria-hidden /><span className="mt-1 font-display text-[15px] font-extrabold">Find Washroom</span>
          </Link>
          <Link to="/login/provider" className="flex h-[68px] flex-col items-center justify-center rounded-2xl border-2 border-brand bg-white text-brand-700 transition-transform active:scale-[0.97]">
            <PlusCircle className="h-5 w-5" aria-hidden /><span className="mt-1 font-display text-[15px] font-extrabold">Provide Washroom</span>
          </Link>
        </div>
        <Link to="/emergency" className="mt-2 flex h-8 items-center justify-center gap-1.5 text-[13px] font-semibold text-[#B03A36]">
          <AlertTriangle className="h-4 w-4" aria-hidden />Urgent? Find one without signing in
        </Link>
      </motion.div>
    </main>
  )
}
