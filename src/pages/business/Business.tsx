import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Building2, LayoutDashboard, MessageSquare, PlusCircle, Settings, Timer, UserCog, BadgeCheck, Droplets, Camera, CheckCircle2, Circle } from 'lucide-react'
import { PortalShell } from '@/components/layout/PortalShell'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Footer } from '@/components/layout/Footer'
import { WashroomForm } from '@/components/washrooms/WashroomForm'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, Select, Skeleton, Stars, Stat, Textarea } from '@/components/ui'
import { VerificationBadge } from '@/components/washrooms/parts'
import { useAuth } from '@/hooks/useAuth'
import { businessReports, businessReviews, businessWashrooms, myBusinesses, respondToReview, updateBusiness } from '@/services/business'
import { setAvailability } from '@/services/washrooms'
import { supabase } from '@/integrations/supabase/client'
import { AVAILABILITY_LABEL, CATEGORY_LABEL, type Availability, type Washroom } from '@/types'
import { hoursLabel, timeAgo } from '@/lib/utils'

export const BusinessShell = () => (
  <PortalShell title="Provider" tabs={false} items={[
    { to: '/business/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/business/washrooms', label: 'Washrooms', icon: <Droplets className="h-4 w-4" /> },
    { to: '/business/add-washroom', label: 'Add washroom', icon: <PlusCircle className="h-4 w-4" /> },
    { to: '/business/availability', label: 'Availability', icon: <Timer className="h-4 w-4" /> },
    { to: '/business/reviews', label: 'Reviews', icon: <MessageSquare className="h-4 w-4" /> },
    { to: '/business/profile', label: 'Business profile', icon: <Building2 className="h-4 w-4" /> },
    { to: '/business/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ]} />
)

/** Loads the signed-in owner's businesses and washrooms. */
function useBiz() {
  const { session } = useAuth(); const uid = session!.user.id
  const biz = useQuery({ queryKey: ['myBiz', uid], queryFn: () => myBusinesses(uid) })
  const ids = (biz.data ?? []).map((b) => b.id)
  const ws = useQuery({ queryKey: ['bizW', ids], queryFn: () => businessWashrooms(ids), enabled: biz.isSuccess })
  return { biz, ws, business: biz.data?.[0] }
}
const Loading = () => <div className="space-y-3"><Skeleton className="h-8 w-48" /><Skeleton className="h-40" /></div>
const NeedBiz = () => <EmptyState icon={<Building2 className="h-6 w-6" />} title="Finish setting up your account" body="Add your business, location, washroom details and photos. It takes about three minutes." action={<Button asChild><Link to="/business/register">Set up account</Link></Button>} />

export function BusinessLanding() {
  return (
    <div className="min-h-full bg-canvas"><SiteHeader />
      <main className="container-page py-16">
        <p className="eyebrow">For businesses</p>
        <h1 className="mt-2 max-w-2xl text-4xl font-extrabold">Be the stop travellers choose.</h1>
        <p className="mt-4 max-w-xl text-lg text-muted">List your hotel, restaurant, dhaba or petrol pump washroom on WASHPOINT. Add facilities and photos, keep availability current, and respond to reviews.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row"><Button asChild size="lg"><Link to="/business/register">Register your business</Link></Button><Button asChild size="lg" variant="outline"><Link to="/business/dashboard">Open portal</Link></Button></div>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">{['Register your business', 'Add your washroom, facilities and photos', 'Administrator reviews and verifies — then you go live'].map((t, i) => <li key={t} className="border-t-2 border-brand pt-3"><p className="font-display text-sm text-muted">0{i + 1}</p><p className="mt-1 font-semibold">{t}</p></li>)}</ol>
      </main><Footer />
    </div>
  )
}

export { default as BusinessRegister } from './Register'

const Thumb = ({ w }: { w: Washroom }) => (
  <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl bg-brand-50">
    {w.washroom_images?.[0] ? <img src={w.washroom_images[0].image_url} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-brand"><Camera className="h-6 w-6" aria-hidden /></div>}
  </div>
)
const StatusBadge = ({ status }: { status: string }) => (
  <span className={`inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold ${status === 'VERIFIED' ? 'text-brand-700' : status === 'PENDING' ? 'text-[#8A5A00]' : 'text-[#B03A36]'}`}>
    {status === 'VERIFIED' ? <><BadgeCheck className="h-3.5 w-3.5" />Verified business</> : `Verification ${status.toLowerCase()}`}
  </span>
)

function AvailabilityPicker({ w, onSet }: { w: Washroom; onSet: (s: Availability) => void }) {
  return (
    <div role="radiogroup" aria-label={`Availability for ${w.name}`} className="grid grid-cols-2 gap-1.5">
      {(Object.keys(AVAILABILITY_LABEL) as Availability[]).map((s) => <button key={s} type="button" role="radio" aria-checked={w.availability_status === s} onClick={() => onSet(s)} className={`rounded-full border px-2 py-1.5 text-xs font-semibold ${w.availability_status === s ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>{AVAILABILITY_LABEL[s]}</button>)}
    </div>
  )
}
function useSetAvailability() {
  const qc = useQueryClient()
  return async (id: string, s: Availability) => { try { await setAvailability(id, s); qc.invalidateQueries({ queryKey: ['bizW'] }); toast.success('Availability updated') } catch (e) { toast.error((e as Error).message) } }
}

export function BizDashboard() {
  const { biz, ws, business } = useBiz()
  const set = useSetAvailability()
  const ids = (ws.data ?? []).map((w) => w.id)
  const rev = useQuery({ queryKey: ['bizRev', ids], queryFn: () => businessReviews(ids), enabled: ws.isSuccess })
  const rep = useQuery({ queryKey: ['bizRep', ids], queryFn: () => businessReports(ids), enabled: ws.isSuccess })
  if (biz.isLoading || ws.isLoading) return <Loading />
  if (biz.isError) return <ErrorState message={(biz.error as Error).message} onRetry={() => biz.refetch()} />
  if (!business) return <NeedBiz />
  const w = ws.data ?? []; const rated = w.filter((x) => x.cleanliness_rating != null)
  const avg = rated.length ? (rated.reduce((s, x) => s + Number(x.cleanliness_rating), 0) / rated.length).toFixed(1) : 'None'
  const steps = [
    { done: true, label: 'Business details', to: '/business/profile' },
    { done: w.length > 0, label: 'Add a washroom', to: '/business/add-washroom' },
    { done: w.some((x) => x.washroom_images?.length), label: 'Upload photos', to: '/business/washrooms' },
    { done: w.some((x) => x.washroom_facilities?.some((f) => f.availability_status === 'AVAILABLE')), label: 'Mark your facilities', to: '/business/washrooms' },
    { done: business.verification_status === 'VERIFIED', label: 'Verified by admin', to: '/business/profile' },
  ]
  const done = steps.filter((x) => x.done).length
  return (
    <div className="space-y-5">
      <section className="rounded-[26px] bg-[linear-gradient(135deg,#0C3B2D,#087F5B)] p-5 text-white">
        <p className="text-xs font-semibold text-white/80">{CATEGORY_LABEL[business.category]}</p>
        <h1 className="font-display text-2xl font-extrabold text-white">{business.business_name}</h1>
        <p className="mt-1 text-sm text-white/85">{business.address}</p>
        <div className="mt-3"><StatusBadge status={business.verification_status} /></div>
      </section>

      {done < steps.length && (
        <Card className="p-4">
          <div className="flex items-center justify-between"><h2 className="font-display font-bold">Account setup</h2><span className="text-xs font-semibold text-brand-700">{done} of {steps.length}</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50"><div className="h-full rounded-full bg-brand" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
          <ul className="mt-3 space-y-1">{steps.map((x) => (
            <li key={x.label}><Link to={x.to} className="flex items-center gap-2.5 py-1.5 text-sm">
              {x.done ? <CheckCircle2 className="h-5 w-5 text-brand" aria-label="Done" /> : <Circle className="h-5 w-5 text-muted" aria-label="To do" />}
              <span className={x.done ? 'text-muted line-through' : 'font-semibold'}>{x.label}</span></Link></li>))}</ul>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Washrooms" value={w.length} /><Stat label="Views" value={w.reduce((s, x) => s + x.view_count, 0)} />
        <Stat label="Cleanliness" value={avg} hint="From reviews" /><Stat label="Reviews" value={rev.data?.length ?? 0} hint={`${rep.data?.length ?? 0} open reports`} />
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        {[{ to: '/business/add-washroom', label: 'Add', icon: PlusCircle }, { to: '/business/availability', label: 'Status', icon: Timer }, { to: '/business/reviews', label: 'Reviews', icon: MessageSquare }, { to: '/business/profile', label: 'Profile', icon: Building2 }].map(({ to, label, icon: I }) => (
          <Link key={to} to={to} className="rounded-2xl border border-line bg-white py-3 text-xs font-semibold shadow-card"><I className="mx-auto mb-1 h-5 w-5 text-brand" aria-hidden />{label}</Link>))}
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-extrabold">Your washrooms</h2>
        {w.length === 0 ? <EmptyState title="No washrooms yet" body="Add one so travellers can find you." action={<Button asChild><Link to="/business/add-washroom">Add washroom</Link></Button>} />
          : w.map((x) => (
            <Card key={x.id} className="space-y-3 p-3">
              <div className="flex gap-3"><Thumb w={x} /><div className="min-w-0"><p className="truncate font-display font-bold">{x.name}</p><p className="text-xs text-muted">{hoursLabel(x.opening_hours)}</p><div className="mt-1.5"><VerificationBadge w={x} /></div></div></div>
              <AvailabilityPicker w={x} onSet={(s) => set(x.id, s)} />
            </Card>))}
      </section>
    </div>
  )
}

export function BizWashrooms() {
  const { biz, ws, business } = useBiz(); const [edit, setEdit] = useState<string | null>(null); const qc = useQueryClient()
  if (biz.isLoading || ws.isLoading) return <Loading />
  if (!business) return <NeedBiz />
  const editing = ws.data?.find((w) => w.id === edit)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Washrooms</h1><Button asChild size="sm"><Link to="/business/add-washroom"><PlusCircle className="h-4 w-4" />Add</Link></Button></div>
      {editing ? <Card className="p-4"><div className="mb-4 flex justify-between"><h2 className="font-semibold">Edit {editing.name}</h2><button className="text-sm text-muted" onClick={() => setEdit(null)}>Cancel</button></div>
        <p className="mb-4 rounded-md bg-warning/10 p-2 text-xs">Changing the name or location of a verified listing sends it back for admin review.</p>
        <WashroomForm existing={editing} onSaved={() => { setEdit(null); qc.invalidateQueries({ queryKey: ['bizW'] }) }} /></Card>
        : ws.data?.length ? ws.data.map((w) => (
          <Card key={w.id} className="flex items-center gap-3 p-3"><Thumb w={w} /><div className="min-w-0 flex-1"><p className="truncate font-display font-semibold">{w.name}</p><p className="text-xs text-muted">{CATEGORY_LABEL[w.category]} · updated {timeAgo(w.last_updated_at)}</p><div className="mt-1.5"><VerificationBadge w={w} /></div></div>
            <Button variant="outline" size="sm" onClick={() => setEdit(w.id)}>Edit</Button></Card>))
        : <EmptyState title="No washrooms listed" body="Add a washroom to submit it for review." action={<Button asChild><Link to="/business/add-washroom">Add washroom</Link></Button>} />}
    </div>
  )
}
export function BizAdd() {
  const { biz, business } = useBiz(); const nav = useNavigate(); const qc = useQueryClient()
  if (biz.isLoading) return <Loading />
  if (!business) return <NeedBiz />
  return (
    <div className="max-w-3xl space-y-4"><h1 className="text-2xl font-bold">Add washroom</h1>
      <Card className="p-5"><WashroomForm businessId={business.id} defaults={{ address: business.address, latitude: business.latitude, longitude: business.longitude, category: business.category, name: `${business.business_name} washroom` }} onSaved={() => { qc.invalidateQueries({ queryKey: ['bizW'] }); nav('/business/washrooms') }} /></Card></div>
  )
}
export function BizAvailability() {
  const { biz, ws, business } = useBiz(); const qc = useQueryClient()
  if (biz.isLoading || ws.isLoading) return <Loading />
  if (!business) return <NeedBiz />
  const set = async (id: string, s: Availability) => { try { await setAvailability(id, s); qc.invalidateQueries({ queryKey: ['bizW'] }); toast.success('Availability updated') } catch (e) { toast.error((e as Error).message) } }
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Availability</h1><p className="text-sm text-muted">Shown to travellers as owner-reported — it is not independently verified.</p>
      {ws.data?.length ? ws.data.map((w) => (
        <Card key={w.id} className="p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-display font-semibold">{w.name}</p><span className="text-xs text-muted">Last updated {timeAgo(w.availability_updated_at)}</span></div>
          <div role="radiogroup" aria-label={`Availability for ${w.name}`} className="mt-3 flex flex-wrap gap-2">{(Object.keys(AVAILABILITY_LABEL) as Availability[]).map((s) => <button key={s} role="radio" aria-checked={w.availability_status === s} onClick={() => set(w.id, s)} className={`rounded-md border px-3 py-1.5 text-sm ${w.availability_status === s ? 'border-brand bg-brand-50 font-semibold text-brand-700' : 'border-line'}`}>{AVAILABILITY_LABEL[s]}</button>)}</div></Card>
      )) : <EmptyState title="No washrooms yet" />}
    </div>
  )
}
export function BizReviews() {
  const { biz, ws, business } = useBiz(); const qc = useQueryClient(); const ids = (ws.data ?? []).map((w) => w.id)
  const rev = useQuery({ queryKey: ['bizRev', ids], queryFn: () => businessReviews(ids), enabled: ws.isSuccess })
  const [text, setText] = useState<Record<string, string>>({})
  if (biz.isLoading || ws.isLoading || rev.isLoading) return <Loading />
  if (!business) return <NeedBiz />
  const send = async (id: string) => { try { await respondToReview(id, business.id, text[id]); toast.success('Response posted'); qc.invalidateQueries({ queryKey: ['bizRev'] }) } catch (e) { toast.error((e as Error).message) } }
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Reviews</h1>
      {rev.data?.length ? rev.data.map((r) => (
        <Card key={r.id} className="p-4"><div className="flex items-center justify-between"><p className="font-display font-semibold">{r.washrooms?.name}</p><Stars value={r.cleanliness_rating} /></div>
          <p className="mt-1 text-sm">{r.comment ?? <span className="text-muted">No comment</span>}</p>
          {r.business_responses?.[0] ? <p className="mt-2 rounded-md bg-canvas p-2 text-sm"><strong>Your response:</strong> {r.business_responses[0].response}</p>
            : <div className="mt-3 flex gap-2"><Input placeholder="Write a public response" aria-label="Response" value={text[r.id] ?? ''} onChange={(e) => setText({ ...text, [r.id]: e.target.value })} /><Button size="sm" disabled={(text[r.id] ?? '').length < 2} onClick={() => send(r.id)}>Reply</Button></div>}
          <p className="mt-2 text-xs text-muted">To report an abusive review, open the listing page and use “Report issue” on the review (moderated by admins).</p></Card>
      )) : <EmptyState title="No reviews yet" body="Reviews from travellers will appear here." />}
    </div>
  )
}
export function BizProfile() {
  const { biz, ws, business } = useBiz(); const qc = useQueryClient()
  const { register, handleSubmit } = useForm<{ description: string; phone: string; email: string }>({ values: { description: business?.description ?? '', phone: business?.phone ?? '', email: business?.email ?? '' } })
  if (biz.isLoading) return <Loading />
  if (!business) return <NeedBiz />
  const save = async (v: Record<string, unknown>) => { try { await updateBusiness(business.id, v); qc.invalidateQueries({ queryKey: ['myBiz'] }); toast.success('Saved') } catch (e) { toast.error((e as Error).message) } }
  return (
    <div className="max-w-2xl space-y-4"><h1 className="text-2xl font-bold">Business profile</h1>
      <Card className="p-5"><dl className="grid grid-cols-2 gap-y-2 text-sm"><dt className="text-muted">Business</dt><dd>{business.business_name}</dd><dt className="text-muted">Category</dt><dd>{CATEGORY_LABEL[business.category]}</dd><dt className="text-muted">Address</dt><dd>{business.address}</dd><dt className="text-muted">Coordinates</dt><dd>{business.latitude}, {business.longitude}</dd><dt className="text-muted">Verification</dt><dd><Badge tone={business.verification_status === 'VERIFIED' ? 'green' : 'amber'}>{business.verification_status}</Badge></dd><dt className="text-muted">Listings</dt><dd>{ws.data?.length ?? 0}</dd>{business.admin_notes && <><dt className="text-muted">Admin note</dt><dd>{business.admin_notes}</dd></>}</dl></Card>
      <Card className="p-5"><form onSubmit={handleSubmit(save)} className="space-y-3"><Field label="Contact email"><Input type="email" {...register('email')} /></Field><Field label="Contact phone"><Input {...register('phone')} /></Field><Field label="About"><Textarea {...register('description')} /></Field><Button type="submit">Save</Button></form></Card>
    </div>
  )
}
export function BizSettings() {
  const { profile } = useAuth(); const [pw, setPw] = useState('')
  const change = async () => { const { error } = await supabase.auth.updateUser({ password: pw }); if (error) toast.error(error.message); else { toast.success('Password updated'); setPw('') } }
  return (
    <div className="max-w-md space-y-4"><h1 className="text-2xl font-bold">Settings</h1>
      <Card className="p-5"><p className="text-sm text-muted">Signed in as {profile?.email}</p>
        <div className="mt-4 space-y-3"><Field label="New password"><Input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field><Button onClick={change} disabled={pw.length < 6}><UserCog className="h-4 w-4" />Update password</Button></div></Card>
    </div>
  )
}
