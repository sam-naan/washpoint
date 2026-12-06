import { isRepresentative } from '@/lib/photoCredits'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bookmark, BookmarkCheck, Flag, MapPin, Navigation, Phone, Share2, Star as StarIcon, MessageSquare, Info } from 'lucide-react'
import { toast } from 'sonner'
import { Badge, Button, Card, ErrorState, Skeleton, Stars } from '@/components/ui'
import { listReviews } from '@/services/community'
import { CATEGORY_LABEL, ENTRY_LABEL, FACILITY_LABEL, FACILITY_TYPES, type Washroom, type Facility } from '@/types'
import { cleanlinessBand, fmtDistance, hoursLabel, navUrl, timeAgo, initials } from '@/lib/utils'
import { CleanlinessInline, FacilityRow, OpenBadge, VerificationBadge } from './parts'
import { useAuth } from '@/hooks/useAuth'
import { useSaved } from '@/hooks/useSaved'
import { ReviewDialog } from '@/components/reviews/ReviewDialog'
import { ReportDialog } from '@/components/reviews/ReportDialog'
import { useNavigate } from 'react-router-dom'

const SOURCE: Record<string, string> = { OSM: 'OpenStreetMap data', BUSINESS: 'Business owner', COMMUNITY: 'Community contribution', ADMIN: 'WASHPOINT admin', DEMO: 'Sample data (fictional)' }

function RatingBar({ label, v }: { label: string; v: number | null }) {
  return (
    <div>
      <div className="flex justify-between text-xs"><span>{label}</span><span className="font-semibold">{v == null ? '—' : Number(v).toFixed(1)}</span></div>
      <div className="mt-1 h-1.5 rounded-full bg-black/10"><div className="h-full rounded-full bg-brand" style={{ width: `${((v ?? 0) / 5) * 100}%` }} /></div>
    </div>
  )
}

