import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, Building2, CheckSquare, Flag, LayoutDashboard, MessageSquare, Settings, Users, Droplets } from 'lucide-react'
import { PortalShell } from '@/components/layout/PortalShell'
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, Select, Skeleton, Stars, Stat } from '@/components/ui'
import { WashroomForm } from '@/components/washrooms/WashroomForm'
import { VerificationBadge } from '@/components/washrooms/parts'
import { adminStats, allBusinesses, allReports, allReviews, allUsers, allWashrooms, auditLog, setBusinessStatus, setOfficialCleanliness, setReviewStatus, setSuspended, setWashroomStatus, updateReport, userActivityCounts } from '@/services/admin'
import { CATEGORY_LABEL, FACILITY_LABEL, REPORT_LABEL, ENTRY_LABEL, type Washroom } from '@/types'
import { cleanlinessBand, effectiveCleanliness, hoursLabel, timeAgo } from '@/lib/utils'
import { format, startOfMonth, subMonths } from 'date-fns'

export const AdminShell = () => (
  <PortalShell title="Admin" items={[
    { to: '/admin/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/admin/washrooms', label: 'Washrooms', icon: <Droplets className="h-4 w-4" /> },
    { to: '/admin/approvals', label: 'Approvals', icon: <CheckSquare className="h-4 w-4" /> },
    { to: '/admin/reports', label: 'Reports', icon: <Flag className="h-4 w-4" /> },
    { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { to: '/admin/businesses', label: 'Businesses', icon: <Building2 className="h-4 w-4" /> },
    { to: '/admin/reviews', label: 'Reviews', icon: <MessageSquare className="h-4 w-4" /> },
    { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { to: '/admin/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ]} />
)
const Loading = () => <div className="space-y-3"><Skeleton className="h-8 w-48" /><Skeleton className="h-48" /></div>
const G = ['#087F5B', '#16A36A', '#7BC8A4', '#B9DCCB', '#727C75', '#18221D', '#E7A83E']
const useW = () => useQuery({ queryKey: ['adminW'], queryFn: allWashrooms })
const act = async (fn: () => Promise<unknown>, qc: ReturnType<typeof useQueryClient>, ok: string) => { try { await fn(); await qc.invalidateQueries(); toast.success(ok) } catch (e) { toast.error((e as Error).message) } }

export function AdminDashboard() {
  const s = useQuery({ queryKey: ['adminStats'], queryFn: adminStats }); const w = useW()
  if (s.isLoading || w.isLoading) return <Loading />
  if (s.isError) return <ErrorState message={(s.error as Error).message} onRetry={() => s.refetch()} />
  const st = s.data!
  const byCat = Object.entries((w.data ?? []).reduce<Record<string, number>>((a, x) => ({ ...a, [CATEGORY_LABEL[x.category]]: (a[CATEGORY_LABEL[x.category]] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value }))
  const byStatus = ['VERIFIED', 'PENDING', 'REJECTED', 'SUSPENDED'].map((k) => ({ name: k, value: (w.data ?? []).filter((x) => x.verification_status === k).length }))
  return (
    <div className="space-y-6"><h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Registered users" value={st.users} /><Stat label="Total washrooms" value={st.washrooms} /><Stat label="Verified washrooms" value={st.verified} /><Stat label="Pending approvals" value={st.pending} />
        <Stat label="Registered businesses" value={st.businesses} /><Stat label="Open reports" value={st.reports} /><Stat label="Total reviews" value={st.reviews} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">Washrooms by category</h2><div className="h-64"><ResponsiveContainer><BarChart data={byCat} layout="vertical" margin={{ left: 30 }}><CartesianGrid horizontal={false} stroke="#E4E9E5" /><XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} /><YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="value" fill="#087F5B" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">Listings by verification status</h2><div className="h-64"><ResponsiveContainer><PieChart><Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} label={(e) => (e.value ? `${e.name} ${e.value}` : '')}>{byStatus.map((_, i) => <Cell key={i} fill={G[i]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div></Card>
      </div>
    </div>
  )
}

function EditModal({ w, onClose }: { w: Washroom | null; onClose: () => void }) {
  const qc = useQueryClient()
  return <Modal open={!!w} onOpenChange={(o) => !o && onClose()} title={`Edit ${w?.name ?? ''}`}>{w && <WashroomForm existing={w} onSaved={() => { qc.invalidateQueries(); onClose() }} />}</Modal>
}
export function AdminWashrooms() {
  const q = useW(); const qc = useQueryClient()
  const [search, setSearch] = useState(''); const [cat, setCat] = useState(''); const [loc, setLoc] = useState(''); const [edit, setEdit] = useState<Washroom | null>(null)
  const rows = useMemo(() => (q.data ?? []).filter((w) => (!search || w.name.toLowerCase().includes(search.toLowerCase())) && (!cat || w.category === cat) && (!loc || w.address.toLowerCase().includes(loc.toLowerCase()))), [q.data, search, cat, loc])
  if (q.isLoading) return <Loading />
  if (q.isError) return <ErrorState message={(q.error as Error).message} />
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Washrooms</h1>
      <div className="grid gap-2 sm:grid-cols-3"><Input placeholder="Search by name" aria-label="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} /><Input placeholder="Filter by location" aria-label="Filter by location" value={loc} onChange={(e) => setLoc(e.target.value)} />
        <Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{Object.entries(CATEGORY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></div>
      <Card className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-line text-xs uppercase text-muted"><tr><th className="p-3">Name</th><th>Category</th><th>Status</th><th>Inspection</th><th>Updated</th><th className="pr-3 text-right">Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((w) => (
          <tr key={w.id}><td className="p-3 font-medium">{w.name}<div className="text-xs font-normal text-muted">{w.address}</div></td><td>{CATEGORY_LABEL[w.category]}</td><td><VerificationBadge w={w} /></td>
            <td><Select aria-label="Official cleanliness" className="h-8 w-24" value={w.official_cleanliness ?? ''} onChange={(e) => act(() => setOfficialCleanliness(w.id, e.target.value ? Number(e.target.value) : null), qc, 'Inspection score saved')}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}/5</option>)}</Select></td>
            <td className="text-muted">{timeAgo(w.last_updated_at)}</td>
            <td className="space-x-1 whitespace-nowrap pr-3 text-right"><Button size="sm" variant="outline" onClick={() => setEdit(w)}>Edit</Button>
              {w.verification_status !== 'VERIFIED' && <Button size="sm" onClick={() => act(() => setWashroomStatus(w.id, 'VERIFIED'), qc, 'Marked verified')}>Verify</Button>}
              {w.verification_status !== 'SUSPENDED' && <Button size="sm" variant="danger" onClick={() => act(() => setWashroomStatus(w.id, 'SUSPENDED'), qc, 'Suspended')}>Suspend</Button>}</td></tr>))}</tbody></table>
        {rows.length === 0 && <div className="p-6"><EmptyState title="No matching washrooms" /></div>}</Card>
      <EditModal w={edit} onClose={() => setEdit(null)} />
    </div>
  )
}
export function AdminApprovals() {
  const q = useW(); const biz = useQuery({ queryKey: ['adminB'], queryFn: allBusinesses }); const qc = useQueryClient(); const [notes, setNotes] = useState<Record<string, string>>({})
  if (q.isLoading) return <Loading />
  const pending = (q.data ?? []).filter((w) => w.verification_status === 'PENDING')
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Approval queue <span className="text-muted">({pending.length})</span></h1>
      {pending.length === 0 && <EmptyState title="Nothing pending" body="New business and community submissions appear here." />}
      {pending.map((w) => { const b = biz.data?.find((x) => x.id === w.business_id); return (
        <Card key={w.id} className="p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-display font-semibold">{w.name}</h2><p className="text-xs text-muted">{CATEGORY_LABEL[w.category]} · {w.address} · {w.latitude.toFixed(4)}, {w.longitude.toFixed(4)} · submitted {timeAgo(w.created_at)} · source {w.source}</p></div><VerificationBadge w={w} /></div>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            <div className="text-sm"><p className="text-xs font-semibold text-muted">Business</p>{b ? <><p>{b.business_name}</p><p className="text-muted">{b.owner_name} · {b.phone}</p><Badge tone={b.verification_status === 'VERIFIED' ? 'green' : 'amber'}>{b.verification_status}</Badge></> : <p className="text-muted">Community submission</p>}
              <p className="mt-2 text-xs font-semibold text-muted">Entry</p><p>{ENTRY_LABEL[w.entry_type]}{w.entry_type === 'PAID' ? ` ₹${w.entry_fee}` : ''} · {hoursLabel(w.opening_hours)}</p>{w.access_notes && <p className="text-muted">{w.access_notes}</p>}</div>
            <div className="text-sm"><p className="text-xs font-semibold text-muted">Facilities</p><ul>{(w.washroom_facilities ?? []).map((f) => <li key={f.facility_type}>{FACILITY_LABEL[f.facility_type]}: <span className="text-muted">{f.availability_status.replace('_', ' ').toLowerCase()}</span></li>)}{!w.washroom_facilities?.length && <li className="text-muted">None declared</li>}</ul></div>
            <div><p className="text-xs font-semibold text-muted">Photos</p><div className="mt-1 flex flex-wrap gap-2">{w.washroom_images?.map((i) => <a key={i.id} href={i.image_url} target="_blank" rel="noreferrer"><img src={i.image_url} alt="Submitted" className="h-16 w-16 rounded-md object-cover" /></a>)}{!w.washroom_images?.length && <p className="text-sm text-muted">No photos</p>}</div></div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2"><Input className="max-w-xs" placeholder="Note to submitter (optional)" aria-label="Note" value={notes[w.id] ?? ''} onChange={(e) => setNotes({ ...notes, [w.id]: e.target.value })} />
            <Button onClick={() => act(async () => { await setWashroomStatus(w.id, 'VERIFIED'); if (b && b.verification_status === 'PENDING') await setBusinessStatus(b.id, 'VERIFIED') }, qc, 'Approved and published')}>Approve</Button>
            <Button variant="danger" onClick={() => act(() => setWashroomStatus(w.id, 'REJECTED'), qc, 'Rejected')}>Reject</Button>
            <Button variant="outline" onClick={() => b ? act(() => setBusinessStatus(b.id, 'PENDING', notes[w.id] || 'Additional information requested'), qc, 'Information requested') : toast('Community submission: reject with a note or approve.')}>Request more info</Button></div></Card>) })}
    </div>
  )
}
export function AdminReports() {
  const q = useQuery({ queryKey: ['adminR'], queryFn: allReports }); const qc = useQueryClient(); const [n, setN] = useState<Record<string, string>>({})
  if (q.isLoading) return <Loading />
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Reports</h1>
      {q.data?.length === 0 && <EmptyState title="No reports" />}
      {q.data?.map((r) => (
        <Card key={r.id} className="p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-display font-semibold">{REPORT_LABEL[r.report_type]} <span className="font-normal text-muted">· {r.washrooms?.name ?? 'Review report'}</span></p><Badge tone={r.status === 'RESOLVED' ? 'green' : r.status === 'DISMISSED' ? 'neutral' : 'amber'}>{r.status}</Badge></div>
          <p className="mt-1 text-sm">{r.description || <span className="text-muted">No details</span>}</p><p className="text-xs text-muted">{timeAgo(r.created_at)}</p>
          {r.status !== 'RESOLVED' && r.status !== 'DISMISSED' && <div className="mt-3 flex flex-wrap gap-2"><Input className="max-w-xs" placeholder="Admin notes" aria-label="Admin notes" value={n[r.id] ?? ''} onChange={(e) => setN({ ...n, [r.id]: e.target.value })} />
            <Button size="sm" variant="outline" onClick={() => act(() => updateReport(r.id, 'IN_REVIEW', n[r.id]), qc, 'In review')}>In review</Button><Button size="sm" onClick={() => act(() => updateReport(r.id, 'RESOLVED', n[r.id]), qc, 'Resolved')}>Resolve</Button><Button size="sm" variant="ghost" onClick={() => act(() => updateReport(r.id, 'DISMISSED', n[r.id]), qc, 'Dismissed')}>Dismiss</Button></div>}
          {r.admin_notes && <p className="mt-2 text-xs text-muted">Admin notes: {r.admin_notes}</p>}</Card>))}
    </div>
  )
}
export function AdminUsers() {
  const q = useQuery({ queryKey: ['adminU'], queryFn: allUsers }); const qc = useQueryClient(); const [s, setS] = useState('')
  if (q.isLoading) return <Loading />
  const rows = (q.data ?? []).filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(s.toLowerCase()))
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Users</h1><Input className="max-w-sm" placeholder="Search users" aria-label="Search users" value={s} onChange={(e) => setS(e.target.value)} />
      <Card className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-line text-xs uppercase text-muted"><tr><th className="p-3">User</th><th>Role</th><th>Joined</th><th>Status</th><th className="pr-3 text-right">Action</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((u) => <tr key={u.id}><td className="p-3 font-medium">{u.full_name}<div className="text-xs font-normal text-muted">{u.email}</div></td><td>{u.role.replace('_', ' ')}</td><td className="text-muted">{timeAgo(u.created_at)}</td><td>{u.suspended ? <Badge tone="red">Suspended</Badge> : <Badge tone="green">Active</Badge>}</td>
          <td className="pr-3 text-right">{u.role !== 'ADMIN' && <Button size="sm" variant={u.suspended ? 'outline' : 'danger'} onClick={() => act(() => setSuspended(u.id, !u.suspended), qc, u.suspended ? 'Account restored' : 'Account suspended')}>{u.suspended ? 'Restore' : 'Suspend'}</Button>}</td></tr>)}</tbody></table></Card>
    </div>
  )
}
export function AdminBusinesses() {
  const q = useQuery({ queryKey: ['adminB'], queryFn: allBusinesses }); const w = useW(); const qc = useQueryClient()
  if (q.isLoading) return <Loading />
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Businesses</h1>{q.data?.length === 0 && <EmptyState title="No businesses registered" />}
      {q.data?.map((b) => (
        <Card key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-display font-semibold">{b.business_name} <Badge tone={b.verification_status === 'VERIFIED' ? 'green' : b.verification_status === 'PENDING' ? 'amber' : 'red'}>{b.verification_status}</Badge></p>
          <p className="text-xs text-muted">{CATEGORY_LABEL[b.category]} · {b.owner_name} · {b.email} · {b.phone}</p><p className="text-xs text-muted">{b.address} · {(w.data ?? []).filter((x) => x.business_id === b.id).length} listing(s)</p></div>
          <div className="flex gap-2">{b.verification_status !== 'VERIFIED' && <Button size="sm" onClick={() => act(() => setBusinessStatus(b.id, 'VERIFIED'), qc, 'Business verified')}>Approve</Button>}
            {b.verification_status !== 'REJECTED' && <Button size="sm" variant="outline" onClick={() => act(() => setBusinessStatus(b.id, 'REJECTED'), qc, 'Rejected')}>Reject</Button>}
            {b.verification_status === 'VERIFIED' && <Button size="sm" variant="danger" onClick={() => act(() => setBusinessStatus(b.id, 'SUSPENDED'), qc, 'Suspended')}>Suspend</Button>}</div></Card>))}
    </div>
  )
}
export function AdminReviews() {
  const q = useQuery({ queryKey: ['adminRev'], queryFn: allReviews }); const qc = useQueryClient()
  if (q.isLoading) return <Loading />
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Reviews</h1>{q.data?.length === 0 && <EmptyState title="No reviews yet" />}
      {q.data?.map((r) => (
        <Card key={r.id} className="p-4"><div className="flex items-center justify-between"><p className="font-display font-semibold">{r.washrooms?.name}</p><div className="flex items-center gap-2"><Stars value={r.cleanliness_rating} /><Badge tone={r.moderation_status === 'APPROVED' ? 'green' : 'red'}>{r.moderation_status}</Badge></div></div>
          <p className="mt-1 text-sm">{r.comment ?? <span className="text-muted">No comment</span>}</p>
          <div className="mt-2 flex gap-2">{r.moderation_status !== 'REJECTED' ? <Button size="sm" variant="danger" onClick={() => act(() => setReviewStatus(r.id, 'REJECTED'), qc, 'Review hidden (ratings recalculated)')}>Hide</Button> : <Button size="sm" variant="outline" onClick={() => act(() => setReviewStatus(r.id, 'APPROVED'), qc, 'Review restored')}>Restore</Button>}</div></Card>))}
    </div>
  )
}
export function AdminAnalytics() {
  const w = useW(); const b = useQuery({ queryKey: ['adminB'], queryFn: allBusinesses }); const r = useQuery({ queryKey: ['adminR'], queryFn: allReports }); const a = useQuery({ queryKey: ['adminAct'], queryFn: userActivityCounts })
  if (w.isLoading) return <Loading />
  const months = Array.from({ length: 6 }, (_, i) => startOfMonth(subMonths(new Date(), 5 - i)))
  const bucket = (dates: string[]) => months.map((m, i) => ({ month: format(m, 'MMM'), value: dates.filter((d) => { const x = new Date(d); return x >= m && (i === 5 || x < months[i + 1]) }).length }))
  const bizTrend = bucket((b.data ?? []).map((x) => x.created_at)); const resolved = bucket((r.data ?? []).filter((x) => x.resolved_at).map((x) => x.resolved_at!)); const act = bucket((a.data ?? []).map((x) => x.created_at))
  const bands = ['Excellent', 'Good', 'Average', 'Poor'].map((n) => ({ name: n, value: (w.data ?? []).filter((x) => cleanlinessBand(effectiveCleanliness(x)) === n).length }))
  const popular = [...(w.data ?? [])].sort((x, y) => y.view_count - x.view_count).slice(0, 6).map((x) => ({ name: x.name.slice(0, 26), value: x.view_count }))
  const rated = (w.data ?? []).map(effectiveCleanliness).filter((v): v is number => v != null)
  const chart = (title: string, data: { name?: string; month?: string; value: number }[], key: 'name' | 'month', type: 'bar' | 'line' = 'bar') => (
    <Card className="p-4"><h2 className="mb-2 text-sm font-semibold">{title}</h2><div className="h-56"><ResponsiveContainer>{type === 'bar' ? <BarChart data={data}><CartesianGrid vertical={false} stroke="#E4E9E5" /><XAxis dataKey={key} tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" fill="#087F5B" radius={[4, 4, 0, 0]} /></BarChart>
      : <LineChart data={data}><CartesianGrid vertical={false} stroke="#E4E9E5" /><XAxis dataKey={key} tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Line dataKey="value" stroke="#087F5B" strokeWidth={2} dot={{ r: 3 }} /></LineChart>}</ResponsiveContainer></div></Card>)
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Analytics</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        {chart('Cleanliness distribution', bands, 'name')}{chart('Most viewed listings', popular, 'name')}{chart('User activity (last 6 months)', act, 'month', 'line')}{chart('Business registrations', bizTrend, 'month', 'line')}{chart('Reports resolved', resolved, 'month', 'line')}
        <Stat label="Average cleanliness (all rated listings)" value={rated.length ? (rated.reduce((s, v) => s + v, 0) / rated.length).toFixed(2) : '—'} hint={`${rated.length} listings rated or inspected`} />
      </div>
    </div>
  )
}
export function AdminSettings() {
  const q = useQuery({ queryKey: ['audit'], queryFn: auditLog })
  return (
    <div className="max-w-2xl space-y-4"><h1 className="text-2xl font-bold">Settings &amp; audit trail</h1>
      <Card className="p-5"><h2 className="font-semibold">Recent admin actions</h2><ul className="mt-3 divide-y divide-line text-sm">{q.data?.map((l) => <li key={l.id} className="flex justify-between py-2"><span>{l.action} on {l.target_table}</span><span className="text-muted">{timeAgo(l.created_at)}</span></li>)}{q.data?.length === 0 && <li className="text-muted">No actions recorded.</li>}</ul></Card>
      <Card className="p-5 text-sm text-muted"><p>Admin accounts are created only via SQL (see README &gt; Demo accounts). The role cannot be changed from the app.</p></Card>
    </div>
  )
}
