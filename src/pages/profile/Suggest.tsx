import { useNavigate } from 'react-router-dom'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { WashroomForm } from '@/components/washrooms/WashroomForm'

export default function Suggest() {
  const nav = useNavigate()
  return (
    <div className="min-h-screen bg-canvas"><SiteHeader />
      <main className="container-page max-w-3xl py-10">
        <h1 className="text-2xl font-bold">Suggest a washroom</h1>
        <p className="mt-1 text-sm text-muted">Community suggestions are marked as community-contributed and appear publicly only after an administrator approves them.</p>
        <div className="mt-6 rounded-xl border border-line bg-white p-6"><WashroomForm submitLabel="Submit suggestion" onSaved={() => nav('/profile')} /></div>
      </main>
    </div>
  )
}
