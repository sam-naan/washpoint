import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Building2, LayoutDashboard, MessageSquare, PlusCircle, Settings, Timer, UserCog, BadgeCheck, Droplets } from 'lucide-react'
import { PortalShell } from '@/components/layout/PortalShell'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Footer } from '@/components/layout/Footer'
import { WashroomForm } from '@/components/washrooms/WashroomForm'
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, Select, Skeleton, Stars, Stat, Textarea } from '@/components/ui'
import { VerificationBadge } from '@/components/washrooms/parts'
import { useAuth } from '@/hooks/useAuth'
import { businessSchema, type BusinessForm } from '@/schemas'
import { businessReports, businessReviews, businessWashrooms, myBusinesses, registerBusiness, respondToReview, updateBusiness } from '@/services/business'
import { setAvailability } from '@/services/washrooms'
import { supabase } from '@/integrations/supabase/client'
import { AVAILABILITY_LABEL, CATEGORY_LABEL, type Availability } from '@/types'
import { hoursLabel, timeAgo } from '@/lib/utils'

export const BusinessShell = () => (
  <PortalShell title="Business portal" items={[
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
const NeedBiz = () => <EmptyState icon={<Building2 className="h-6 w-6" />} title="Register your business first" body="Add your business details to start listing washrooms." action={<Button asChild><Link to="/business/register">Register business</Link></Button>} />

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

export function BusinessRegister() {
  const { session, role, refreshProfile } = useAuth(); const nav = useNavigate(); const qc = useQueryClient()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<BusinessForm>({ resolver: zodResolver(businessSchema), defaultValues: { category: 'DHABA' } })
  if (!session) return <Navigate to="/login/provider?mode=signup" replace />
  if (role === 'USER') return (
    <div className="min-h-full bg-canvas"><SiteHeader /><main className="container-page max-w-xl py-16"><ErrorState message="This account was created as a traveller. Register a new account and choose “Business owner” to list a washroom." /></main></div>
  )
  const go = async (v: BusinessForm) => {
    try { await registerBusiness(session.user.id, v); await refreshProfile(); qc.invalidateQueries({ queryKey: ['myBiz'] }); toast.success('Business registered. Verification is pending.'); nav('/business/dashboard') }
    catch (e) { toast.error((e as Error).message) }
  }
  return (
    <div className="min-h-full bg-canvas"><SiteHeader />
      <main className="container-page max-w-2xl py-10">
        <h1 className="text-2xl font-bold">Register your business</h1><p className="mt-1 text-sm text-muted">An administrator verifies each business before it receives the verified badge.</p>
        <form onSubmit={handleSubmit(go)} className="mt-6 grid gap-4 rounded-xl border border-line bg-white p-6 sm:grid-cols-2" noValidate>
          <Field label="Business name" error={errors.business_name?.message}><Input {...register('business_name')} /></Field>
          <Field label="Owner name" error={errors.owner_name?.message}><Input {...register('owner_name')} /></Field>
          <Field label="Email" error={errors.email?.message}><Input type="email" {...register('email')} /></Field>
          <Field label="Phone" error={errors.phone?.message}><Input type="tel" {...register('phone')} /></Field>
          <div className="sm:col-span-2"><Field label="Address" error={errors.address?.message}><Input {...register('address')} /></Field></div>
          <Field label="Category" error={errors.category?.message}><Select {...register('category')}>{Object.entries(CATEGORY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          <div />
          <Field label="Latitude" error={errors.latitude?.message}><Input inputMode="decimal" {...register('latitude', { valueAsNumber: true })} /></Field>
          <Field label="Longitude" error={errors.longitude?.message}><Input inputMode="decimal" {...register('longitude', { valueAsNumber: true })} /></Field>
          <div className="sm:col-span-2"><Field label="About (optional)"><Textarea {...register('description')} /></Field></div>
          <div className="sm:col-span-2"><Button type="submit" size="lg" loading={isSubmitting}>Register business</Button></div>
        </form>
      </main>
    </div>
  )
}

export function BizDashboard() {
  const { biz, ws, business } = useBiz()
  const ids = (ws.data ?? []).map((w) => w.id)
  const rev = useQuery({ queryKey: ['bizRev', ids], queryFn: () => businessReviews(ids), enabled: ws.isSuccess })
  const rep = useQuery({ queryKey: ['bizRep', ids], queryFn: () => businessReports(ids), enabled: ws.isSuccess })
  if (biz.isLoading || ws.isLoading) return <Loading />
  if (biz.isError) return <ErrorState message={(biz.error as Error).message} onRetry={() => biz.refetch()} />
  if (!business) return <NeedBiz />
  const w = ws.data ?? []; const rated = w.filter((x) => x.cleanliness_rating != null)
  const avg = rated.length ? (rated.reduce((s, x) => s + Number(x.cleanliness_rating), 0) / rated.length).toFixed(1) : '—'
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold">{business.business_name}</h1>{business.verification_status === 'VERIFIED' ? <Badge tone="green"><BadgeCheck className="h-3 w-3" />Verified business</Badge> : <Badge tone="amber">Verification {business.verification_status.toLowerCase()}</Badge>}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Washroom listings" value={w.length} /><Stat label="Profile views" value={w.reduce((s, x) => s + x.view_count, 0)} hint="Counts views of verified listings" />
        <Stat label="Avg. cleanliness" value={avg} hint="From approved reviews" /><Stat label="Total reviews" value={rev.data?.length ?? '—'} /><Stat label="Pending reports" value={rep.data?.length ?? '—'} />
      </div>
      <Card className="p-5"><h2 className="font-semibold">Your listings</h2>
        {w.length === 0 ? <p className="mt-2 text-sm text-muted">No washrooms yet. <Link to="/business/add-washroom" className="text-brand">Add your first washroom</Link>.</p>
          : <ul className="mt-3 divide-y divide-line">{w.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><span className="font-medium">{x.name}</span><VerificationBadge w={x} /></li>)}</ul>}</Card>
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
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Washrooms</h1><Button asChild><Link to="/business/add-washroom"><PlusCircle className="h-4 w-4" />Add washroom</Link></Button></div>
      {editing ? <Card className="p-5"><div className="mb-4 flex justify-between"><h2 className="font-semibold">Edit {editing.name}</h2><button className="text-sm text-muted" onClick={() => setEdit(null)}>Cancel</button></div>
        <p className="mb-4 rounded-md bg-warning/10 p-2 text-xs">Changing the name or location of a verified listing sends it back for admin review.</p>
        <WashroomForm existing={editing} onSaved={() => { setEdit(null); qc.invalidateQueries({ queryKey: ['bizW'] }) }} /></Card>
        : ws.data?.length ? ws.data.map((w) => (
          <Card key={w.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-display font-semibold">{w.name}</p><p className="text-xs text-muted">{CATEGORY_LABEL[w.category]} · {hoursLabel(w.opening_hours)} · updated {timeAgo(w.last_updated_at)}</p><div className="mt-1.5"><VerificationBadge w={w} /></div></div>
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