export function DetailBody({ w, compact = false }: { w: Washroom; compact?: boolean }) {
  const { session } = useAuth(); const nav = useNavigate()
  const saved = useSaved()
  const [rev, setRev] = useState(false); const [rep, setRep] = useState(false)
  const reviews = useQuery({ queryKey: ['reviews', w.id], queryFn: () => listReviews(w.id) })
  const need = (fn: () => void) => () => { if (!session) { toast('Log in to continue'); nav('/login'); return } fn() }
  const facilities: Facility[] = FACILITY_TYPES.map((t) => w.washroom_facilities?.find((f) => f.facility_type === t) ?? { facility_type: t, availability_status: 'NOT_VERIFIED' as const })
  const imgs = w.washroom_images ?? []
  const representative = imgs.some((i) => isRepresentative(i.image_url))
  const share = async () => {
    const url = `${window.location.origin}/washroom/${w.id}`
    try { if (navigator.share) await navigator.share({ title: w.name, url }); else { await navigator.clipboard.writeText(url); toast.success('Link copied') } } catch { /* cancelled */ }
  }
  const isSaved = saved.isSaved(w.id)
  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-1.5"><Badge tone="outline">{CATEGORY_LABEL[w.category]}</Badge><OpenBadge w={w} /></div>
        {!compact && <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{w.name}</h1>}
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{w.address}{w.distance_m != null && <> · {fmtDistance(w.distance_m)} away</>}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3"><CleanlinessInline w={w} /><VerificationBadge w={w} /></div>
      </div>

      {imgs.length > 0 ? (
        <div className={`grid gap-2 ${imgs.length > 1 ? 'grid-cols-3' : ''}`}>
          {imgs.slice(0, 5).map((i, k) => <img key={i.id} src={i.image_url} alt={`${w.name} photo ${k + 1}`} loading="lazy" className={`w-full rounded-lg object-cover ${k === 0 && imgs.length > 1 ? 'col-span-2 row-span-2 h-full' : 'h-28'}`} />)}
        </div>
      ) : <div className="rounded-lg border border-dashed border-line bg-canvas p-4 text-center text-xs text-muted">No photos uploaded yet.</div>}
      {representative && <p className="text-xs text-muted">Representative photos, not of this exact place.</p>}

      <div className="flex flex-wrap gap-2">
        <Button asChild><a href={navUrl(w)} target="_blank" rel="noreferrer"><Navigation className="h-4 w-4" />Get Directions</a></Button>
        <Button variant="outline" onClick={() => saved.toggle(w.id)}>{isSaved ? <BookmarkCheck className="h-4 w-4 text-brand" /> : <Bookmark className="h-4 w-4" />}{isSaved ? 'Saved' : 'Save'}</Button>
        {w.phone && <Button asChild variant="outline"><a href={`tel:${w.phone}`}><Phone className="h-4 w-4" />Call</a></Button>}
        <Button variant="outline" onClick={share}><Share2 className="h-4 w-4" />Share</Button>
      </div>
      {compact && <Button asChild variant="soft" className="w-full"><Link to={`/washroom/${w.id}`}>Open full details</Link></Button>}

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Entry &amp; hours</h2>
        <dl className="mt-2 grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-muted">Entry</dt><dd>{w.entry_type === 'PAID' ? `Paid · ₹${Number(w.entry_fee)}` : ENTRY_LABEL[w.entry_type]}</dd>
          <dt className="text-muted">Hours</dt><dd>{hoursLabel(w.opening_hours)}</dd>
          <dt className="text-muted">Status</dt><dd>{w.availability_status === 'AVAILABLE' ? 'Available' : w.availability_status.replace('_', ' ').toLowerCase()} <span className="text-xs text-muted">(owner-reported, {timeAgo(w.availability_updated_at)})</span></dd>
          {w.access_notes && <><dt className="text-muted">Restrictions</dt><dd>{w.access_notes}</dd></>}
        </dl>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Facilities</h2>
        <ul className="divide-y divide-line">{facilities.map((f) => <FacilityRow key={f.facility_type} f={f} />)}</ul>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />“Not verified” means nobody has confirmed it — it does not mean unavailable.</p>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Cleanliness</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-muted">Community average · {w.review_count} approved review{w.review_count === 1 ? '' : 's'}</p>
            <div className="mt-2 space-y-2.5"><RatingBar label="Overall cleanliness" v={w.cleanliness_rating} /><RatingBar label="Maintenance" v={w.maintenance_rating} /><RatingBar label="Water availability" v={w.water_rating} /></div>
            {w.cleanliness_rating == null && <p className="mt-2 text-xs text-muted">No reviews yet.</p>}
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Official inspection</p>
            {w.official_cleanliness ? <p className="mt-2 flex items-center gap-2 text-sm"><Stars value={w.official_cleanliness} /> <span className="font-semibold">{w.official_cleanliness}/5 · {cleanlinessBand(w.official_cleanliness)}</span></p> : <p className="mt-2 text-sm text-muted">Not yet inspected.</p>}
            <p className="mt-1 text-xs text-muted">Last verified: {w.last_verified_at ? timeAgo(w.last_verified_at) : 'never'}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">Source: {SOURCE[w.source]} · Listing updated {timeAgo(w.last_updated_at)}</p>
      </Card>

      <section aria-labelledby="rev-h">
        <div className="flex items-center justify-between"><h2 id="rev-h" className="text-sm font-semibold">Reviews</h2>
          <div className="flex gap-2"><Button size="sm" variant="outline" onClick={need(() => setRep(true))}><Flag className="h-3.5 w-3.5" />Report issue</Button><Button size="sm" onClick={need(() => setRev(true))}><StarIcon className="h-3.5 w-3.5" />Write a review</Button></div></div>
        <div className="mt-3 space-y-3">
          {reviews.isLoading ? <Skeleton className="h-20" /> : reviews.isError ? <ErrorState message={(reviews.error as Error).message} onRetry={() => reviews.refetch()} />
            : reviews.data!.length === 0 ? <p className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">No reviews yet. Visited? Be the first to share.</p>
            : reviews.data!.map((r) => (
              <Card key={r.id} className="p-3">
                <div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">{initials(r.author?.full_name)}</span>
                  <div><p className="text-sm font-medium">{r.author?.full_name ?? 'Traveller'}</p><p className="text-xs text-muted">{new Date(r.created_at).toLocaleDateString()}</p></div><span className="ml-auto"><Stars value={r.cleanliness_rating} /></span></div>
                {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                {r.review_images && r.review_images.length > 0 && <div className="mt-2 flex gap-2">{r.review_images.map((i) => <img key={i.id} src={i.image_url} alt="Review photo" className="h-16 w-16 rounded-md object-cover" loading="lazy" />)}</div>}
                {r.business_responses?.[0] && <div className="mt-2 rounded-md bg-canvas p-2 text-sm"><p className="flex items-center gap-1 text-xs font-semibold text-brand-700"><MessageSquare className="h-3 w-3" />Response from the business</p>{r.business_responses[0].response}</div>}
              </Card>
            ))}
        </div>
      </section>
      <ReviewDialog washroomId={w.id} open={rev} onOpenChange={setRev} />
      <ReportDialog washroomId={w.id} open={rep} onOpenChange={setRep} />
    </div>
  )
}
export { FACILITY_LABEL }
