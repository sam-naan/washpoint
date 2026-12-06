import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, BarChart3, Building2, CheckSquare, Droplets, Flag, LayoutDashboard, Mail, MapPin, MessageSquare, Phone, Search, Settings, Trash2, Users } from 'lucide-react'
import { PortalShell } from '@/components/layout/PortalShell'
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, Select, Skeleton, Stars } from '@/components/ui'
import { WashroomForm } from '@/components/washrooms/WashroomForm'
import { VerificationBadge } from '@/components/washrooms/parts'
import { adminStats, allBusinesses, allReports, allReviews, allUsers, allWashrooms, auditLog, removeImage, setBusinessStatus, setOfficialCleanliness, setReviewStatus, setSuspended, setWashroomStatus, updateReport, userActivityCounts } from '@/services/admin'
import { CATEGORY_LABEL, ENTRY_LABEL, FACILITY_LABEL, REPORT_LABEL, type Washroom, type WashroomImage } from '@/types'
import { cleanlinessBand, effectiveCleanliness, hoursLabel, timeAgo, cn } from '@/lib/utils'
import { format, startOfMonth, subMonths } from 'date-fns'

export const AdminShell = () => (
  <PortalShell title="Admin" items={[
    { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/admin/approvals', label: 'Approvals', icon: <CheckSquare className="h-4 w-4" /> },
    { to: '/admin/washrooms', label: 'Washrooms', icon: <Droplets className="h-4 w-4" /> },
    { to: '/admin/businesses', label: 'Businesses', icon: <Building2 className="h-4 w-4" /> },
    { to: '/admin/reports', label: 'Reports', icon: <Flag className="h-4 w-4" /> },
    { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { to: '/admin/reviews', label: 'Reviews', icon: <MessageSquare className="h-4 w-4" /> },
    { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { to: '/admin/settings', label: 'Activity', icon: <Settings className="h-4 w-4" /> },
  ]} />
)

const Loading = () => <div className="space-y-3"><Skeleton className="h-8 w-48" /><Skeleton className="h-48" /></div>
const G = ['#087F5B', '#E7A83E', '#D9534F', '#727C75']
const useW = () => useQuery({ queryKey: ['adminW'], queryFn: allWashrooms })
const act = async (fn: () => Promise<unknown>, qc: ReturnType<typeof useQueryClient>, ok: string) => { try { await fn(); await qc.invalidateQueries(); toast.success(ok) } catch (e) { toast.error((e as Error).message) } }
const tone = (s: string) => (s === 'VERIFIED' || s === 'RESOLVED' || s === 'APPROVED' ? 'green' : s === 'PENDING' || s === 'OPEN' || s === 'IN_REVIEW' ? 'amber' : 'red') as 'green' | 'amber' | 'red'
const nice = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace('_', ' ')

const Title = ({ children, count }: { children: React.ReactNode; count?: number }) => (
  <h1 className="text-2xl font-extrabold">{children}{count != null && <span className="ml-2 text-base font-semibold text-muted">{count}</span>}</h1>
)

function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
      <Input className="pl-10" placeholder={label} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function Chips({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string, number][] }) {
  return (
    <div role="radiogroup" aria-label="Filter" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
      {options.map(([k, label, n]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)} className={cn('whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold', value === k ? 'border-brand bg-brand-50 text-brand-700' : 'border-line bg-white')}>{label} · {n}</button>
      ))}
    </div>
  )
}

/** Photos with a remove control, for moderating inappropriate uploads. */
function Photos({ images }: { images?: WashroomImage[] }) {
  const qc = useQueryClient()
  if (!images?.length) return <p className="rounded-2xl border border-dashed border-line py-4 text-center text-xs text-muted">No photos uploaded</p>
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto">
      {images.map((i) => (
        <div key={i.id} className="relative shrink-0">
          <a href={i.image_url} target="_blank" rel="noreferrer"><img src={i.image_url} alt="Listing" loading="lazy" className="h-24 w-36 rounded-2xl object-cover" /></a>
          <button type="button" aria-label="Remove photo" className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-white"
            onClick={() => { if (window.confirm('Remove this photo from the listing?')) void act(() => removeImage(i.id), qc, 'Photo removed') }}><Trash2 className="h-3.5 w-3.5" aria-hidden /></button>
        </div>
      ))}
    </div>
  )
}

