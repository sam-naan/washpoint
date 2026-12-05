import { SiteHeader } from '@/components/layout/SiteHeader'
import { Footer } from '@/components/layout/Footer'

function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas"><SiteHeader />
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
  return <Page title="Page not found"><p>The page you are looking for does not exist.</p></Page>
}
