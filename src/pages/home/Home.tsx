import { Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, ArrowRight, Download, MapPin, Route as RouteIcon, Search } from 'lucide-react'
import { BackendNotice } from '@/components/common/BackendNotice'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Skeleton, Stars } from '@/components/ui'
import { EntryBadge, OpenBadge } from '@/components/washrooms/parts'
import { useAuth } from '@/hooks/useAuth'
import { useInstall } from '@/lib/pwa'
import { listWashrooms } from '@/services/washrooms'
import { backendConfigured } from '@/lib/env'
import { effectiveCleanliness } from '@/lib/utils'
import { isRepresentative } from '@/lib/photoCredits'
import { CATEGORY_LABEL, FACILITY_LABEL, type FacilityType, type Washroom } from '@/types'

const EASE = [0.16, 1, 0.3, 1] as const
const rise = (delay: number) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: EASE, delay } })

function PlaceCard({ w }: { w: Washroom }) {
  const rating = effectiveCleanliness(w)
  const photos = w.washroom_images ?? []
  const facilities = (w.washroom_facilities ?? []).filter((f) => f.availability_status === 'AVAILABLE').slice(0, 3)
  return (
    <Link to={`/washroom/${w.id}`} className="block overflow-hidden rounded-[24px] border border-line bg-white shadow-card transition-transform duration-150 active:scale-[0.99]">
      <div className="relative h-[168px] bg-brand-50">
        {photos[0] && <img src={photos[0].image_url} alt={`Photo of ${w.name}`} loading="lazy" className="h-full w-full object-cover" />}
        <span className="absolute left-3 top-3"><OpenBadge w={w} /></span>
        {isRepresentative(photos[0]?.image_url) && <span className="absolute bottom-3 left-3 rounded-full bg-ink/65 px-2.5 py-1 text-[11px] font-semibold text-white">Representative photo</span>}
        {photos.length > 1 && <span className="absolute bottom-3 right-3 rounded-full bg-ink/60 px-2.5 py-1 text-[11px] font-semibold text-white">{photos.length} photos</span>}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 truncate font-display text-base font-bold">{w.name}</h3>
          {rating != null && <span className="flex shrink-0 items-center gap-1 text-sm font-bold"><Stars value={rating} size={12} />{Number(rating).toFixed(1)}</span>}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted">{CATEGORY_LABEL[w.category]} · {w.address}</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <EntryBadge w={w} />
          {facilities.map((f) => <span key={f.facility_type} className="rounded-full bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink/80">{FACILITY_LABEL[f.facility_type as FacilityType]}</span>)}
        </div>
      </div>
    </Link>
  )
}

/** The traveller's home. Providers and admins have their own dashboards. */
export default function Home() {
  const { role, profile } = useAuth()
  const install = useInstall()
  const q = useQuery({
    queryKey: ['home-stops'],
    enabled: backendConfigured,
    queryFn: async () => (await listWashrooms()).sort((a, b) => (effectiveCleanliness(b) ?? 0) - (effectiveCleanliness(a) ?? 0)).slice(0, 6),
  })
  if (role === 'BUSINESS_OWNER') return <Navigate to="/business/dashboard" replace />
  if (role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />
  const name = profile?.full_name?.split(' ')[0]

  return (
    <div className="min-h-full bg-canvas">
      <BackendNotice /><SiteHeader />
      <main className="px-5 pb-6">
        <motion.div {...rise(0)} className="pt-5">
          <p className="text-sm font-semibold text-brand-700">{name ? `Hi ${name}` : 'Hello traveller'}</p>
          <h1 className="font-display text-[26px] font-extrabold leading-tight">Where do you need a stop?</h1>
          <Link to="/discover" className="mt-4 flex h-12 items-center gap-2.5 rounded-full border border-line bg-white px-4 text-sm text-muted shadow-card">
            <Search className="h-[18px] w-[18px] text-brand" aria-hidden />Search a city, landmark or dhaba
          </Link>
        </motion.div>

        <motion.div {...rise(0.08)} className="mt-4 space-y-3">
          <Link to="/discover" className="relative flex h-[104px] items-center gap-4 overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,#14A06F_0%,#087F5B_55%,#066847_100%)] px-5 text-white shadow-[0_18px_30px_-14px_rgba(8,127,91,0.7)] transition-transform active:scale-[0.98]">
            <span aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/20"><MapPin className="h-7 w-7" aria-hidden /></span>
            <span className="flex-1"><span className="block font-display text-[21px] font-extrabold">Find Washroom</span><span className="block text-[13.5px] text-white/90">Nearby, with photos and ratings</span></span>
            <ArrowRight className="h-6 w-6 shrink-0" aria-hidden />
          </Link>
          <Link to="/emergency" className="flex h-[68px] items-center gap-4 rounded-[22px] border border-danger/25 bg-danger/[0.07] px-5 transition-transform active:scale-[0.98]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-danger text-white"><AlertTriangle className="h-5 w-5" aria-hidden /></span>
            <span className="flex-1"><span className="block font-display font-extrabold text-[#9C302C]">Emergency</span><span className="block text-[13px] text-[#9C302C]/80">Nearest open washroom now</span></span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#9C302C]" aria-hidden />
          </Link>
        </motion.div>

        <motion.div {...rise(0.14)}>
          <Link to="/route-planner" className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-card">
            <RouteIcon className="h-5 w-5 text-brand" aria-hidden />
            <span className="flex-1 text-sm font-semibold">Going on a trip? Plan stops along your route</span>
            <ArrowRight className="h-4 w-4 text-muted" aria-hidden />
          </Link>
          {install && (
            <button type="button" onClick={install} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-brand/30 bg-white text-sm font-semibold text-brand-700 shadow-card">
              <Download className="h-4 w-4" aria-hidden />Install WASHPOINT app
            </button>
          )}
        </motion.div>

        <motion.section {...rise(0.2)} className="mt-7" aria-labelledby="top-stops">
          <div className="flex items-end justify-between">
            <h2 id="top-stops" className="font-display text-lg font-extrabold">Top rated stops</h2>
            <Link to="/discover" className="text-sm font-semibold text-brand-700">See all</Link>
          </div>
          <div className="mt-3 space-y-4">
            {q.isLoading && Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-[270px] w-full rounded-[24px]" />)}
            {q.isError && <p className="rounded-2xl border border-line bg-white p-4 text-sm text-muted">Could not load washrooms. Check your connection and reopen the app.</p>}
            {q.data?.map((w) => <PlaceCard key={w.id} w={w} />)}
          </div>
        </motion.section>
      </main>
    </div>
  )
}