export function AdminDashboard() {
  const s = useQuery({ queryKey: ['adminStats'], queryFn: adminStats }); const w = useW()
  if (s.isLoading || w.isLoading) return <Loading />
  if (s.isError) return <ErrorState message={(s.error as Error).message} onRetry={() => s.refetch()} />
  const st = s.data!
  const tiles = [
    { label: 'Users', value: st.users, icon: Users, to: '/admin/users' },
    { label: 'Businesses', value: st.businesses, icon: Building2, to: '/admin/businesses' },
    { label: 'Washrooms', value: st.washrooms, icon: Droplets, to: '/admin/washrooms' },
    { label: 'Verified', value: st.verified, icon: CheckSquare, to: '/admin/washrooms' },
    { label: 'Reviews', value: st.reviews, icon: MessageSquare, to: '/admin/reviews' },
    { label: 'Open reports', value: st.reports, icon: Flag, to: '/admin/reports' },
  ]
  const todo = [
    { n: st.pending, label: 'listings waiting for approval', to: '/admin/approvals' },
    { n: st.reports, label: 'reports to look at', to: '/admin/reports' },
  ].filter((x) => x.n > 0)
  const byStatus = ['VERIFIED', 'PENDING', 'REJECTED', 'SUSPENDED'].map((k) => ({ name: nice(k), value: (w.data ?? []).filter((x) => x.verification_status === k).length }))
  const byCat = Object.entries((w.data ?? []).reduce<Record<string, number>>((a, x) => ({ ...a, [CATEGORY_LABEL[x.category]]: (a[CATEGORY_LABEL[x.category]] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value }))
  return (
    <div className="space-y-5">
      <Title>Dashboard</Title>
      <section className="rounded-[26px] bg-[linear-gradient(135deg,#0C3B2D,#087F5B)] p-5 text-white">
        <h2 className="font-display text-lg font-extrabold text-white">Needs attention</h2>
        {todo.length === 0 ? <p className="mt-1 text-sm text-white/90">All caught up. Nothing is waiting for you.</p>
          : <ul className="mt-2 space-y-2">{todo.map((t) => <li key={t.to}><Link to={t.to} className="flex items-center gap-3 rounded-2xl bg-white/15 px-3 py-2.5"><span className="font-display text-2xl font-extrabold">{t.n}</span><span className="flex-1 text-sm">{t.label}</span><ArrowRight className="h-4 w-4" aria-hidden /></Link></li>)}</ul>}
      </section>
      <div className="grid grid-cols-2 gap-3">
        {tiles.map(({ label, value, icon: I, to }) => (
          <Link key={label} to={to}><Card className="p-4"><I className="h-5 w-5 text-brand" aria-hidden /><p className="mt-2 font-display text-2xl font-extrabold">{value}</p><p className="text-xs font-medium text-muted">{label}</p></Card></Link>
        ))}
      </div>
      <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">Listings by status</h2><div className="h-52"><ResponsiveContainer><PieChart><Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}>{byStatus.map((_, i) => <Cell key={i} fill={G[i]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
        <ul className="grid grid-cols-2 gap-1 text-xs">{byStatus.map((x, i) => <li key={x.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: G[i] }} />{x.name} {x.value}</li>)}</ul></Card>
      <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">Washrooms by category</h2><div className="h-64"><ResponsiveContainer><BarChart data={byCat} layout="vertical"><CartesianGrid horizontal={false} stroke="#E4E9E5" /><XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" fill="#087F5B" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div></Card>
    </div>
  )
}

export function AdminApprovals() {
  const q = useW(); const biz = useQuery({ queryKey: ['adminB'], queryFn: allBusinesses }); const qc = useQueryClient(); const [notes, setNotes] = useState<Record<string, string>>({})
  if (q.isLoading) return <Loading />
  if (q.isError) return <ErrorState message={(q.error as Error).message} />
  const pending = (q.data ?? []).filter((w) => w.verification_status === 'PENDING')
  return (
    <div className="space-y-4"><Title count={pending.length}>Approvals</Title>
      {pending.length === 0 && <EmptyState title="Nothing pending" body="New provider and community submissions appear here." />}
      {pending.map((w) => {
        const b = biz.data?.find((x) => x.id === w.business_id)
        const facilities = (w.washroom_facilities ?? []).filter((f) => f.availability_status === 'AVAILABLE')
        return (
          <Card key={w.id} className="space-y-3 p-4">
            <Photos images={w.washroom_images} />
            <div><h2 className="font-display text-base font-bold">{w.name}</h2><p className="text-xs text-muted">{CATEGORY_LABEL[w.category]} · sent {timeAgo(w.created_at)}</p></div>
            <p className="flex gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden /><a className="inline-block py-1 underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${w.latitude}&mlon=${w.longitude}#map=17/${w.latitude}/${w.longitude}`}>{w.address}</a></p>
            <p className="text-sm">{ENTRY_LABEL[w.entry_type]}{w.entry_type === 'PAID' ? `, ₹${w.entry_fee}` : ''} · {hoursLabel(w.opening_hours)}</p>
            {w.access_notes && <p className="text-sm text-muted">{w.access_notes}</p>}
            <div className="flex flex-wrap gap-1.5">{facilities.map((f) => <Badge key={f.facility_type} tone="green">{FACILITY_LABEL[f.facility_type]}</Badge>)}{!facilities.length && <span className="text-xs text-muted">No facilities declared</span>}</div>
            <div className="rounded-2xl bg-canvas p-3 text-sm">
              {b ? <><p className="font-semibold">{b.business_name}</p><p className="text-muted">{b.owner_name} · {b.phone}</p></> : <p className="text-muted">Community submission</p>}
            </div>
            <Input placeholder="Note to the provider (optional)" aria-label="Note" value={notes[w.id] ?? ''} onChange={(e) => setNotes({ ...notes, [w.id]: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => act(async () => { await setWashroomStatus(w.id, 'VERIFIED'); if (b && b.verification_status === 'PENDING') await setBusinessStatus(b.id, 'VERIFIED') }, qc, 'Approved and published')}>Approve</Button>
              <Button variant="danger" onClick={() => act(async () => { await setWashroomStatus(w.id, 'REJECTED'); if (b && notes[w.id]) await setBusinessStatus(b.id, b.verification_status, notes[w.id]) }, qc, 'Rejected')}>Reject</Button>
            </div>
            {b && <Button variant="outline" className="w-full" disabled={!notes[w.id]} onClick={() => act(() => setBusinessStatus(b.id, 'PENDING', notes[w.id]), qc, 'Note sent to provider')}>Ask for more information</Button>}
          </Card>)
      })}
    </div>
  )
}

export function AdminWashrooms() {
  const q = useW(); const qc = useQueryClient()
  const [search, setSearch] = useState(''); const [status, setStatus] = useState('ALL'); const [cat, setCat] = useState(''); const [edit, setEdit] = useState<string | null>(null)
  if (q.isLoading) return <Loading />
  if (q.isError) return <ErrorState message={(q.error as Error).message} />
  const all = q.data ?? []
  const rows = all.filter((w) => (status === 'ALL' || w.verification_status === status) && (!cat || w.category === cat) && `${w.name} ${w.address}`.toLowerCase().includes(search.toLowerCase()))
  const editing: Washroom | undefined = all.find((w) => w.id === edit)
  return (
    <div className="space-y-4"><Title count={all.length}>Washrooms</Title>
      <SearchBox value={search} onChange={setSearch} label="Search by name or place" />
      <Chips value={status} onChange={setStatus} options={[['ALL', 'All', all.length], ...(['VERIFIED', 'PENDING', 'REJECTED', 'SUSPENDED'].map((k) => [k, nice(k), all.filter((w) => w.verification_status === k).length]) as [string, string, number][])]} />
      <Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{Object.entries(CATEGORY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      {rows.length === 0 && <EmptyState title="No matching washrooms" />}
      {rows.map((w) => (
        <Card key={w.id} className="space-y-3 p-3">
          <div className="flex gap-3">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-brand-50">{w.washroom_images?.[0] && <img src={w.washroom_images[0].image_url} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
            <div className="min-w-0"><p className="truncate font-display font-bold">{w.name}</p><p className="truncate text-xs text-muted">{w.address}</p><p className="text-xs text-muted">{CATEGORY_LABEL[w.category]} · {w.view_count} views · {w.review_count} reviews</p><div className="mt-1"><VerificationBadge w={w} /></div></div>
          </div>
          <label className="flex items-center justify-between gap-3 text-xs font-semibold text-muted">Inspection score
            <Select className="h-9 w-28" value={w.official_cleanliness ?? ''} onChange={(e) => act(() => setOfficialCleanliness(w.id, e.target.value ? Number(e.target.value) : null), qc, 'Inspection score saved')}><option value="">Not set</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} of 5</option>)}</Select>
          </label>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={() => setEdit(w.id)}>Edit</Button>
            {w.verification_status !== 'VERIFIED' && <Button size="sm" className="flex-1" onClick={() => act(() => setWashroomStatus(w.id, 'VERIFIED'), qc, 'Marked verified')}>Verify</Button>}
            {w.verification_status !== 'SUSPENDED' && <Button size="sm" variant="danger" className="flex-1" onClick={() => act(() => setWashroomStatus(w.id, 'SUSPENDED'), qc, 'Suspended')}>Suspend</Button>}
          </div>
        </Card>))}
      <Modal open={!!editing} onOpenChange={(o) => !o && setEdit(null)} title={`Edit ${editing?.name ?? ''}`}>
        {editing && <div className="space-y-4"><Photos images={editing.washroom_images} /><WashroomForm existing={editing} submitLabel="Save" onSaved={() => { qc.invalidateQueries(); setEdit(null) }} /></div>}
      </Modal>
    </div>
  )
}

export function AdminBusinesses() {
  const q = useQuery({ queryKey: ['adminB'], queryFn: allBusinesses }); const w = useW(); const qc = useQueryClient()
  const [search, setSearch] = useState(''); const [status, setStatus] = useState('ALL')
  if (q.isLoading) return <Loading />
  if (q.isError) return <ErrorState message={(q.error as Error).message} />
  const all = q.data ?? []
  const rows = all.filter((b) => (status === 'ALL' || b.verification_status === status) && `${b.business_name} ${b.owner_name} ${b.address}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <div className="space-y-4"><Title count={all.length}>Businesses</Title>
      <SearchBox value={search} onChange={setSearch} label="Search business, owner or place" />
      <Chips value={status} onChange={setStatus} options={[['ALL', 'All', all.length], ...(['PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED'].map((k) => [k, nice(k), all.filter((b) => b.verification_status === k).length]) as [string, string, number][])]} />
      {rows.length === 0 && <EmptyState title="No businesses here" body="Providers appear after they set up their account." />}
      {rows.map((b) => (
        <Card key={b.id} className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-2"><p className="font-display font-bold">{b.business_name}</p><Badge tone={tone(b.verification_status)}>{nice(b.verification_status)}</Badge></div>
          <p className="text-xs text-muted">{CATEGORY_LABEL[b.category]} · {(w.data ?? []).filter((x) => x.business_id === b.id).length} listing(s) · joined {timeAgo(b.created_at)}</p>
          <p className="text-sm">{b.owner_name}</p>
          {b.phone && <a href={`tel:${b.phone}`} className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-brand" aria-hidden />{b.phone}</a>}
          {b.email && <a href={`mailto:${b.email}`} className="flex items-center gap-2 break-all text-sm"><Mail className="h-4 w-4 shrink-0 text-brand" aria-hidden />{b.email}</a>}
          <p className="flex gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />{b.address}</p>
          {b.description && <p className="text-sm text-muted">{b.description}</p>}
          <div className="flex gap-2 pt-1">
            {b.verification_status !== 'VERIFIED' && <Button size="sm" className="flex-1" onClick={() => act(() => setBusinessStatus(b.id, 'VERIFIED'), qc, 'Business verified')}>Approve</Button>}
            {b.verification_status !== 'REJECTED' && <Button size="sm" variant="outline" className="flex-1" onClick={() => act(() => setBusinessStatus(b.id, 'REJECTED'), qc, 'Rejected')}>Reject</Button>}
            {b.verification_status === 'VERIFIED' && <Button size="sm" variant="danger" className="flex-1" onClick={() => act(() => setBusinessStatus(b.id, 'SUSPENDED'), qc, 'Suspended')}>Suspend</Button>}
          </div>
        </Card>))}
    </div>
  )
}

export function AdminReports() {
  const q = useQuery({ queryKey: ['adminR'], queryFn: allReports }); const qc = useQueryClient(); const [n, setN] = useState<Record<string, string>>({}); const [status, setStatus] = useState('ALL')
  if (q.isLoading) return <Loading />
  if (q.isError) return <ErrorState message={(q.error as Error).message} />
  const all = q.data ?? []
  const rows = all.filter((r) => status === 'ALL' || r.status === status)
  return (
    <div className="space-y-4"><Title count={all.length}>Reports</Title>
      <Chips value={status} onChange={setStatus} options={[['ALL', 'All', all.length], ...(['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'].map((k) => [k, nice(k), all.filter((r) => r.status === k).length]) as [string, string, number][])]} />
      {rows.length === 0 && <EmptyState title="No reports here" body="Problems reported by travellers appear here." />}
      {rows.map((r) => (
        <Card key={r.id} className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-2"><p className="font-display font-bold">{REPORT_LABEL[r.report_type]}</p><Badge tone={r.status === 'DISMISSED' ? 'red' : tone(r.status)}>{nice(r.status)}</Badge></div>
          <p className="text-xs text-muted">{r.washrooms?.name ?? 'Review report'} · {timeAgo(r.created_at)}</p>
          <p className="text-sm">{r.description || <span className="text-muted">No details given</span>}</p>
          {r.admin_notes && <p className="rounded-2xl bg-canvas p-2 text-xs">Admin notes: {r.admin_notes}</p>}
          {r.washroom_id && <Link to={`/washroom/${r.washroom_id}`} className="inline-block py-2 text-sm font-semibold text-brand">Open listing</Link>}
          {r.status !== 'RESOLVED' && r.status !== 'DISMISSED' && <>
            <Input placeholder="Admin notes" aria-label="Admin notes" value={n[r.id] ?? ''} onChange={(e) => setN({ ...n, [r.id]: e.target.value })} />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => act(() => updateReport(r.id, 'IN_REVIEW', n[r.id]), qc, 'In review')}>In review</Button>
              <Button size="sm" className="flex-1" onClick={() => act(() => updateReport(r.id, 'RESOLVED', n[r.id]), qc, 'Resolved')}>Resolve</Button>
              <Button size="sm" variant="ghost" className="flex-1" onClick={() => act(() => updateReport(r.id, 'DISMISSED', n[r.id]), qc, 'Dismissed')}>Dismiss</Button>
            </div></>}
        </Card>))}
    </div>
  )
}

export function AdminUsers() {
  const q = useQuery({ queryKey: ['adminU'], queryFn: allUsers }); const qc = useQueryClient(); const [s, setS] = useState(''); const [roleF, setRole] = useState('ALL')
  if (q.isLoading) return <Loading />
  if (q.isError) return <ErrorState message={(q.error as Error).message} />
  const all = q.data ?? []
  const rows = all.filter((u) => (roleF === 'ALL' || u.role === roleF) && `${u.full_name} ${u.email}`.toLowerCase().includes(s.toLowerCase()))
  const label = { USER: 'Traveller', BUSINESS_OWNER: 'Provider', ADMIN: 'Admin' } as const
  return (
    <div className="space-y-4"><Title count={all.length}>Users</Title>
      <SearchBox value={s} onChange={setS} label="Search name or email" />
      <Chips value={roleF} onChange={setRole} options={[['ALL', 'All', all.length], ...((['USER', 'BUSINESS_OWNER', 'ADMIN'] as const).map((k) => [k, label[k], all.filter((u) => u.role === k).length]) as [string, string, number][])]} />
      {rows.length === 0 && <EmptyState title="No users found" />}
      {rows.map((u) => (
        <Card key={u.id} className="flex items-center gap-3 p-3">
          <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-50 font-display font-bold text-brand-700">{(u.full_name || u.email || '?').charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">{u.full_name}</p><p className="truncate text-xs text-muted">{u.email}</p>
            <div className="mt-1 flex gap-1.5"><Badge>{label[u.role]}</Badge>{u.suspended && <Badge tone="red">Suspended</Badge>}</div></div>
          {u.role !== 'ADMIN' && <Button size="sm" variant={u.suspended ? 'outline' : 'danger'} onClick={() => act(() => setSuspended(u.id, !u.suspended), qc, u.suspended ? 'Account restored' : 'Account suspended')}>{u.suspended ? 'Restore' : 'Suspend'}</Button>}
        </Card>))}
    </div>
  )
}

export function AdminReviews() {
  const q = useQuery({ queryKey: ['adminRev'], queryFn: allReviews }); const qc = useQueryClient(); const [status, setStatus] = useState('ALL')
  if (q.isLoading) return <Loading />
  if (q.isError) return <ErrorState message={(q.error as Error).message} />
  const all = q.data ?? []
  const rows = all.filter((r) => status === 'ALL' || r.moderation_status === status)
  return (
    <div className="space-y-4"><Title count={all.length}>Reviews</Title>
      <Chips value={status} onChange={setStatus} options={[['ALL', 'All', all.length], ...(['APPROVED', 'PENDING', 'REJECTED'].map((k) => [k, k === 'REJECTED' ? 'Hidden' : nice(k), all.filter((r) => r.moderation_status === k).length]) as [string, string, number][])]} />
      {rows.length === 0 && <EmptyState title="No reviews here" />}
      {rows.map((r) => (
        <Card key={r.id} className="space-y-2 p-4">
          <p className="font-display font-bold">{r.washrooms?.name}</p>
          <div className="flex items-center justify-between"><Stars value={r.cleanliness_rating} /><Badge tone={tone(r.moderation_status)}>{r.moderation_status === 'REJECTED' ? 'Hidden' : nice(r.moderation_status)}</Badge></div>
          <p className="text-sm">{r.comment ?? <span className="text-muted">No comment</span>}</p>
          <p className="text-xs text-muted">{timeAgo(r.created_at)}</p>
          {r.moderation_status !== 'REJECTED'
            ? <Button size="sm" variant="danger" className="w-full" onClick={() => act(() => setReviewStatus(r.id, 'REJECTED'), qc, 'Review hidden and ratings recalculated')}>Hide review</Button>
            : <Button size="sm" variant="outline" className="w-full" onClick={() => act(() => setReviewStatus(r.id, 'APPROVED'), qc, 'Review restored')}>Restore review</Button>}
        </Card>))}
    </div>
  )
}

export function AdminAnalytics() {
  const w = useW(); const b = useQuery({ queryKey: ['adminB'], queryFn: allBusinesses }); const r = useQuery({ queryKey: ['adminR'], queryFn: allReports }); const a = useQuery({ queryKey: ['adminAct'], queryFn: userActivityCounts })
  if (w.isLoading) return <Loading />
  const months = Array.from({ length: 6 }, (_, i) => startOfMonth(subMonths(new Date(), 5 - i)))
  const bucket = (dates: string[]) => months.map((m, i) => ({ month: format(m, 'MMM'), value: dates.filter((d) => { const x = new Date(d); return x >= m && (i === 5 || x < months[i + 1]) }).length }))
  const bands = ['Excellent', 'Good', 'Average', 'Poor'].map((n) => ({ name: n, value: (w.data ?? []).filter((x) => cleanlinessBand(effectiveCleanliness(x)) === n).length }))
  const popular = [...(w.data ?? [])].sort((x, y) => y.view_count - x.view_count).slice(0, 5)
  const rated = (w.data ?? []).map(effectiveCleanliness).filter((v): v is number => v != null)
  const line = (title: string, data: { month: string; value: number }[]) => (
    <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">{title}</h2><div className="h-44"><ResponsiveContainer><LineChart data={data} margin={{ left: -24 }}><CartesianGrid vertical={false} stroke="#E4E9E5" /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Line dataKey="value" stroke="#087F5B" strokeWidth={2.5} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div></Card>)
  return (
    <div className="space-y-4"><Title>Analytics</Title>
      <Card className="p-4"><p className="text-xs font-semibold text-muted">Average cleanliness</p><p className="font-display text-3xl font-extrabold">{rated.length ? (rated.reduce((s, v) => s + v, 0) / rated.length).toFixed(2) : 'None'}</p><p className="text-xs text-muted">{rated.length} listings rated or inspected</p></Card>
      <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">Cleanliness spread</h2><div className="h-48"><ResponsiveContainer><BarChart data={bands} margin={{ left: -24 }}><CartesianGrid vertical={false} stroke="#E4E9E5" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" fill="#087F5B" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
      <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">Most viewed</h2><ol className="space-y-2 text-sm">{popular.map((x, i) => <li key={x.id} className="flex items-center gap-3"><span className="font-display font-bold text-brand">{i + 1}</span><span className="min-w-0 flex-1 truncate">{x.name}</span><span className="text-muted">{x.view_count}</span></li>)}</ol></Card>
      {line('Traveller activity, last 6 months', bucket((a.data ?? []).map((x) => x.created_at)))}
      {line('New businesses', bucket((b.data ?? []).map((x) => x.created_at)))}
      {line('Reports resolved', bucket((r.data ?? []).filter((x) => x.resolved_at).map((x) => x.resolved_at!)))}
    </div>
  )
}

export function AdminSettings() {
  const q = useQuery({ queryKey: ['audit'], queryFn: auditLog })
  return (
    <div className="space-y-4"><Title>Activity log</Title>
      {q.isLoading && <Skeleton className="h-40" />}
      <Card className="p-4"><ul className="divide-y divide-line text-sm">{q.data?.map((l) => <li key={l.id} className="flex justify-between gap-3 py-2"><span>{nice(l.action)} · {l.target_table.replace('_', ' ')}</span><span className="shrink-0 text-muted">{timeAgo(l.created_at)}</span></li>)}{q.data?.length === 0 && <li className="text-muted">No admin actions recorded yet.</li>}</ul></Card>
      <p className="text-xs text-muted">Admin accounts are created only in the database. The role cannot be changed from the app.</p>
    </div>
  )
}
