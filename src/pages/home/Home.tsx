import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, ArrowUpRight, MapPin, PlusCircle, User } from 'lucide-react'
import { LogoMark } from '@/components/Logo'
import { BackendNotice } from '@/components/common/BackendNotice'
import { useAuth } from '@/hooks/useAuth'

const EASE = [0.16, 1, 0.3, 1] as const

function Rings({ tone }: { tone: 'light' | 'dark' }) {
  const c = tone === 'light' ? 'border-white/15' : 'border-white/[0.07]'
  return (
    <div aria-hidden className="pointer-events-none absolute -right-14 -top-14">
      {[300, 220, 140].map((s) => (
        <span key={s} className={`absolute rounded-full border ${c}`} style={{ width: s, height: s, right: -s / 2 + 70, top: -s / 2 + 70 }} />
      ))}
    </div>
  )
}

function Tile({ to, title, hint, icon, tone, delay }: { to: string; title: string; hint: string; icon: React.ReactNode; tone: 'brand' | 'ink'; delay: number }) {
  const brand = tone === 'brand'
  return (
    <motion.div
      className="flex min-h-[196px] flex-1"
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24, delay }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.97, transition: { duration: 0.14, ease: EASE } }}
    >
      <Link
        to={to}
        className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-[28px] p-6 text-white shadow-[0_14px_30px_-12px_rgba(8,127,91,0.55)] ${
          brand ? 'bg-brand-600 bg-[linear-gradient(145deg,#16A36A_0%,#087F5B_48%,#066847_100%)]' : 'bg-ink shadow-[0_14px_30px_-12px_rgba(24,34,29,0.5)]'
        }`}
      >
        <Rings tone={brand ? 'light' : 'dark'} />
        <span className="relative flex items-start justify-between">
          <span className={`grid h-14 w-14 place-items-center rounded-2xl ${brand ? 'bg-white/20' : 'bg-brand-500'}`}>{icon}</span>
          <span className={`grid h-12 w-12 place-items-center rounded-full bg-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${brand ? 'text-brand-700' : 'text-ink'}`}>
            <ArrowUpRight className="h-5 w-5" strokeWidth={2.4} aria-hidden />
          </span>
        </span>
        <span className="relative block">
          <span className="block font-display text-[28px] font-extrabold leading-tight tracking-tight">{title}</span>
          <span className="mt-1 block text-[15px] text-white/90">{hint}</span>
        </span>
      </Link>
    </motion.div>
  )
}

export default function Home() {
  const { session, role } = useAuth()
  const portal = role === 'ADMIN' ? '/admin/dashboard' : role === 'BUSINESS_OWNER' ? '/business/dashboard' : '/profile'
  return (
    <div className="min-h-dvh bg-[#E6ECE8] lg:py-6">
      <main className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-canvas lg:min-h-[calc(100dvh-3rem)] lg:rounded-[36px] lg:shadow-pop lg:ring-1 lg:ring-line">
        <BackendNotice />
        <div className="flex flex-1 flex-col px-5 pb-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
          <motion.header
            className="flex items-center justify-between"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <span className="inline-flex items-center gap-2.5">
              <LogoMark size={36} />
              <span className="font-display text-[17px] font-extrabold tracking-[0.06em] text-ink">WASHPOINT</span>
            </span>
            <Link
              to={session ? portal : '/login'}
              aria-label={session ? 'My account' : 'Log in'}
              className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink transition-transform duration-150 active:scale-95"
            >
              <User className="h-5 w-5" aria-hidden />
            </Link>
          </motion.header>

          <motion.div
            className="mt-8"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE, delay: 0.05 }}
          >
            <h1 className="font-display text-[36px] font-extrabold leading-[1.05] tracking-tight text-ink">
              Clean washrooms,<br />right when you need one.
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">Find one nearby, or open yours to travellers.</p>
          </motion.div>

          <div className="mt-7 flex flex-1 flex-col gap-4">
            <Tile to="/discover" title="Find Washroom" hint="Nearby, or along your route" tone="brand" delay={0.15}
              icon={<MapPin className="h-7 w-7" strokeWidth={2.2} aria-hidden />} />
            <Tile to="/business" title="Provide Washroom" hint="List yours and welcome travellers" tone="ink" delay={0.24}
              icon={<PlusCircle className="h-7 w-7" strokeWidth={2.2} aria-hidden />} />
          </div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.5 }}>
            <Link
              to="/emergency"
              className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-semibold text-ink transition-transform duration-150 active:scale-[0.98]"
            >
              <AlertTriangle className="h-4 w-4 text-danger" aria-hidden />
              Urgent? Find an open washroom now
            </Link>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
