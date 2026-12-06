import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Accessibility, AlertTriangle, ArrowRight, BadgeCheck, Clock, Droplets, MapPin, Navigation, Pause, Play, PlusCircle, Search, Sparkles, Star } from 'lucide-react'
import { LogoLockup, LogoMark } from '@/components/Logo'
import { useAuth } from '@/hooks/useAuth'
import { listWashrooms } from '@/services/washrooms'
import { backendConfigured } from '@/lib/env'
import { cn } from '@/lib/utils'
import { isRepresentative } from '@/lib/photoCredits'
import type { Washroom } from '@/types'

const EASE = [0.16, 1, 0.3, 1] as const
const rise = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, ease: EASE, delay } })
const pop = (i: number) => ({ initial: { opacity: 0, y: 16, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: 'spring' as const, stiffness: 300, damping: 22, delay: 0.18 + i * 0.1 } })
const ROAD = 'M18 164 C 90 164, 70 118, 150 118 S 232 70, 318 66'
const SECONDS_PER_CARD = 4.5

const CHECKS = [
  { icon: Sparkles, title: 'Cleanliness', text: 'Ratings and inspections' },
  { icon: Droplets, title: 'Water', text: 'Running water, handwash' },
  { icon: Accessibility, title: 'Access', text: 'Wheelchair, women-friendly' },
  { icon: Clock, title: 'Open now', text: 'Hours and availability' },
]
const STEPS = [
  { icon: Search, title: 'Find', text: 'Search near you or along your road.' },
  { icon: Navigation, title: 'Reach', text: 'Check fee and hours, get directions.' },
  { icon: Star, title: 'Rate', text: 'Review it for the next traveller.' },
]

const CardTitle = ({ children, sub }: { children: React.ReactNode; sub: string }) => (
  <div className="px-5 pt-5">
    <h2 className="font-display text-xl font-extrabold leading-tight">{children}</h2>
    <p className="mt-1 text-[13px] text-muted">{sub}</p>
  </div>
)

function RouteCard() {
  const stops = [{ x: '19%', y: '84%', label: 'Open now', d: 0.8 }, { x: '50%', y: '63%', label: 'Running water', d: 1.05 }, { x: '81%', y: '38%', label: 'Clean 4.8', d: 1.3 }]
  return (
    <>
      <CardTitle sub="Pick where you are going and see washrooms on the way.">Stops along your road</CardTitle>
      <div className="relative mt-auto h-[220px] bg-[radial-gradient(circle_at_80%_20%,#DCF1E6,#FFFFFF_72%)]" role="img" aria-label="A road with washroom stops that are open, have water and are rated clean">
        <svg viewBox="0 0 340 184" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d={ROAD} fill="none" stroke="#E3EEE8" strokeWidth="18" strokeLinecap="round" />
          <motion.path d={ROAD} fill="none" stroke="#087F5B" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeInOut', delay: 0.25 }} />
        </svg>
        {stops.map((s) => (
          <div key={s.label} aria-hidden className="absolute -translate-x-1/2 -translate-y-full" style={{ left: s.x, top: s.y }}>
            <motion.div className="flex flex-col items-center" initial={{ opacity: 0, y: -22 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 13, delay: s.d }}>
              <span className="mb-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink shadow-card">{s.label}</span>
              <LogoMark size={36} />
            </motion.div>
          </div>
        ))}
      </div>
    </>
  )
}

function PhotoCard({ stops }: { stops: Washroom[] }) {
  const photos = stops.filter((w) => w.washroom_images?.length).slice(0, 4)
  return (
    <>
      <CardTitle sub={photos.some((w) => isRepresentative(w.washroom_images![0].image_url)) ? `${stops.length} listings. Representative photos shown.` : `${stops.length} verified listings to browse.`}>Look before you stop</CardTitle>
      <div className="mt-4 grid flex-1 grid-cols-2 grid-rows-2 gap-2 px-4 pb-4">
        {photos.map((w, i) => (
          <motion.figure key={w.id} {...pop(i)} className="relative min-h-0 overflow-hidden rounded-2xl bg-brand-50">
            <img src={w.washroom_images![0].image_url} alt={`Photo of ${w.name}`} className="absolute inset-0 h-full w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-ink/75 to-transparent px-2 pb-1.5 pt-4 text-[11px] font-semibold text-white">{w.name}</figcaption>
          </motion.figure>
        ))}
      </div>
    </>
  )
}

