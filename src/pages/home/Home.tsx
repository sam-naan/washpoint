import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, ArrowRight, Download, MapPin, PlusCircle, User } from 'lucide-react'
import { LogoLockup, LogoMark } from '@/components/Logo'
import { BackendNotice } from '@/components/common/BackendNotice'
import { Skeleton } from '@/components/ui'
import { OpenBadge } from '@/components/washrooms/parts'
import { Stars } from '@/components/ui'
import { effectiveCleanliness } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { useInstall } from '@/lib/pwa'
import { listWashrooms } from '@/services/washrooms'
import { backendConfigured } from '@/lib/env'
import { CATEGORY_LABEL, type Washroom } from '@/types'

const EASE = [0.16, 1, 0.3, 1] as const
const rise = (delay: number) => ({ initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { type: 'spring' as const, stiffness: 240, damping: 26, delay } })

function Action({ to, title, hint, primary, icon, delay }: { to: string; title: string; hint: string; primary?: boolean; icon: React.ReactNode; delay: number }) {
  return (
    <motion.div {...rise(delay)} whileTap={{ scale: 0.975, transition: { duration: 0.14, ease: EASE } }}>
      <Link
        to={to}
        className={`group relative flex h-[112px] items-center gap-3.5 overflow-hidden rounded-[26px] px-5 ${
          primary
            ? 'bg-[linear-gradient(135deg,#14A06F_0%,#087F5B_55%,#066847_100%)] text-white shadow-[0_18px_30px_-14px_rgba(8,127,91,0.7)]'
            : 'border border-brand/25 bg-white text-ink shadow-[0_12px_26px_-16px_rgba(8,127,91,0.45)]'
        }`}
      >
        <span aria-hidden className={`pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full ${primary ? 'bg-white/[0.09]' : 'bg-brand/[0.06]'}`} />
        <span aria-hidden className={`pointer-events-none absolute -right-2 -top-16 h-32 w-32 rounded-full ${primary ? 'bg-white/[0.07]' : 'bg-brand/[0.05]'}`} />
        <span className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${primary ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-700'}`}>{icon}</span>
        <span className="relative min-w-0 flex-1">
          <span className="block font-display text-[20px] font-extrabold leading-tight tracking-tight">{title}</span>
          <span className={`mt-0.5 block text-[13.5px] ${primary ? 'text-white/90' : 'text-muted'}`}>{hint}</span>
        </span>
        <ArrowRight className={`relative h-6 w-6 shrink-0 transition-transform duration-200 group-hover:translate-x-1 ${primary ? 'text-white' : 'text-brand'}`} strokeWidth={2.4} aria-hidden />
      </Link>
    </motion.div>
  )
}

function StopCard({ w }: { w: Washroom }) {
  const img = w.washroom_images?.[0]?.image_url
  return (
    <Link to={`/washroom/${w.id}`} className="block w-[236px] shrink-0 snap-start overflow-hidden rounded-[22px] border border-line bg-white shadow-card transition-transform duration-150 active:scale-[0.98]">
      <div className="relative h-[104px] bg-brand-50">
        {img ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center bg-[radial-gradient(circle_at_30%_20%,#F2FBF6,#DDF1E7)]"><LogoMark size={44} className="opacity-90" /></div>}
      </div>
      <div className="space-y-1.5 p-3.5">
        <h3 className="truncate font-display text-[15px] font-bold leading-tight">{w.name}</h3>
        <p className="text-xs text-muted">{CATEGORY_LABEL[w.category]}</p>
        <div className="flex items-center justify-between gap-2"><span className="inline-flex items-center gap-1.5 text-xs"><Stars value={effectiveCleanliness(w)} /><b>{Number(effectiveCleanliness(w)).toFixed(1)}</b></span><OpenBadge w={w} /></div>
      </div>
    </Link>
  )
}

function TopStops() {
  const q = useQuery({
    queryKey: ['home-top-stops'],
    enabled: backendConfigured,
    queryFn: async () => (await listWashrooms()).filter((w) => effectiveCleanliness(w) != null).sort((a, b) => (effectiveCleanliness(b) ?? 0) - (effectiveCleanliness(a) ?? 0)).slice(0, 6),
  })
  if (!backendConfigured || q.isError || (q.isSuccess && q.data.length === 0)) return null
  return (
    <motion.section {...rise(0.38)} className="mt-8" aria-labelledby="top-stops">
      <div className="flex items-end justify-between px-5">
        <h2 id="top-stops" className="font-display text-lg font-extrabold tracking-tight">Top rated stops</h2>
        <Link to="/discover" className="text-sm font-semibold text-brand-700">See all</Link>
      </div>
      <div className="no-scrollbar -mb-2 mt-3 flex scroll-px-5 snap-x gap-3 overflow-x-auto px-5 pb-4">
        {q.isLoading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[196px] w-[236px] shrink-0 rounded-[22px]" />) : q.data?.map((w) => <StopCard key={w.id} w={w} />)}
      </div>
    </motion.section>
  )
}

export default function Home() {
  const { session, role } = useAuth()
  const install = useInstall()
  const portal = role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/profile'
  return (
    <div className="min-h-dvh bg-[#E4ECE8] lg:py-6">
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-canvas lg:min-h-[calc(100dvh-3rem)] lg:rounded-[36px] lg:shadow-pop lg:ring-1 lg:ring-line">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[radial-gradient(80%_100%_at_85%_0%,#D6EEE2_0%,rgba(245,248,246,0)_70%)]" />
        <BackendNotice />
        <div className="relative flex flex-1 flex-col pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
          <motion.header className="flex items-center justify-between px-5" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <LogoLockup height={38} />
            <Link to={session ? portal : '/login'} aria-label={session ? 'My account' : 'Log in'}
              className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink shadow-card transition-transform duration-150 active:scale-95">
              <User className="h-5 w-5" aria-hidden />
            </Link>
          </motion.header>

          <motion.div className="px-5 pt-7" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: EASE, delay: 0.05 }}>
            <h1 className="font-display text-[34px] font-extrabold leading-[1.08] tracking-tight text-ink">
              Clean stops,<br /><span className="text-brand">wherever you travel.</span>
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">Find a washroom nearby or along your route.</p>
          </motion.div>

          <div className="mt-6 space-y-3.5 px-5">
            <Action primary to="/discover" title="Find Washroom" hint="Nearby or along your route" delay={0.14}
              icon={<MapPin className="h-7 w-7" strokeWidth={2.2} aria-hidden />} />
            <Action to="/business" title="Provide Washroom" hint="List yours for travellers" delay={0.22}
              icon={<PlusCircle className="h-7 w-7" strokeWidth={2.2} aria-hidden />} />
            <motion.div {...rise(0.3)}>
              <Link to="/emergency" className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-danger/[0.08] text-sm font-semibold text-[#B03A36] transition-transform duration-150 active:scale-[0.98]">
                <AlertTriangle className="h-4 w-4" aria-hidden />Urgent? Find an open washroom now
              </Link>
            </motion.div>
          </div>

          {install && (
            <div className="mt-3 px-5">
              <button type="button" onClick={install} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-white text-sm font-semibold text-brand-700 shadow-card transition-transform duration-150 active:scale-[0.98]">
                <Download className="h-4 w-4" aria-hidden />Install WASHPOINT app
              </button>
            </div>
          )}

          <TopStops />
        </div>
      </main>
    </div>
  )
}
