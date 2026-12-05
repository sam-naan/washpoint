import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Accessibility, ArrowRight, BadgeCheck, Building2, ChevronDown, Droplets, MapPin, Navigation, Route as RouteIcon, ShieldCheck, Siren, Star } from 'lucide-react'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Footer } from '@/components/layout/Footer'
import { Button, Input } from '@/components/ui'
import { BackendNotice } from '@/components/common/BackendNotice'

function HeroVisual() {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-[#EAF1EC]" role="img" aria-label="Map preview of a highway route with washroom stops">
      <svg viewBox="0 0 640 480" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs><pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#D9E4DC" strokeWidth="1" /></pattern></defs>
        <rect width="640" height="480" fill="url(#g)" />
        <path d="M-10 380 C 120 330, 180 240, 300 250 S 480 140, 650 90" fill="none" stroke="#fff" strokeWidth="22" strokeLinecap="round" />
        <path d="M-10 380 C 120 330, 180 240, 300 250 S 480 140, 650 90" fill="none" stroke="#087F5B" strokeWidth="6" strokeLinecap="round" />
        <path d="M-10 130 C 140 160, 220 120, 330 200 S 520 330, 650 300" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
        {[[120, 336], [300, 250], [470, 168]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x - 14},${y - 34})`}><path d="M14 0C6 0 0 6 0 13.500 0 24 14 36 14 36s14-12 14-22.500C28 6 22 0 14 0Z" fill={['#087F5B', '#B4540A', '#2563A8'][i]} stroke="#fff" strokeWidth="2.500" /><circle cx="14" cy="13" r="4.500" fill="#fff" /></g>
        ))}
      </svg>
      <div className="absolute left-4 top-4 rounded-lg border border-line bg-white px-3 py-2 shadow-card">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Route</p>
        <p className="font-display text-sm font-semibold">Belagavi → Bengaluru</p>
      </div>
      <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-line bg-white p-3 shadow-pop sm:left-auto sm:w-72">
        <div className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-brand" aria-hidden /><p className="font-display text-sm font-semibold">Facility details at a glance</p></div>
        <p className="mt-1 text-xs text-muted">Cleanliness, water, accessibility, entry fee and opening hours for every stop — each labelled with its source.</p>
      </div>
    </div>
  )
}

const steps = [
  { icon: RouteIcon, t: 'Discover', d: 'Search nearby or enter your journey to see washrooms along the road.' },
  { icon: ShieldCheck, t: 'Verify', d: 'Check cleanliness ratings, facilities, entry rules and listing verification.' },
  { icon: Navigation, t: 'Navigate', d: 'Open turn-by-turn directions to your chosen stop in one tap.' },
]
const faqs = [
  ['Is WASHPOINT free for travellers?', 'Yes. Discovering nearby and route-based washrooms needs no account. You only sign in to save places, review or report.'],
  ['How do you know a washroom is clean?', 'We show community ratings calculated from approved reviews, separately from any administrator inspection score. Unrated places say so.'],
  ['What does “Verified listing” mean?', 'An administrator reviewed the listing. Business-reported availability and hours are still owner-declared and labelled as such.'],
  ['How can my business list its washroom?', 'Register a business account, add your washroom with photos and facilities, and an administrator reviews it before it goes public.'],
  ['What is DEMO DATA?', 'Sample records used to demonstrate the product. They are fictional and clearly labelled.'],
]
const quotes = [
  ['Plan before you drive', 'WASHPOINT is built around a simple question: where can I stop on this road? Plan the route first, then choose a stop that fits your needs.'],
  ['Honest about what we know', 'Facilities are Available, Unavailable or Not verified — never assumed. Source and last update are shown on every listing.'],
  ['Built with accessibility in mind', 'Filter for wheelchair access, baby changing and women-friendly facilities, and see which details are confirmed.'],
]

export default function Landing() {
  const nav = useNavigate()
  const [from, setFrom] = useState(''); const [to, setTo] = useState('')
  const [faq, setFaq] = useState<number | null>(0)
  const go = (e: React.FormEvent) => { e.preventDefault(); nav(`/route-planner?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`) }
  return (
    <div className="min-h-screen bg-canvas">
      <BackendNotice /><SiteHeader />
      <main>
        <section className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="eyebrow">Find. Reach. Travel Comfortably.</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.1] sm:text-5xl">Your Journey Deserves a Better Break.</h1>
            <p className="mt-4 max-w-lg text-lg text-muted">Discover clean, accessible and reliable washrooms wherever your journey takes you.</p>
            <form onSubmit={go} className="mt-8 rounded-xl border border-line bg-white p-3 shadow-card" aria-label="Route search">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <Input aria-label="Starting location" placeholder="Starting location" value={from} onChange={(e) => setFrom(e.target.value)} className="h-11" />
                <Input aria-label="Destination" placeholder="Destination" value={to} onChange={(e) => setTo(e.target.value)} className="h-11" />
                <Button type="submit" size="lg" className="h-11">Search</Button>
              </div>
            </form>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/discover">Find Washrooms</Link></Button>
              <Button asChild size="lg" variant="outline"><a href="#how">Explore How It Works</a></Button>
            </div>
          </div>
          <HeroVisual />
        </section>

        <section id="how" className="border-y border-line bg-white py-16">
          <div className="container-page">
            <p className="eyebrow">How WASHPOINT works</p>
            <h2 className="mt-2 max-w-xl text-3xl font-bold">Three steps from “I need a stop” to arriving.</h2>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {steps.map((s, i) => (
                <div key={s.t} className="border-t-2 border-brand pt-4">
                  <p className="font-display text-sm font-semibold text-muted">0{i + 1}</p>
                  <s.icon className="mt-3 h-6 w-6 text-brand" aria-hidden />
                  <h3 className="mt-2 text-lg font-semibold">{s.t}</h3><p className="mt-1 text-sm text-muted">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container-page grid gap-10 py-16 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Discover nearby washrooms</p>
            <h2 className="mt-2 text-3xl font-bold">A map-first view of what is around you.</h2>
            <p className="mt-3 text-muted">Filter by category, facilities, entry fee, cleanliness and whether it is open now. Tap a listing to see its marker, details and directions.</p>
            <Button asChild className="mt-6"><Link to="/discover">Open discovery map <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
          <div>
            <p className="eyebrow">Washrooms along your route</p>
            <h2 className="mt-2 text-3xl font-bold">Plan the journey. Find better stops.</h2>
            <p className="mt-3 text-muted">We calculate your route, then search the corridor around the actual road — not a straight line — and show how far each stop is from your path.</p>
            <Button asChild variant="outline" className="mt-6"><Link to="/route-planner">Plan a route <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </section>

        <section className="border-y border-line bg-white py-16">
          <div className="container-page grid gap-10 lg:grid-cols-3">
            <div className="lg:col-span-1"><p className="eyebrow">Cleanliness &amp; facilities</p><h2 className="mt-2 text-3xl font-bold">Know before you stop.</h2></div>
            <ul className="space-y-4 lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
              <li className="flex gap-3"><Star className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden /><div><h3 className="font-semibold">Community ratings</h3><p className="text-sm text-muted">Cleanliness, maintenance and water — averaged only from approved reviews.</p></div></li>
              <li className="flex gap-3"><ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden /><div><h3 className="font-semibold">Official inspection, kept separate</h3><p className="text-sm text-muted">Administrator inspection scores are shown apart from user ratings.</p></div></li>
              <li className="flex gap-3"><Droplets className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden /><div><h3 className="font-semibold">Available · Unavailable · Not verified</h3><p className="text-sm text-muted">We never assume a facility exists because it was not reported.</p></div></li>
              <li className="flex gap-3"><Siren className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden /><div><h3 className="font-semibold">Emergency finder</h3><p className="text-sm text-muted">One tap finds the nearest open washroom — no account needed.</p></div></li>
            </ul>
          </div>
        </section>

        <section className="container-page grid items-center gap-10 py-16 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Women &amp; accessibility</p>
            <h2 className="mt-2 text-3xl font-bold">Filters that respect who is travelling.</h2>
            <p className="mt-3 text-muted">Wheelchair access, baby-changing, separate washrooms, sanitary products and women-friendly facilities are first-class filters — each shown with its verification state.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['Wheelchair accessible', 'Women-friendly', 'Baby changing', 'Separate washrooms', 'Drinking water', 'Handwashing'].map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-sm"><Accessibility className="h-4 w-4 text-brand" aria-hidden />{t}</span>
            ))}
          </div>
        </section>

        <section className="bg-ink py-16 text-white">
          <div className="container-page grid items-center gap-8 lg:grid-cols-2">
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">Business partnerships</p>
              <h2 className="mt-2 text-3xl font-bold !text-white">Hotels, dhabas and petrol pumps: be found by travellers.</h2>
              <p className="mt-3 text-white/70">Register your washroom, add photos and facilities, manage availability, and respond to reviews. Listings go live after administrator review.</p>
              <Button asChild size="lg" className="mt-6"><Link to="/business/register"><Building2 className="h-4 w-4" />Register your business</Link></Button>
            </div>
            <ul className="space-y-3 text-sm text-white/80">
              {['Free listing for your washroom', 'Verified badge after review', 'Update availability in seconds', 'Reply publicly to reviews'].map((x) => <li key={x} className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-brand-500" aria-hidden />{x}</li>)}
            </ul>
          </div>
        </section>

        <section className="container-page py-16">
          <p className="eyebrow">Our principles</p><h2 className="mt-2 text-3xl font-bold">What you can expect.</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {quotes.map(([t, d]) => <figure key={t} className="border-l-2 border-brand pl-4"><figcaption className="font-display font-semibold">{t}</figcaption><p className="mt-1 text-sm text-muted">{d}</p></figure>)}
          </div>
          <p className="mt-6 text-xs text-muted">Real traveller testimonials will appear here once the community grows — we do not publish invented ones.</p>
        </section>

        <section className="border-t border-line bg-white py-16">
          <div className="container-page max-w-3xl">
            <p className="eyebrow">FAQ</p><h2 className="mt-2 text-3xl font-bold">Frequently asked questions</h2>
            <div className="mt-6 divide-y divide-line border-y border-line">
              {faqs.map(([q, a], i) => (
                <div key={q}>
                  <button className="flex w-full items-center justify-between gap-4 py-4 text-left font-display font-semibold" aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>
                    {q}<ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${faq === i ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                  {faq === i && <p className="pb-4 text-sm text-muted">{a}</p>}
                </div>
              ))}
            </div>
            <div className="mt-8 flex items-center gap-3 rounded-xl bg-brand-50 p-4 text-sm"><MapPin className="h-5 w-5 text-brand" aria-hidden />Need a washroom right now? <Link to="/emergency" className="font-semibold text-brand">Use the emergency finder</Link></div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