function ChecksCard() {
  return (
    <>
      <CardTitle sub="Every listing shows what matters before you arrive.">Know what you will find</CardTitle>
      <ul className="mt-4 grid flex-1 grid-cols-2 gap-2.5 px-4 pb-4">
        {CHECKS.map(({ icon: Icon, title, text }, i) => (
          <motion.li key={title} {...pop(i)} className={cn('flex flex-col justify-center rounded-2xl p-3.5', i === 0 || i === 3 ? 'bg-brand-50' : 'border border-line')}>
            <Icon className="h-7 w-7 text-brand" aria-hidden />
            <p className="mt-2 font-display text-sm font-bold">{title}</p>
            <p className="mt-0.5 text-xs leading-snug text-muted">{text}</p>
          </motion.li>
        ))}
      </ul>
    </>
  )
}

function StepsCard() {
  return (
    <>
      <CardTitle sub="From searching to reviewing in under a minute.">Three taps to relief</CardTitle>
      <ol className="flex flex-1 flex-col justify-center gap-3 px-4 pb-4">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <motion.li key={title} {...pop(i)} className="flex items-center gap-3.5 rounded-2xl bg-canvas p-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white"><Icon className="h-5 w-5" aria-hidden /></span>
            <div><p className="font-display font-bold">{title}</p><p className="text-[13px] leading-snug text-muted">{text}</p></div>
          </motion.li>
        ))}
      </ol>
    </>
  )
}

function ProviderCard() {
  return (
    <div className="flex h-full flex-col justify-center bg-[linear-gradient(140deg,#0C3B2D,#087F5B)] p-6 text-white">
      <motion.span {...pop(0)} className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15"><BadgeCheck className="h-8 w-8" aria-hidden /></motion.span>
      <motion.h2 {...pop(1)} className="mt-4 font-display text-2xl font-extrabold leading-tight text-white">Run a hotel, dhaba or fuel station?</motion.h2>
      <motion.p {...pop(2)} className="mt-2 text-sm text-white/90">List your washroom with photos and earn a verified badge that brings travellers to your door.</motion.p>
      <motion.div {...pop(3)}>
        <Link to="/login/provider?mode=signup" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-brand-700">Register your place<ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </motion.div>
    </div>
  )
}

