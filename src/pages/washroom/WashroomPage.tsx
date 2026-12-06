import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Footer } from '@/components/layout/Footer'
import MapView from '@/components/maps/MapView'
import { DetailBody } from '@/components/washrooms/DetailBody'
import { ErrorState, Skeleton } from '@/components/ui'
import { getWashroom } from '@/services/washrooms'

export default function WashroomPage() {
  const { id } = useParams()
  const q = useQuery({ queryKey: ['washroom', id], queryFn: () => getWashroom(id!), enabled: !!id })
  return (
    <div className="min-h-full bg-canvas"><SiteHeader />
      <main className="container-page py-6">
        <Link to="/discover" className="mb-2 inline-flex items-center gap-1 py-2 text-sm font-semibold text-brand"><ArrowLeft className="h-4 w-4" />Back to discovery</Link>
        {q.isLoading ? <div className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-64" /></div>
          : q.isError ? <ErrorState message="This listing could not be found or is not public yet." onRetry={() => q.refetch()} />
          : (
            <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
              <DetailBody w={q.data!} />
              <aside className="lg:sticky lg:top-24 lg:self-start"><MapView className="h-72 overflow-hidden rounded-xl border border-line lg:h-96" washrooms={[q.data!]} selectedId={q.data!.id} center={{ lat: q.data!.latitude, lng: q.data!.longitude }} /></aside>
            </div>
          )}
      </main><Footer />
    </div>
  )
}
