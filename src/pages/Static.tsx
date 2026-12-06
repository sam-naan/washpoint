import { Link } from 'react-router-dom'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Footer } from '@/components/layout/Footer'
import { PHOTO_CREDITS } from '@/lib/photoCredits'

function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-canvas"><SiteHeader />
      <main className="container-page max-w-3xl py-14"><h1 className="text-3xl font-bold">{title}</h1><div className="mt-6 space-y-4 leading-relaxed text-ink/90">{children}</div></main>
      <Footer />
    </div>
  )
}
export const About = () => (
  <Page title="About WASHPOINT">
    <p>WASHPOINT helps travellers discover clean, accessible washrooms nearby and along their route, check what each facility offers, and navigate there with confidence.</p>
    <p>Listings come from three sources: public geographic data, businesses that register their own facilities, and community contributions. Every listing shows its source, last update and verification status. Owner-submitted availability is never presented as independently verified.</p>
    <p>Our first demonstration corridor is Belagavi–Bengaluru, Karnataka. Records marked <strong>DEMO DATA</strong> are fictional samples.</p>
    <h2 className="pt-4 text-xl font-bold">Photo credits</h2>
    <p>Demo listings use representative photos from Wikimedia Commons, shown at reduced size. They are not pictures of the listed places.</p>
    <ul className="space-y-1 text-sm">
      {PHOTO_CREDITS.map((c) => <li key={c.url}><a className="inline-block py-2 text-brand underline" href={c.url} target="_blank" rel="noreferrer">{c.title}</a> by {c.author}, {c.license}</li>)}
    </ul>
  </Page>
)
export const Contact = () => <Page title="Contact"><p>For partnerships, listing corrections or support, write to the WASHPOINT team at the contact address configured for your deployment (set in README &gt; Configuration).</p></Page>
export const Privacy = () => (
  <Page title="Privacy Policy">
    <p>We store your account details (name, email, optional phone), your saved washrooms, reviews and reports. Your location is used in your browser to find nearby washrooms and is not stored unless you submit it as part of a listing.</p>
    <p>Reviews show your display name. You can delete your reviews and account data by contacting us. This is a template policy; have it reviewed before commercial launch.</p>
  </Page>
)
export const Terms = () => (
  <Page title="Terms and Conditions">
    <p>WASHPOINT provides information supplied by businesses, the community and public data. We do not guarantee accuracy or availability. Do not submit false, abusive or unlawful content. Accounts that do may be suspended.</p>
    <p>This is a template; have it reviewed before commercial launch.</p>
  </Page>
)
export function NotFound() {
  return (
    <div className="min-h-full bg-canvas"><SiteHeader />
      <main className="px-6 py-16 text-center">
        <p className="font-display text-6xl font-extrabold text-brand">404</p>
        <h1 className="mt-3 font-display text-2xl font-extrabold">Page not found</h1>
        <p className="mx-auto mt-2 max-w-xs text-sm text-muted">The page you are looking for does not exist or has moved.</p>
        <Link to="/home" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-6 font-display font-semibold text-white">Go to home</Link>
      </main>
      <Footer />
    </div>
  )
}