/** Swipeable deck. It advances by itself until the visitor takes over. */
function Deck({ stops }: { stops: Washroom[] }) {
  const reduce = useReducedMotion()
  const [[currentId, dir], setPage] = useState<[string, number]>(['route', 1])
  const [playing, setPlaying] = useState(true)
  const cards = [
    { id: 'route', label: 'Stops along your road', node: <RouteCard /> },
    ...(stops.some((w) => w.washroom_images?.length) ? [{ id: 'photos', label: 'Photos', node: <PhotoCard stops={stops} /> }] : []),
    { id: 'checks', label: 'What you will find', node: <ChecksCard /> },
    { id: 'steps', label: 'How it works', node: <StepsCard /> },
    { id: 'provider', label: 'For providers', node: <ProviderCard /> },
  ]
  const count = cards.length
  const index = Math.max(0, cards.findIndex((c) => c.id === currentId))
  const current = cards[index]
  const auto = playing && !reduce
  const go = (next: number, direction: number) => setPage([cards[(next + count) % count].id, direction])

  useEffect(() => {
    if (!auto) return
    const t = setTimeout(() => setPage([cards[(index + 1) % count].id, 1]), SECONDS_PER_CARD * 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, currentId, count])

  return (
    <section aria-roledescription="carousel" aria-label="About WASHPOINT" className="px-5">
      <div className="relative h-[372px]" onPointerDown={() => setPlaying(false)}>
        {/* the edges of the cards waiting underneath */}
        <div aria-hidden className="absolute inset-x-8 bottom-[-14px] top-6 rounded-[28px] bg-brand/10" />
        <div aria-hidden className="absolute inset-x-4 bottom-[-7px] top-3 rounded-[28px] bg-brand/15" />
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.article
            key={current.id}
            aria-roledescription="slide"
            aria-label={current.label}
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: d > 0 ? 70 : -340, rotate: d > 0 ? 3 : -8, scale: 0.94, opacity: 0 }),
              center: { x: 0, rotate: 0, scale: 1, opacity: 1, zIndex: 2 },
              exit: (d: number) => ({ x: d > 0 ? -340 : 70, rotate: d > 0 ? -8 : 3, scale: 0.94, opacity: 0, zIndex: 1 }),
            }}
            initial="enter" animate="center" exit="exit"
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5}
            onDragEnd={(_, info) => { if (info.offset.x < -60) go(index + 1, 1); else if (info.offset.x > 60) go(index - 1, -1) }}
            className="absolute inset-0 flex touch-pan-y flex-col overflow-hidden rounded-[28px] border border-brand/15 bg-white shadow-pop"
          >
            {current.node}
          </motion.article>
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center justify-center gap-1">
        {cards.map((c, i) => (
          <button key={c.id} type="button" aria-label={`Show card: ${c.label}`} aria-current={i === index} onClick={() => { setPlaying(false); go(i, i > index ? 1 : -1) }} className="grid h-7 place-items-center px-1">
            <span className={cn('relative block h-2 overflow-hidden rounded-full transition-all', i === index ? 'w-7 bg-brand/25' : 'w-2 bg-brand/25')}>
              {i === index && <motion.span key={`${c.id}-${auto}`} className="absolute inset-y-0 left-0 rounded-full bg-brand" initial={{ width: auto ? '0%' : '100%' }} animate={{ width: '100%' }} transition={{ duration: auto ? SECONDS_PER_CARD : 0, ease: 'linear' }} />}
            </span>
          </button>
        ))}
        {!reduce && (
          <button type="button" aria-label={playing ? 'Pause cards' : 'Play cards'} onClick={() => setPlaying((p) => !p)} className="ml-2 grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-brand-700">
            {playing ? <Pause className="h-3.5 w-3.5" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}
          </button>
        )}
      </div>
    </section>
  )
}

export default function Welcome() {
  const { session, role, loading } = useAuth()
  const stops = useQuery({ queryKey: ['welcome-stops'], enabled: backendConfigured, queryFn: () => listWashrooms() })
  // signed-in people skip the hero and land in the app
  if (!loading && session && role) return <Navigate to={role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/home'} replace />

  return (
    <main className="flex min-h-full flex-col overflow-x-hidden bg-canvas">
      <div className="flex-1 bg-[radial-gradient(90%_40%_at_80%_0%,#D6EEE2_0%,rgba(245,248,246,0)_70%)] pb-3">
        <motion.header {...rise(0)} className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
          <LogoLockup height={36} />
          <Link to="/login/traveller" className="rounded-full border border-brand/25 bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-card">Log in</Link>
        </motion.header>

        <motion.div {...rise(0.08)} className="px-5 pt-4">
          <h1 className="font-display text-[28px] font-extrabold leading-[1.12] tracking-tight">No journey should wait for a <span className="text-brand">clean washroom.</span></h1>
          <p className="mt-2 font-display text-[15px] font-bold text-brand-700">Find. Reach. Travel Comfortably.</p>
        </motion.div>

        <motion.div {...rise(0.16)} className="mt-4"><Deck stops={stops.data ?? []} /></motion.div>
      </div>

      {/* the two choices stay within thumb reach */}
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
