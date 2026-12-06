import { Link } from 'react-router-dom'
import { Logo } from '@/components/Logo'
const col = (title: string, items: [string, string][]) => (
  <div>
    <h4 className="font-display text-sm font-semibold">{title}</h4>
    <ul className="mt-3 space-y-2 text-sm text-muted">{items.map(([l, t]) => <li key={l}><Link to={t} className="hover:text-brand">{l}</Link></li>)}</ul>
  </div>
)
export function Footer() {
  return (
    <>
    <nav aria-label="Legal" className="flex flex-wrap justify-center gap-x-5 gap-y-1 px-4 py-6 text-xs text-muted lg:hidden">
      {[['About', '/about'], ['Contact', '/contact'], ['Privacy', '/privacy'], ['Terms', '/terms']].map(([l, t]) => <Link key={t} to={t} className="px-2 py-3">{l}</Link>)}
    </nav>
    <footer className="hidden border-t border-line bg-white lg:block">
      <div className="container-page grid gap-10 py-12 md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Find. Reach. Travel Comfortably. A travel-focused washroom discovery and quality information platform.</p>
        </div>
        {col('Discover', [['Nearby washrooms', '/discover'], ['Route planner', '/route-planner'], ['Emergency finder', '/emergency']])}
        {col('Business', [['Business registration', '/business/register'], ['Business portal', '/business']])}
        {col('Company', [['About WASHPOINT', '/about'], ['Contact', '/contact'], ['Privacy Policy', '/privacy'], ['Terms and Conditions', '/terms']])}
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-muted">© {new Date().getFullYear()} WASHPOINT. Sample listings are labelled DEMO DATA.</div>
    </footer>
    </>
  )
}
